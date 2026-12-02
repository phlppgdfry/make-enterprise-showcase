import {
  registerScenarioAudit,
  reserveScenarioVerification,
  settleScenarioVerification,
} from "./scenario-audit.js";
import verificationPolicy from "./verification-policy.cjs";
import {
  VERIFICATION_RESERVATION,
  VERIFICATION_QUESTION,
  verificationConfig,
} from "./agent-verification.js";
import { exportBackup } from "./backup.js";
import {
  crmConfiguration,
  requireCRM,
  validateContact,
  hubspotClient,
} from "./crm.js";
import { PublicError, research, companyURL } from "./research.js";
import validation from "./answer-validation.cjs";
import agentRequests from "./agent-request.cjs";
const AGENT = "0a8be23e-73f4-4856-9b7b-f2932f82e84a",
  TEAM = 3365938;
const TTL = 7 * 86400000;
const json = (value, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
const fail = (status, code, message) => {
  throw new PublicError(status, code, message);
};
const sha = async (value) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  )
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
async function secureEqual(a, b) {
  const x = await sha(a),
    y = await sha(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
function allowed(env) {
  return (env.RESEARCH_DOMAINS || "make.com,cloudflare.com,github.com")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(s));
}
const decode = (row) =>
  row
    ? {
        id: row.id,
        workflow: row.workflow,
        status: row.status,
        createdAt: new Date(row.created_at).toISOString(),
        updatedAt: new Date(row.updated_at).toISOString(),
        result: row.result_json ? JSON.parse(row.result_json) : null,
        error: row.error_json ? JSON.parse(row.error_json) : null,
        chargedCenticredits: row.charged_centi,
        upstreamId: row.upstream_id,
      }
    : null;
async function bodyOf(req) {
  if (
    req.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !==
    "application/json"
  )
    fail(415, "json_required", "Use application/json.");
  let raw = "";
  const reader = req.body?.getReader();
  if (reader) {
    const decoder = new TextDecoder();
    let bytes = 0;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.length;
        if (bytes > 16384)
          fail(413, "body_too_large", "Request exceeds 16 KB.");
        raw += decoder.decode(value, { stream: true });
      }
      raw += decoder.decode();
    } finally {
      await reader.cancel().catch(() => {});
    }
  }
  try {
    const b = JSON.parse(raw);
    if (!b || typeof b !== "object" || Array.isArray(b)) throw Error();
    return b;
  } catch {
    fail(400, "invalid_json", "Provide a JSON object.");
  }
}
function strict(b, keys) {
  if (Object.keys(b).some((k) => !keys.includes(k)))
    fail(400, "unknown_field", "Unexpected request field.");
}
export function createApp({
  assets = {},
  knowledge,
  commit = "development",
  fetcher = fetch,
  logger = console.log,
} = {}) {
  async function make(env, path, body) {
    if (!env.MAKE_API_KEY)
      fail(503, "make_unconfigured", "Make credentials are not configured.");
    const zone = env.MAKE_ZONE || "eu1.make.com";
    if (!/^(eu[12]|us[12])\.make\.com$/.test(zone))
      fail(
        503,
        "invalid_make_configuration",
        "Make region is not configured correctly.",
      );
    const r = await fetcher(`https://${zone}/api/v2${path}`, {
      method: body ? "POST" : "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(65000),
      headers: {
        Authorization: `Token ${env.MAKE_API_KEY}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!r.ok) {
      await r.body?.cancel().catch(() => {});
      fail(
        r.status === 429 ? 429 : 502,
        "make_upstream_error",
        r.status === 429
          ? "Make rate limit reached. Try later."
          : "Make could not complete this request.",
      );
    }
    let raw = "";
    const reader = r.body?.getReader();
    if (reader) {
      const decoder = new TextDecoder();
      let bytes = 0;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > 1000000)
            fail(
              502,
              "make_response_too_large",
              "Make returned an oversized response.",
            );
          raw += decoder.decode(value, { stream: true });
        }
        raw += decoder.decode();
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    }
    try {
      return JSON.parse(raw);
    } catch {
      fail(502, "make_invalid_response", "Make returned an invalid response.");
    }
  }
  async function inspectAgent(env) {
    const payload = await make(
      env,
      `/ai-agents/v1/agents/${AGENT}?teamId=${TEAM}`,
    );
    const a = payload.agent || payload;
    if (
      a.id !== AGENT ||
      a.name !== "Make Repo Kennisagent" ||
      !Array.isArray(a.contexts) ||
      a.contexts.length !== (knowledge.contextDocumentCount || 7) ||
      (knowledge.archiveContextIds?.length &&
        knowledge.archiveContextIds.some(
          (id) => !a.contexts.some((c) => c.id === id),
        )) ||
      !Array.isArray(a.scenarios) ||
      a.scenarios?.length ||
      !Array.isArray(a.mcpConfigs) ||
      a.mcpConfigs?.length ||
      a.defaultModel !== "medium" ||
      !a.systemPrompt?.includes(knowledge.ref) ||
      (await sha(a.systemPrompt)) !==
        (knowledge.promptSha256 || (await sha(knowledge.systemPrompt))) ||
      a.llmConfig?.maxTokens !== 2400
    )
      fail(
        503,
        "agent_scope_changed",
        "Agent configuration differs from the approved read-only snapshot.",
      );
    return {
      id: a.id,
      name: a.name,
      model: a.defaultModel,
      knowledgeDocuments: a.contexts.length,
      sourceCommit: knowledge.currentRef || knowledge.ref,
      archiveCommit: knowledge.ref,
      inlineAddendum: !!knowledge.currentRef,
      readOnly: true,
    };
  }
  async function audit(
    db,
    id,
    action,
    outcome,
    execution = null,
    actor = "operator",
  ) {
    await db
      .prepare(
        "INSERT INTO audit_events (id,request_id,actor,action,outcome,execution_id,created_at,expires_at) VALUES (?,?,?,?,?,?,?,?)",
      )
      .bind(
        crypto.randomUUID(),
        id,
        actor,
        action,
        outcome,
        execution,
        Date.now(),
        Date.now() + TTL,
      )
      .run();
  }
  async function execute(req, env, workflow, b, requestId) {
    if (
      ![
        "repository-agent",
        "repository-agent-verification",
        "company-research",
        "crm-contact-create",
        "crm-contact-update",
      ].includes(workflow)
    )
      fail(404, "workflow_not_found", "Workflow is not available.");
    let input;
    if (workflow === "repository-agent-verification") {
      strict(b, []);
      input = { question: VERIFICATION_QUESTION };
      if (!env.MAKE_API_KEY)
        fail(503, "make_unconfigured", "Make credentials are not configured.");
    } else if (workflow === "repository-agent") {
      strict(b, ["question"]);
      if (
        typeof b.question !== "string" ||
        !b.question.trim() ||
        b.question.length > 2000
      )
        fail(400, "invalid_question", "Enter a question of 1–2000 characters.");
      input = { question: b.question.trim() };
      if (!env.MAKE_API_KEY)
        fail(503, "make_unconfigured", "Make credentials are not configured.");
    } else if (workflow.startsWith("crm-contact-")) {
      requireCRM(env);
      input = validateContact(b, workflow === "crm-contact-update");
    } else {
      strict(b, ["domain"]);
      input = companyURL(b.domain, allowed(env));
    }
    const key = req.headers.get("idempotency-key");
    if (!key || !/^[a-zA-Z0-9_-]{8,100}$/.test(key))
      fail(
        400,
        "idempotency_required",
        "Provide an Idempotency-Key of 8–100 letters, digits, underscores or hyphens.",
      );
    const db = env.DB,
      hash = await sha(JSON.stringify(input)),
      id = crypto.randomUUID(),
      now = Date.now();
    await db
      .prepare(
        "INSERT INTO executions (id,owner,workflow,idempotency_key,request_hash,status,input_json,created_at,updated_at,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(owner,workflow,idempotency_key) DO NOTHING",
      )
      .bind(
        id,
        "operator",
        workflow,
        key,
        hash,
        "queued",
        JSON.stringify(input),
        now,
        now,
        now + TTL,
      )
      .run();
    const existing = await db
      .prepare(
        "SELECT * FROM executions WHERE owner=? AND workflow=? AND idempotency_key=?",
      )
      .bind("operator", workflow, key)
      .first();
    if (existing.expires_at <= now)
      fail(
        410,
        "idempotency_expired",
        "This request key has expired and its result is unavailable. Review the prior execution before submitting a new request.",
      );
    if (existing.request_hash !== hash)
      fail(
        409,
        "idempotency_conflict",
        "This request key was already used with different input.",
      );
    if (existing.id !== id)
      return json(
        { execution: decode(existing), replayed: true },
        ["queued", "running"].includes(existing.status) ? 202 : 200,
      );
    const claim = await db
      .prepare(
        "UPDATE executions SET status='running' WHERE id=? AND status='queued'",
      )
      .bind(id)
      .run();
    if (claim.meta.changes !== 1)
      fail(409, "execution_claim_failed", "Execution was already claimed.");
    let dispatched = false,
      reserved = false,
      charged = null,
      upstream = null;
    try {
      let result;
      if (
        ["repository-agent", "repository-agent-verification"].includes(workflow)
      ) {
        const verifying = workflow === "repository-agent-verification";
        const runConfig = verifying
          ? verificationConfig(knowledge)
          : agentRequests.agentRequestConfig(input.question, knowledge);
        const allocationCenti = verifying ? VERIFICATION_RESERVATION : 700;
        await inspectAgent(env);
        await db
          .prepare(
            "INSERT INTO budget (id) VALUES (1) ON CONFLICT(id) DO NOTHING",
          )
          .run();
        // Normal calls reserve seven credits. A fixed, bounded verification reserves five; the lifetime ceiling is unchanged.
        const allocation = await db
          .prepare(
            "UPDATE budget SET used_centi=used_centi+? WHERE id=1 AND used_centi+?<=limit_centi",
          )
          .bind(allocationCenti, allocationCenti)
          .run();
        if (allocation.meta.changes !== 1)
          fail(
            429,
            "credit_budget_exhausted",
            "The approved verification credit allowance has been allocated. An operator must review usage before extending it.",
          );
        reserved = true;
        await db
          .prepare("UPDATE executions SET reserved_centi=? WHERE id=?")
          .bind(allocationCenti, id)
          .run();
        dispatched = true;
        const r = await make(
          env,
          `/ai-agents/v1/agents/${AGENT}/run?teamId=${TEAM}`,
          {
            messages: [{ role: "user", content: input.question }],
            threadId: id,
            config: runConfig,
          },
        );
        const consumption =
          r.centicreditsConsumption?.totalCenticreditsConsumption;
        charged =
          typeof consumption === "number" &&
          Number.isFinite(consumption) &&
          consumption >= 0
            ? consumption
            : null;
        upstream =
          typeof r.lastAgentIterationId === "string"
            ? r.lastAgentIterationId
            : null;
        let raw = r.jsonResponse;
        try {
          raw = raw || JSON.parse(r.response);
        } catch {
          fail(
            502,
            "invalid_agent_output",
            "The agent response could not be decoded.",
          );
        }
        let answer;
        try {
          answer = validation.validateAnswer(
            validation.decodeAnswer(raw, knowledge),
            knowledge,
            { question: input.question },
          );
        } catch (validationError) {
          const reasons = {
            "Unverified quote or source": "citation_mismatch",
            "Current question requires the current release source":
              "source_version_mismatch",
            "Incomplete citation pair": "incomplete_citation",
            "Invalid native Make output fields": "native_shape_mismatch",
          };
          const reason = ["quote_mismatch", "unknown_source"].includes(
            validationError.reason,
          )
            ? validationError.reason
            : reasons[validationError.message] || "invalid_answer";
          logger(
            JSON.stringify({
              requestId,
              executionId: id,
              event: "answer_validation_failed",
              reason,
            }),
          );
          fail(
            502,
            "unverified_agent_answer",
            `The answer failed source validation (${reason}) and has been withheld.`,
          );
        }
        result = {
          ...answer,
          sourceCommit: knowledge.currentRef || knowledge.ref,
          archiveCommit: knowledge.ref,
          executionTimeMs: r.executionTimeMs || null,
          chargedCenticredits: charged,
          iterationId: upstream,
          ...(verifying
            ? {
                verificationProfile: "fixed-single-step",
                allocatedCenticredits: allocationCenti,
              }
            : {}),
          citationValidation:
            "Source URL and quoted text verified against the pinned repository snapshot; semantic entailment is not automatically proven.",
          retrievalSteps: (Array.isArray(r.executionSteps)
            ? r.executionSteps
            : []
          )
            .filter(
              (step) =>
                step?.role === "tool" ||
                (Array.isArray(step?.toolCalls) && step.toolCalls.length),
            )
            .map((step) => ({
              role: step.role === "tool" ? "tool" : "assistant",
              toolCallCount: Array.isArray(step.toolCalls)
                ? step.toolCalls.length
                : 0,
              ...(step.toolResponse
                ? {
                    toolResponse: {
                      name:
                        step.toolResponse.name === "essential_context_retriever"
                          ? "essential_context_retriever"
                          : "unrecognized",
                      status: ["ok", "error"].includes(step.toolResponse.status)
                        ? step.toolResponse.status
                        : "unknown",
                      toolType:
                        step.toolResponse.toolType === "rag"
                          ? "rag"
                          : "unknown",
                    },
                  }
                : {}),
            })),
        };
      } else if (workflow.startsWith("crm-contact-")) {
        const client = hubspotClient(env, fetcher);
        const callbacks = {
          onWrite: () => {
            dispatched = true;
          },
          onReceipt: (id) => {
            upstream = id;
          },
        };
        if (workflow === "crm-contact-update") {
          const owned = await db
            .prepare(
              "SELECT id FROM executions WHERE owner=? AND workflow IN ('crm-contact-create','crm-contact-update') AND upstream_id=? AND status='succeeded' AND expires_at>? LIMIT 1",
            )
            .bind("operator", input.id, now)
            .first();
          if (!owned)
            fail(
              404,
              "crm_contact_not_owned",
              "Only an unexpired contact receipt created by this application can be updated.",
            );
          result = await client.update(input, callbacks);
        } else result = await client.create(input, callbacks);
        upstream = result.contact.id;
      } else {
        const prior = await db
          .prepare("SELECT * FROM leads WHERE domain=? AND expires_at>?")
          .bind(input.domain, now)
          .first();
        if (prior)
          result = {
            ...JSON.parse(prior.data_json),
            leadId: prior.id,
            reused: true,
          };
        else {
          const data = await research(input.domain, allowed(env), fetcher),
            digest = await sha(JSON.stringify(data.evidence)),
            leadId = crypto.randomUUID();
          await db
            .prepare(
              "INSERT INTO leads (id,domain,source_url,data_json,digest,observed_at,expires_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(domain) DO UPDATE SET source_url=excluded.source_url,data_json=excluded.data_json,digest=excluded.digest,observed_at=excluded.observed_at,expires_at=excluded.expires_at",
            )
            .bind(
              leadId,
              input.domain,
              data.source,
              JSON.stringify(data),
              digest,
              now,
              now + TTL,
            )
            .run();
          const saved = await db
            .prepare("SELECT id FROM leads WHERE domain=?")
            .bind(input.domain)
            .first();
          result = { ...data, leadId: saved.id, reused: false };
        }
      }
      await db
        .prepare(
          "UPDATE executions SET status='succeeded',result_json=?,updated_at=?,charged_centi=?,upstream_id=? WHERE id=?",
        )
        .bind(JSON.stringify(result), Date.now(), charged, upstream, id)
        .run();
      await audit(db, requestId, workflow, "succeeded", id);
    } catch (error) {
      const safe =
        error instanceof PublicError
          ? { code: error.code, message: error.message }
          : {
              code: "upstream_unavailable",
              message:
                "The upstream service could not be reached. Review the execution before retrying.",
            };
      const status = dispatched && charged === null ? "uncertain" : "failed";
      await db
        .prepare(
          "UPDATE executions SET status=?,error_json=?,updated_at=?,charged_centi=?,upstream_id=? WHERE id=?",
        )
        .bind(status, JSON.stringify(safe), Date.now(), charged, upstream, id)
        .run();
      await audit(db, requestId, workflow, status, id);
      logger(
        JSON.stringify({
          requestId,
          executionId: id,
          event: "execution_failed",
          code: safe.code,
          reserved,
        }),
      );
    }
    return json(
      {
        execution: decode(
          await db
            .prepare("SELECT * FROM executions WHERE id=?")
            .bind(id)
            .first(),
        ),
      },
      201,
    );
  }
  async function creditStatus(db) {
    const current = await db
      .prepare("SELECT used_centi,limit_centi FROM budget WHERE id=1")
      .first();
    const used = current?.used_centi || 0,
      limit = current?.limit_centi ?? 5000;
    return {
      allocatedCredits: used / 100,
      approvedLimitCredits: limit / 100,
      remainingAllocationCredits: Math.max(0, limit - used) / 100,
      ownerApprovedCapCredits: verificationPolicy.approvedLimitCredits,
      normalReservationCredits: 7,
      verificationReservationCredits: VERIFICATION_RESERVATION / 100,
    };
  }
  return async (req, env, ctx = {}) => {
    const started = Date.now(),
      requestId = crypto.randomUUID(),
      url = new URL(req.url);
    let response;
    try {
      const path = url.pathname;
      if (["GET", "HEAD"].includes(req.method) && !path.startsWith("/api/")) {
        const name = path === "/" ? "/index.html" : path;
        if (!assets[name]) fail(404, "not_found", "Page not found.");
        const type = name.endsWith(".css")
          ? "text/css"
          : name.endsWith(".js")
            ? "text/javascript"
            : name.endsWith(".svg")
              ? "image/svg+xml"
              : name.endsWith(".xml")
                ? "application/xml"
                : name.endsWith(".png")
                  ? "image/png"
                  : name.endsWith(".ico")
                    ? "image/x-icon"
                    : name.endsWith(".webmanifest")
                      ? "application/manifest+json"
                      : name.endsWith(".txt")
                        ? "text/plain"
                        : "text/html";
        const asset = assets[name];
        const body =
          typeof asset === "string"
            ? asset
            : asset.encoding === "base64"
              ? Uint8Array.from(atob(asset.body), (c) => c.charCodeAt(0))
              : asset.body;
        response = new Response(req.method === "HEAD" ? null : body, {
          headers: {
            "content-type":
              type +
              (type.startsWith("image/") && !type.endsWith("svg+xml")
                ? ""
                : "; charset=utf-8"),
            "cache-control": "no-cache",
          },
        });
      } else {
        if (!["GET", "POST"].includes(req.method))
          fail(405, "method_not_allowed", "Method not supported.");
        if (!env.DB)
          fail(
            503,
            "database_unconfigured",
            "Persistent storage is not configured.",
          );
        const now = Date.now();
        const bucket = await sha(
          (req.headers.get("cf-connecting-ip") || "local") +
            ":" +
            Math.floor(now / 60000),
        );
        const rate = await env.DB.prepare(
          "INSERT INTO rate_limits (key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",
        )
          .bind(bucket, now + 60000)
          .first();
        if (rate.count > 60)
          fail(
            429,
            "rate_limited",
            "Too many requests. Try again in a minute.",
          );
        if (req.method === "GET" && path === "/api/health") {
          await env.DB.prepare("SELECT id FROM budget LIMIT 1").first();
          response = json({
            status: "healthy",
            storage: "D1",
            sourceCommit: commit,
            knowledgeCommit: knowledge.currentRef || knowledge.ref,
          });
        } else if (req.method === "GET" && path === "/api/status") {
          const cached = await env.DB.prepare(
            "SELECT * FROM integration_cache WHERE name=?",
          )
            .bind("make")
            .first();
          const snapshot = cached ? JSON.parse(cached.value_json) : null;
          const crmCached = await env.DB.prepare(
            "SELECT * FROM integration_cache WHERE name=?",
          )
            .bind("hubspot")
            .first();
          const crmSnapshot = crmCached
            ? JSON.parse(crmCached.value_json)
            : null;
          response = json({
            make: {
              configured: !!env.MAKE_API_KEY,
              verification: snapshot
                ? {
                    agent: snapshot.agent,
                    scenarioCount: snapshot.scenarios.length,
                  }
                : null,
              observedAt: cached
                ? new Date(cached.observed_at).toISOString()
                : null,
            },
            research: {
              configured: true,
              provider: "Public company website metadata",
              allowedDomains: allowed(env),
            },
            crm: {
              ...crmConfiguration(env),
              status: crmConfiguration(env).configured
                ? "configured"
                : "unconfigured",
              readVerified:
                crmConfiguration(env).configured && !!crmSnapshot?.readVerified,
              observedAt: crmCached
                ? new Date(crmCached.observed_at).toISOString()
                : null,
            },
            authentication: {
              requiredForExecution: true,
              method: "Operator access key",
            },
            creditPolicy: {
              maximumAllocatedCredits: verificationPolicy.approvedLimitCredits,
              maximumUnreconciledCalls: Math.floor(
                verificationPolicy.approvedLimitCredits / 7,
              ),
              allocationPerCallCredits: 7,
              automaticRetries: false,
            },
            retentionDays: 7,
          });
        } else {
          const origin = req.headers.get("origin");
          if (req.method === "POST" && origin && origin !== url.origin)
            fail(
              403,
              "origin_denied",
              "Use the application from its own origin.",
            );
          const token = req.headers
            .get("authorization")
            ?.match(/^Bearer ([^\s]+)$/)?.[1];
          const operator = !!(
            env.OPERATOR_API_KEY &&
            token &&
            (await secureEqual(token, env.OPERATOR_API_KEY))
          );
          const maintenance = !!(
            req.method === "POST" &&
            path === "/api/maintenance/retention" &&
            env.MAINTENANCE_API_KEY &&
            token &&
            (await secureEqual(token, env.MAINTENANCE_API_KEY))
          );
          const scenarioAudit = !!(
            req.method === "POST" &&
            path === "/api/scenarios/audit" &&
            env.SCENARIO_AUDIT_KEY &&
            token &&
            (await secureEqual(token, env.SCENARIO_AUDIT_KEY))
          );
          if (!operator && !maintenance && !scenarioAudit)
            fail(401, "unauthorized", "An operator access key is required.");
          if (req.method === "POST" && path === "/api/budget/scenario-reserve")
            response = json(
              await reserveScenarioVerification(
                env.DB,
                await bodyOf(req),
                requestId,
              ),
            );
          else if (
            req.method === "POST" &&
            path === "/api/budget/scenario-settle"
          )
            response = json(
              await settleScenarioVerification(
                env.DB,
                await bodyOf(req),
                requestId,
              ),
            );
          else if (req.method === "POST" && path === "/api/scenarios/audit")
            response = json(
              await registerScenarioAudit(env.DB, await bodyOf(req)),
              201,
            );
          else if (req.method === "GET" && path === "/api/scenarios/audit") {
            const rows = await env.DB.prepare(
              "SELECT id,actor,action,outcome,created_at FROM audit_events WHERE actor LIKE 'make:%' AND expires_at>? ORDER BY created_at DESC LIMIT 50",
            )
              .bind(now)
              .all();
            response = json({ events: rows.results, externalMessagesSent: 0 });
          } else if (req.method === "GET" && path === "/api/workflows")
            response = json({
              workflows: [
                {
                  id: "repository-agent",
                  name: "Repository knowledge agent",
                  provider: "Make AI Agents",
                  configured: !!env.MAKE_API_KEY,
                },
                {
                  id: "company-research",
                  name: "Company website research",
                  provider: "Public company website",
                  configured: true,
                },
                {
                  id: "crm-contact-create",
                  name: "HubSpot test contact create",
                  provider: "HubSpot",
                  configured: crmConfiguration(env).configured,
                },
                {
                  id: "crm-contact-update",
                  name: "HubSpot test contact update",
                  provider: "HubSpot",
                  configured: crmConfiguration(env).configured,
                },
              ],
            });
          else if (req.method === "POST" && path === "/api/crm/verify") {
            strict(await bodyOf(req), []);
            const result = await hubspotClient(env, fetcher).inspect();
            await env.DB.prepare(
              "INSERT INTO integration_cache (name,value_json,observed_at) VALUES (?,?,?) ON CONFLICT(name) DO UPDATE SET value_json=excluded.value_json,observed_at=excluded.observed_at",
            )
              .bind("hubspot", JSON.stringify(result), Date.now())
              .run();
            await audit(env.DB, requestId, "crm-inspection", "succeeded");
            response = json(result);
          } else if (
            req.method === "POST" &&
            (path === "/api/crm/contacts" ||
              /^\/api\/crm\/contacts\/[0-9]{1,30}\/update$/.test(path))
          ) {
            const body = await bodyOf(req);
            const updating = path.endsWith("/update");
            if (Object.hasOwn(body, "id"))
              fail(
                400,
                "unknown_field",
                "Contact ID must come from the route.",
              );
            response = await execute(
              req,
              env,
              updating ? "crm-contact-update" : "crm-contact-create",
              updating ? { ...body, id: path.split("/")[4] } : body,
              requestId,
            );
          } else if (
            req.method === "GET" &&
            /^\/api\/crm\/contacts\/[0-9]{1,30}$/.test(path)
          ) {
            requireCRM(env);
            const id = path.split("/")[4];
            const owned = await env.DB.prepare(
              "SELECT id FROM executions WHERE owner=? AND workflow IN ('crm-contact-create','crm-contact-update') AND upstream_id=? AND status IN ('succeeded','uncertain') AND expires_at>? LIMIT 1",
            )
              .bind("operator", id, now)
              .first();
            if (!owned)
              fail(
                404,
                "crm_contact_not_owned",
                "Only contacts with an unexpired application receipt can be retrieved.",
              );
            const contact = await hubspotClient(env, fetcher).get(id);
            await audit(env.DB, requestId, "crm-contact-read", "succeeded");
            response = json({
              contact,
              mode: "test-only",
              readBackVerified: true,
            });
          } else if (
            req.method === "POST" &&
            path === "/api/integrations/verify"
          ) {
            strict(await bodyOf(req), []);
            const agent = await inspectAgent(env);
            const inventory = await make(env, `/scenarios?teamId=${TEAM}`);
            const scenarios = (inventory.scenarios || []).map((s) => ({
              id: s.id,
              name: s.name,
              active: !!s.isActive,
              linked: !!s.islinked,
            }));
            const result = { agent, scenarios };
            await env.DB.prepare(
              "INSERT INTO integration_cache (name,value_json,observed_at) VALUES (?,?,?) ON CONFLICT(name) DO UPDATE SET value_json=excluded.value_json,observed_at=excluded.observed_at",
            )
              .bind("make", JSON.stringify(result), Date.now())
              .run();
            await audit(
              env.DB,
              requestId,
              "integration-inspection",
              "succeeded",
            );
            response = json(result);
          } else if (
            req.method === "POST" &&
            (path === "/api/agent/ask" ||
              path === "/api/agent/verify" ||
              path === "/api/leads/research" ||
              /^\/api\/workflows\/[^/]+\/execute$/.test(path))
          )
            response = await execute(
              req,
              env,
              path === "/api/agent/verify"
                ? "repository-agent-verification"
                : path === "/api/agent/ask"
                  ? "repository-agent"
                  : path === "/api/leads/research"
                    ? "company-research"
                    : path.split("/")[3],
              await bodyOf(req),
              requestId,
            );
          else if (req.method === "GET" && path === "/api/backup") {
            const backup = await exportBackup(env.DB, commit);
            await audit(env.DB, requestId, "backup-export", "succeeded");
            response = json(backup);
            response.headers.set(
              "content-disposition",
              `attachment; filename="make-enterprise-backup-${backup.createdAt.slice(0, 10)}.json"`,
            );
          } else if (req.method === "GET" && path === "/api/executions") {
            const rows = await env.DB.prepare(
              "SELECT * FROM executions WHERE owner=? AND expires_at>? ORDER BY created_at DESC LIMIT 30",
            )
              .bind("operator", now)
              .all();
            response = json({ executions: rows.results.map(decode) });
          } else if (
            req.method === "GET" &&
            /^\/api\/executions\/[a-f0-9-]{36}$/.test(path)
          ) {
            const row = await env.DB.prepare(
              "SELECT * FROM executions WHERE id=? AND owner=? AND expires_at>?",
            )
              .bind(path.split("/")[3], "operator", now)
              .first();
            if (!row) fail(404, "not_found", "Execution not found.");
            response = json({ execution: decode(row) });
          } else if (
            req.method === "GET" &&
            /^\/api\/leads\/[a-f0-9-]{36}$/.test(path)
          ) {
            const row = await env.DB.prepare(
              "SELECT * FROM leads WHERE id=? AND expires_at>?",
            )
              .bind(path.split("/")[3], now)
              .first();
            if (!row) fail(404, "not_found", "Research record not found.");
            response = json({
              lead: { ...JSON.parse(row.data_json), id: row.id },
            });
          } else if (path.startsWith("/api/crm/")) {
            requireCRM(env);
            fail(404, "not_found", "CRM route not found.");
          } else if (req.method === "GET" && path === "/api/budget") {
            response = json(await creditStatus(env.DB));
          } else if (
            req.method === "POST" &&
            path === "/api/budget/authorize"
          ) {
            const input = await bodyOf(req);
            strict(input, ["approvedLimitCredits"]);
            if (
              input.approvedLimitCredits !==
              verificationPolicy.approvedLimitCredits
            )
              fail(
                400,
                "approval_mismatch",
                "Requested limit must match the owner's reviewed approval.",
              );
            const current = await creditStatus(env.DB);
            if (
              ![
                verificationPolicy.previousLimitCredits,
                verificationPolicy.approvedLimitCredits,
              ].includes(current.approvedLimitCredits)
            )
              fail(
                409,
                "budget_limit_conflict",
                "Review the existing limit before changing it.",
              );
            const now = Date.now();
            const result = await env.DB.batch([
              env.DB.prepare(
                "INSERT INTO budget (id) VALUES (1) ON CONFLICT(id) DO NOTHING",
              ),
              env.DB.prepare(
                "INSERT INTO audit_events (id,request_id,actor,action,outcome,execution_id,created_at,expires_at) SELECT ?,?,'operator',?,'succeeded',NULL,?,? FROM budget WHERE id=1 AND limit_centi=?",
              ).bind(
                crypto.randomUUID(),
                requestId,
                "credit-limit-authorized-" +
                  verificationPolicy.approvedLimitCredits,
                now,
                now + TTL,
                verificationPolicy.previousLimitCredits * 100,
              ),
              env.DB.prepare(
                "UPDATE budget SET limit_centi=? WHERE id=1 AND limit_centi=?",
              ).bind(
                verificationPolicy.approvedLimitCredits * 100,
                verificationPolicy.previousLimitCredits * 100,
              ),
            ]);
            const after = await creditStatus(env.DB);
            if (
              after.approvedLimitCredits !==
              verificationPolicy.approvedLimitCredits
            )
              fail(
                409,
                "budget_limit_conflict",
                "The current limit needs operator review.",
              );
            response = json({
              ...after,
              limitChanged: result[2].meta.changes === 1,
              approvalDate: verificationPolicy.approvedOn,
            });
          } else if (
            req.method === "POST" &&
            path === "/api/budget/reconcile"
          ) {
            strict(await bodyOf(req), []);
            // D1 batch is atomic. Unknown charges retain their full allocation; settled receipts never reset lifetime spend.
            const settled =
              "workflow IN ('repository-agent','repository-agent-verification') AND charged_centi IS NOT NULL AND status IN ('succeeded','failed')";
            await env.DB.batch([
              env.DB.prepare(
                "INSERT INTO budget (id) VALUES (1) ON CONFLICT(id) DO NOTHING",
              ),
              env.DB.prepare(
                `UPDATE budget SET used_centi=used_centi-COALESCE((SELECT SUM(reserved_centi-charged_centi) FROM executions WHERE ${settled}),0) WHERE id=1`,
              ),
              env.DB.prepare(
                `UPDATE executions SET reserved_centi=charged_centi WHERE ${settled}`,
              ),
            ]);
            const current = await env.DB.prepare(
              "SELECT used_centi,limit_centi FROM budget WHERE id=1",
            ).first();
            await audit(
              env.DB,
              requestId,
              "credit-reconciliation",
              "succeeded",
            );
            response = json({
              allocatedCredits: current.used_centi / 100,
              approvedLimitCredits: current.limit_centi / 100,
              remainingAllocationCredits:
                Math.max(0, current.limit_centi - current.used_centi) / 100,
              limitChanged: false,
            });
          } else if (
            req.method === "POST" &&
            path === "/api/maintenance/retention"
          ) {
            strict(await bodyOf(req), []);
            await env.DB.batch(
              ["executions", "audit_events", "leads"]
                .map((table) =>
                  env.DB.prepare(
                    `DELETE FROM ${table} WHERE expires_at < ?`,
                  ).bind(now),
                )
                .concat([
                  env.DB.prepare(
                    "DELETE FROM rate_limits WHERE reset_at < ?",
                  ).bind(now),
                ]),
            );
            await audit(
              env.DB,
              requestId,
              "retention-maintenance",
              "succeeded",
              null,
              operator ? "operator" : "maintenance",
            );
            response = json({
              purged: true,
              retentionDays: 7,
              budgetPreserved: true,
            });
          } else fail(404, "not_found", "API route not found.");
        }
      }
    } catch (error) {
      logger(
        JSON.stringify({
          requestId,
          event: "request_error",
          name: error.name,
          code: error instanceof PublicError ? error.code : "internal_error",
          frames:
            typeof error.stack === "string"
              ? error.stack
                  .split("\n")
                  .slice(1, 4)
                  .map((x) => x.replace(/https?:\/\/[^ )]+/g, "[runtime]"))
              : [],
        }),
      );
      response = json(
        {
          error: {
            code: error instanceof PublicError ? error.code : "internal_error",
            message:
              error instanceof PublicError
                ? error.message
                : "The service could not complete this request.",
            requestId,
          },
        },
        error instanceof PublicError ? error.status : 500,
      );
    }
    const headers = new Headers(response.headers);
    headers.set("x-request-id", requestId);
    headers.set("x-content-type-options", "nosniff");
    headers.set("referrer-policy", "no-referrer");
    headers.set(
      "permissions-policy",
      "camera=(), microphone=(), geolocation=()",
    );
    headers.set(
      "strict-transport-security",
      "max-age=31536000; includeSubDomains",
    );
    // Cloudflare copies this fresh nonce onto its own injected bot-detection script.
    // Never enable unsafe-inline to accommodate platform injection.
    const nonce = btoa(
      String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))),
    );
    headers.set(
      "content-security-policy",
      `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
    );
    logger(
      JSON.stringify({
        requestId,
        method: req.method,
        path: url.pathname,
        status: response.status,
        durationMs: Date.now() - started,
      }),
    );
    return new Response(response.body, { status: response.status, headers });
  };
}
