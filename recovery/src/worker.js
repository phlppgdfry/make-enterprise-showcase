import {
  BACKUP_TABLES,
  validateBackup,
  exportBackup,
} from "../../production/src/backup.js";
const MAX_BYTES = 6 * 1024 * 1024;
const response = (value, status = 200) =>
  Response.json(value, {
    status,
    headers: {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
const reject = (status, code) => {
  const e = new Error(code);
  e.status = status;
  throw e;
};
const digest = async (value) =>
  new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
  );
async function equal(a, b) {
  const x = await digest(a),
    y = await digest(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
async function readBody(req) {
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json")
    reject(415, "json_required");
  const reader = req.body?.getReader();
  if (!reader) reject(400, "backup_required");
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) reject(413, "backup_too_large");
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    all.set(c, offset);
    offset += c.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(all));
  } catch {
    reject(400, "invalid_json");
  }
}
async function summary(db) {
  const receipt = await db
    .prepare("SELECT * FROM recovery_receipt WHERE id=1")
    .first();
  const restored = await exportBackup(db, "isolated-recovery");
  return {
    restored: !!receipt,
    receipt,
    observedChecksum: restored.sha256,
    checksumMatch: receipt ? receipt.checksum === restored.sha256 : null,
    rows: Object.fromEntries(
      BACKUP_TABLES.map((t) => [t, restored.tables[t].length]),
    ),
    budget: await db
      .prepare(
        "SELECT used_centi,reserved_centi,limit_centi FROM budget WHERE id=1",
      )
      .first(),
  };
}
export function createRecovery({ origin, commit = "development" } = {}) {
  return async (req, env) => {
    const requestId = crypto.randomUUID();
    try {
      const url = new URL(req.url);
      if (
        !origin ||
        url.origin !== origin ||
        env.RECOVERY_ONLY !== "1" ||
        !env.RECOVERY_DB ||
        !env.RESTORE_API_KEY
      )
        reject(503, "recovery_unconfigured");
      const auth = req.headers
        .get("authorization")
        ?.match(/^Bearer ([^\s]+)$/)?.[1];
      if (!auth || !(await equal(auth, env.RESTORE_API_KEY)))
        reject(401, "unauthorized");
      if (req.headers.get("origin") && req.headers.get("origin") !== origin)
        reject(403, "origin_denied");
      const db = env.RECOVERY_DB;
      if (req.method === "GET" && url.pathname === "/api/recovery")
        return response({
          requestId,
          sourceCommit: commit,
          ...(await summary(db)),
        });
      if (req.method !== "POST" || url.pathname !== "/api/restore")
        reject(404, "not_found");
      const backup = await readBody(req);
      try {
        await validateBackup(backup);
      } catch {
        reject(400, "invalid_backup");
      }
      if (!/^[a-f0-9]{40}$/.test(backup.sourceCommit))
        reject(400, "invalid_source_commit");
      const previous = await db
        .prepare("SELECT checksum FROM recovery_receipt WHERE id=1")
        .first();
      if (previous) {
        if (previous.checksum !== backup.sha256)
          reject(409, "recovery_already_used");
        return response({ requestId, replayed: true, ...(await summary(db)) });
      }
      const queries = [];
      const counts = await db
        .prepare(
          BACKUP_TABLES.map(
            (t) => `SELECT '${t}' AS name, COUNT(*) AS count FROM ${t}`,
          ).join(" UNION ALL "),
        )
        .all();
      if (counts.results.some((row) => row.count !== 0))
        reject(409, "target_not_empty");
      for (const table of BACKUP_TABLES) {
        const info = await db.prepare(`PRAGMA table_info(${table})`).all();
        const names = info.results.map((c) => c.name);
        const rows = backup.tables[table];
        for (const row of rows)
          if (
            Object.keys(row).length !== names.length ||
            names.some((c) => !Object.hasOwn(row, c))
          )
            reject(400, "schema_mismatch");
        const chunkSize = Math.floor(90 / names.length);
        for (let i = 0; i < rows.length; i += chunkSize) {
          const chunk = rows.slice(i, i + chunkSize);
          queries.push(
            db
              .prepare(
                `INSERT INTO ${table} (${names.map((c) => '"' + c + '"').join(",")}) VALUES ${chunk.map(() => `(${names.map(() => "?").join(",")})`).join(",")}`,
              )
              .bind(...chunk.flatMap((row) => names.map((c) => row[c]))),
          );
        }
      }
      if (queries.length > 30) reject(413, "restore_query_limit");
      // The primary-key lock and every row insert share one atomic D1 batch.
      // An error rolls back the receipt too; a concurrent import cannot overwrite.
      queries.unshift(
        db
          .prepare(
            "INSERT INTO recovery_receipt (id,checksum,source_commit,backup_created_at,restored_at) VALUES (1,?,?,?,?)",
          )
          .bind(
            backup.sha256,
            backup.sourceCommit,
            backup.createdAt,
            new Date().toISOString(),
          ),
      );
      try {
        await db.batch(queries);
      } catch {
        reject(409, "restore_transaction_rejected");
      }
      const result = await summary(db);
      if (
        !result.checksumMatch ||
        BACKUP_TABLES.some((t) => result.rows[t] !== backup.tables[t].length)
      )
        reject(500, "restored_count_mismatch");
      return response({ requestId, replayed: false, ...result }, 201);
    } catch (e) {
      return response(
        {
          requestId,
          error: { code: e.status ? e.message : "recovery_failed" },
        },
        e.status || 500,
      );
    }
  };
}
export default {
  fetch: createRecovery({
    origin:
      typeof __RECOVERY_ORIGIN__ === "undefined"
        ? undefined
        : __RECOVERY_ORIGIN__,
    commit:
      typeof __SOURCE_COMMIT__ === "undefined"
        ? "development"
        : __SOURCE_COMMIT__,
  }),
};
