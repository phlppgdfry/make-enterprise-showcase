const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { DatabaseSync } = require("node:sqlite");
const origin =
  "https://make-enterprise-recovery-phlppgdfry.kippieg.chatgpt.site";
async function setup() {
  const sql = new DatabaseSync(":memory:");
  for (const file of fs
    .readdirSync("recovery/drizzle")
    .filter((f) => f.endsWith(".sql"))
    .sort())
    sql.exec(fs.readFileSync("recovery/drizzle/" + file, "utf8"));
  const wrap = (query, values = []) => ({
    bind(...v) {
      return wrap(query, v);
    },
    async first() {
      return sql.prepare(query).get(...values) || null;
    },
    async all() {
      return { results: sql.prepare(query).all(...values) };
    },
    async run() {
      if (/^\s*(SELECT|PRAGMA)/i.test(query))
        return { results: sql.prepare(query).all(...values) };
      return { meta: sql.prepare(query).run(...values) };
    },
  });
  const db = {
    prepare: wrap,
    async batch(statements) {
      sql.exec("BEGIN");
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        sql.exec("COMMIT");
        return results;
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  };
  const { createRecovery } = await import("../recovery/src/worker.js");
  const app = createRecovery({ origin });
  const env = {
    RECOVERY_DB: db,
    RECOVERY_ONLY: "1",
    RESTORE_API_KEY: "test-private-restore-key",
  };
  const call = async (
    body,
    headers = {},
    url = origin + "/api/restore",
    method = "POST",
    overrides = {},
  ) => {
    const r = await app(
      new Request(url, {
        method,
        headers: {
          authorization: "Bearer test-private-restore-key",
          "content-type": "application/json",
          ...headers,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
      { ...env, ...overrides },
    );
    return { status: r.status, data: await r.json() };
  };
  const { exportBackup } = await import("../production/src/backup.js");
  const backup = await exportBackup(db, "a".repeat(40));
  backup.tables.budget = [
    { id: 1, used_centi: 6202, reserved_centi: 0, limit_centi: 7500 },
  ];
  const seal = async (value) => {
    value.sha256 = require("node:crypto")
      .createHash("sha256")
      .update(JSON.stringify(value.tables))
      .digest("hex");
    return value;
  };
  await seal(backup);
  return { sql, call, backup, seal };
}
test("isolated recovery rejects missing auth, wrong origin, wrong host and missing isolation guard", async () => {
  const s = await setup();
  try {
    assert.equal((await s.call(s.backup, { authorization: "" })).status, 401);
    assert.equal(
      (await s.call(s.backup, { origin: "https://evil.invalid" })).status,
      403,
    );
    assert.equal(
      (await s.call(s.backup, {}, "https://production.invalid/api/restore"))
        .status,
      503,
    );
    assert.equal(
      (await s.call(s.backup, {}, undefined, undefined, { RECOVERY_ONLY: "" }))
        .status,
      503,
    );
    assert.equal(s.sql.prepare("SELECT COUNT(*) n FROM budget").get().n, 0);
  } finally {
    s.sql.close();
  }
});
test("isolated recovery restores exact data and credits, replays without writes and refuses a different snapshot", async () => {
  const s = await setup();
  try {
    s.backup.tables.audit_events = Array.from({ length: 1000 }, (_, i) => ({
      id: "synthetic-" + i,
      request_id: "request-" + i,
      actor: "synthetic-check",
      action: "test",
      outcome: "passed",
      execution_id: null,
      created_at: 0,
      expires_at: 1,
    }));
    await s.seal(s.backup);
    const r = await s.call(s.backup);
    assert.equal(r.status, 201);
    assert.equal(r.data.checksumMatch, true);
    assert.equal(r.data.rows.audit_events, 1000);
    assert.equal(r.data.observedChecksum, s.backup.sha256);
    assert.equal(r.data.budget.used_centi, 6202);
    assert.equal(r.data.budget.limit_centi, 7500);
    assert.equal((await s.call(s.backup)).data.replayed, true);
    const b = structuredClone(s.backup);
    b.tables.budget[0].used_centi = 0;
    await s.seal(b);
    assert.equal((await s.call(b)).status, 409);
    assert.equal(
      s.sql.prepare("SELECT used_centi n FROM budget").get().n,
      6202,
    );
  } finally {
    s.sql.close();
  }
});
test("isolated recovery rejects tampering, SQL column injection and preexisting target rows", async () => {
  const s = await setup();
  try {
    const b = structuredClone(s.backup);
    b.tables.budget[0].used_centi = 0;
    assert.equal((await s.call(b)).data.error.code, "invalid_backup");
    b.tables.budget[0]["x); DROP TABLE budget;--"] = 1;
    await s.seal(b);
    assert.equal((await s.call(b)).data.error.code, "schema_mismatch");
    s.sql.exec("INSERT INTO budget(id,used_centi) VALUES(1,7)");
    assert.equal((await s.call(s.backup)).data.error.code, "target_not_empty");
    assert.equal(s.sql.prepare("SELECT used_centi n FROM budget").get().n, 7);
  } finally {
    s.sql.close();
  }
});
test("a failed restore transaction rolls back every row and the one-time receipt", async () => {
  const s = await setup();
  try {
    const b = structuredClone(s.backup);
    b.tables.budget.push({ ...b.tables.budget[0] });
    await s.seal(b);
    assert.equal(
      (await s.call(b)).data.error.code,
      "restore_transaction_rejected",
    );
    assert.equal(s.sql.prepare("SELECT COUNT(*) n FROM budget").get().n, 0);
    assert.equal(
      s.sql.prepare("SELECT COUNT(*) n FROM recovery_receipt").get().n,
      0,
    );
    assert.equal((await s.call(s.backup)).status, 201);
  } finally {
    s.sql.close();
  }
});
test("oversized streams fail before writes and status does not return restored private rows", async () => {
  const s = await setup();
  try {
    assert.equal(
      (await s.call({ padding: "x".repeat(6 * 1024 * 1024) })).status,
      413,
    );
    const tooBig = structuredClone(s.backup);
    tooBig.tables.budget[0].id = "x".repeat(1600 * 1024);
    await s.seal(tooBig);
    assert.equal((await s.call(tooBig)).status, 413);
    assert.equal((await s.call(s.backup)).status, 201);
    const check = await s.call({}, {}, origin + "/api/import-check");
    assert.equal(check.data.verified, true);
    assert.equal(check.data.syntheticRows, 1000);
    assert.ok(check.data.importStatements <= 2);
    assert.equal(
      (await s.call({}, {}, origin + "/api/import-check")).data.replayed,
      true,
    );
    assert.equal(
      (
        await s.call(
          { sql: "DROP TABLE budget" },
          {},
          origin + "/api/import-check",
        )
      ).status,
      400,
    );
    const r = await s.call(undefined, {}, origin + "/api/recovery", "GET");
    assert.equal(r.status, 200);
    assert.equal(r.data.checksumMatch, true);
    assert.equal(r.data.tables, undefined);
    assert.equal(
      (await s.call(undefined, {}, origin + "/api/delete", "GET")).status,
      404,
    );
  } finally {
    s.sql.close();
  }
});
