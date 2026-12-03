# Operational architecture

The public operational application is a dependency-light Cloudflare Worker hosted by Sites. It serves vanilla HTML/CSS/JavaScript and same-origin JSON APIs. GitHub Pages remains the explicitly synthetic reference laboratory. No fixtures are used to produce operational API results.

```mermaid
flowchart LR
  Visitor[Public browser] --> Public[Health / capability status]
  Operator[Operator with access key] --> API[Same-origin Worker API]
  API --> D1[(D1 execution ledger)]
  API --> Make[Existing Make Repo Kennisagent]
  API --> Websites[Allowlisted public company websites]
  Make --> Validator[Pinned source / quotation validation]
  Validator --> D1
```

## Security boundaries

Public GET health/status routes expose capability metadata only. Executions, results, history, Make inventory inspection and retention maintenance require a separate 256-bit operator bearer key. The UI keeps it in tab memory. There are no public CRM writes, outbound messages or browser-visible Make credentials. This is a single-operator showcase, not a multi-tenant SaaS or enterprise SSO product.

Unsafe cross-origin requests are denied. JSON requests have a 16 KB streamed size limit and strict field validation. A database-backed per-IP/minute limit caps API requests at 60; the trusted Cloudflare client IP header is used on the hosted runtime. CSP permits same-origin application scripts and a fresh cryptographic response nonce for Cloudflare’s injected bot-detection script, without `unsafe-inline`. Third-party resources, framing and cross-origin API connections remain blocked. This follows [Cloudflare’s nonce guidance](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/#javascript-detections). Errors and logs omit upstream response bodies, credentials and user inputs. Correlation IDs are generated server-side.

## Executions and persistence

D1 migrations in `production/drizzle/` create executions, a lifetime credit ledger, audit events, rate-limit buckets, research records and integration inspection cache. Unique operator/workflow/idempotency keys prevent repeated upstream writes/calls. Different input under the same key produces 409. A request claims its record before contacting the provider. No automatic model retries occur. A timeout after dispatch is `uncertain`, keeps its allocation and requires inspection; retrying the same key returns its original record. There is deliberately no background job queue or assertion of exactly-once delivery to Make.

Questions and results may contain operator-entered information: use public repository questions only. Retrieval hides expired records after seven days. Protected `POST /api/maintenance/retention` physically deletes expired execution/audit/research data and old rate buckets. It must be called by an operator or an authorized scheduler; automatic cleanup was explicitly deferred by the owner. An optional maintenance-only credential is supported by the code but is not configured: it cannot read history, reconcile credits or execute workflows. Integration metadata remains until the next inspection. The global credit allowance is never reset by retention. Provider-side retention and platform backups follow those providers' policies; application deletion is not a provider erasure request.

## Make agent

The server calls the officially supported `/api/v2/ai-agents/v1/agents/{id}/run?teamId=...` API using the existing read-only agent, not a new scenario. Before each metered call it verifies identity, seven documents, no scenario/MCP tools, model `medium`, output token limit and pinned commit in the instructions. The seven uploaded archive documents remain at `885c72b6a247ef9f9aabe7bc540339888397f403`; the inline current-release source is pinned at `5a19c13ef21ee5891bbb26ffb87a2bdcfabc8f1f`. The Worker build preserves source `id`/`ref`/`inline` metadata and rejects archive citations for explicitly current operational questions. Live health/status still establish the actual runtime identity. Native source IDs resolve to a reviewed immutable URL (exact URLs remain backward compatible). Citations must have the exact allowlisted commit URL and a quotation present in that source. This proves provenance, not semantic entailment of every model claim.

The owner-approved total is 100 existing credits; previous spend is preserved. Normal questions reserve seven, fixed verification five, and the separate bounded external scenario probe six. Actual provider usage can be reconciled atomically; unknown usage stays allocated. The external probe settlement is an operator attestation after reading the real Make log, not server-side independent receipt verification. Unique settlement IDs prevent duplicate refunds. Current recorded allocation is 87.72/100. This is not an account-wide Make billing cap.

For explicitly named catalog archive filenames, `agent-request.cjs` supplies generic English/multilingual retrieval guidance and at most two complete pinned source copies, each at most 16 KiB. Only trusted catalog IDs/text enter the additional system prompt; arbitrary user text is never promoted into instructions. Native retrieval is still requested, source/version checks are unchanged and the stored agent permissions/prompt are preserved. Other questions retain an empty run configuration.

## Research and CRM

Research fetches actual HTTPS homepage metadata from three configured organizational domains. Redirects stay on the exact approved domain or its `www` host. Robots failures fail closed (404 is treated as no published policy). Content and redirect counts are bounded. HTML is parsed with parse5; output includes observation time, title/description excerpts and the source URL. Existing domain records are reused for seven days. Metadata is self-published evidence, not independently corroborated firmographics, verified contact information or AI lead scoring. No inferred email addresses or personal contacts are produced.

The direct HubSpot adapter is configured with a dedicated encrypted contact-only service key and `CRM_MODE=test-only`. Operator authorization, same-origin checks, exact per-write confirmation, reserved test addresses and application markers guard create/read/update operations. Durable receipts/idempotency, duplicate lookup, ownership checks and destination readback prevent silent duplicate/ambiguous success claims. No customer writes, messaging or deletion API is exposed. Missing configuration returns 503. See [HubSpot integration](HUBSPOT-INTEGRATION.md). The independent inactive Make HubSpot/audit scenario 8199351 is preserved and is not invoked by this adapter.

## Existing Make scenarios

Inventory inspection reads scenario metadata; it never edits or executes existing scenarios. Active scenario 8199349 is a three-module webhook → datastore → response flow. Its historical DLQ/idempotency name exceeds its actual safeguards. It is not used by this application: its fallback fixed order ID could overwrite a record. Other scenarios remain inactive/unlinked templates. Operational workflows here are the real repository-agent call and company-source research, not a claim that all historical blueprints are production integrations.


## Internal audit and isolated recovery

`POST /api/scenarios/audit` accepts the operator or dedicated append-only `SCENARIO_AUDIT_KEY`; `GET` requires the operator. Strict fields restrict scenario identities, event IDs, event type and outcome; arbitrary customer bodies are rejected. Durable payload hashes enforce matching replay and conflicting-key rejection. The UI shows private audit metadata and clears it on lock.

Three legacy messaging modules now reference the restricted Make keychain and fixed HTTPS endpoint with redirects disabled. A separate one-module manual probe verified actual Make-to-D1 delivery without processing original webhook queues. Legacy provider bindings and destination semantics remain incomplete; see [per-scenario status](LEGACY-SCENARIO-READINESS.md).

The recovery Worker has a separate owner-private project and `RECOVERY_DB`, with no production binding or integration credentials. Site bypass and application bearer authentication are both required. Restore accepts only a validated full snapshot into an empty target, atomically verifies checksum/counts/credit ledger, allows matching read-only replay and refuses other snapshots. Bounded prepared JSON import supports the export size limits. [Hosted recovery](HOSTED-RECOVERY.md) distinguishes the verified application-level drill from managed PITR/traffic failover.
