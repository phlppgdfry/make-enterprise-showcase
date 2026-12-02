import { PublicError } from "./research.js";
const SCENARIOS = [8199349, 8199345, 8199351, 8199353, 8199357];
const invalid = (status, code, message) => {
  throw new PublicError(status, code, message);
};
async function hash(text) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
    ),
  )
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
export async function registerScenarioAudit(db, input, now = Date.now()) {
  if (
    !input ||
    Object.keys(input).some(
      (k) => !["scenarioId", "eventId", "eventType", "outcome"].includes(k),
    ) ||
    !SCENARIOS.includes(input.scenarioId) ||
    typeof input.eventId !== "string" ||
    !/^showcase-[A-Za-z0-9_-]{1,80}$/.test(input.eventId) ||
    !["review", "batch", "backpressure", "webhook", "knowledge"].includes(
      input.eventType,
    ) ||
    !["succeeded", "failed", "review_required"].includes(input.outcome)
  )
    invalid(
      400,
      "invalid_scenario_event",
      "Use an approved scenario, bounded showcase event ID, event type and outcome. No message bodies or customer data.",
    );
  const canonical = JSON.stringify({
    scenarioId: input.scenarioId,
    eventId: input.eventId,
    eventType: input.eventType,
    outcome: input.outcome,
  });
  const id = "scenario-" + (await hash(input.scenarioId + ":" + input.eventId)),
    requestHash = await hash(canonical);
  const inserted = await db
    .prepare(
      "INSERT INTO audit_events (id,request_id,actor,action,outcome,execution_id,created_at,expires_at) VALUES (?,?,?,?,?,NULL,?,?) ON CONFLICT(id) DO NOTHING RETURNING id",
    )
    .bind(
      id,
      requestHash,
      "make:" + input.scenarioId,
      "scenario:" + input.eventType,
      input.outcome,
      now,
      now + 7 * 86400000,
    )
    .first();
  const row = await db
    .prepare("SELECT * FROM audit_events WHERE id=?")
    .bind(id)
    .first();
  if (!row) invalid(500, "audit_failed", "No audit receipt was persisted.");
  if (row.request_id !== requestHash)
    invalid(
      409,
      "idempotency_conflict",
      "The event ID already belongs to a different payload.",
    );
  if (row.expires_at <= now)
    invalid(
      410,
      "idempotency_expired",
      "The event receipt has expired. Use a new event ID.",
    );
  return {
    receipt: {
      id: row.id,
      scenarioId: input.scenarioId,
      eventType: input.eventType,
      outcome: row.outcome,
      createdAt: new Date(row.created_at).toISOString(),
    },
    replayed: !inserted,
    externalMessagesSent: 0,
  };
}

export async function reserveScenarioVerification(
  db,
  input,
  requestId,
  now = Date.now(),
) {
  if (
    !input ||
    Object.keys(input).length !== 1 ||
    typeof input.verificationId !== "string" ||
    !/^showcase-[A-Za-z0-9_-]{1,80}$/.test(input.verificationId)
  )
    invalid(
      400,
      "invalid_verification",
      "Provide one bounded showcase verification ID.",
    );
  const id = "make-verification-" + (await hash(input.verificationId));
  // A fixed six-credit reservation covers one bounded legacy ETL test. Unknown
  // usage stays allocated. This endpoint neither runs Make nor refunds credits.
  await db.batch([
    db.prepare("INSERT INTO budget (id) VALUES (1) ON CONFLICT(id) DO NOTHING"),
    db
      .prepare(
        "INSERT INTO audit_events (id,request_id,actor,action,outcome,execution_id,created_at,expires_at) SELECT ?,?,'operator','make-verification-allocation','reserved',NULL,?,? FROM budget WHERE id=1 AND used_centi+600<=limit_centi ON CONFLICT(id) DO NOTHING",
      )
      .bind(id, requestId, now, now + 7 * 86400000),
    db
      .prepare(
        "UPDATE budget SET used_centi=used_centi+600 WHERE id=1 AND EXISTS (SELECT 1 FROM audit_events WHERE id=? AND request_id=?)",
      )
      .bind(id, requestId),
  ]);
  const receipt = await db
    .prepare("SELECT id,request_id FROM audit_events WHERE id=?")
    .bind(id)
    .first();
  if (!receipt)
    invalid(
      402,
      "credit_budget_exhausted",
      "Six unallocated verification credits are required.",
    );
  return {
    verificationId: input.verificationId,
    reservedCredits: 6,
    replayed: receipt.request_id !== requestId,
    modelCalls: 0,
    scenarioRuns: 0,
    providerUsage:
      "unknown; reservation retained until a separate reviewed reconciliation",
    budget: await db
      .prepare("SELECT used_centi,limit_centi FROM budget WHERE id=1")
      .first(),
  };
}
