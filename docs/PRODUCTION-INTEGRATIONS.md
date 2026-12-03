# Operational integration configuration

## Make API and knowledge agent

- Region: `eu1.make.com`; team: `3365938`.
- Existing agent: `Make Repo Kennisagent`, ID `0a8be23e-73f4-4856-9b7b-f2932f82e84a`.
- Existing provider connection: `12392068`, Make AI Provider, model `medium`.
- Seven documents remain at source commit `885c72b6a247ef9f9aabe7bc540339888397f403`.
- Provider limits: 2,400 output tokens; configured Make timeout 45 seconds, recursion limit five. The backend transport timeout is 65 seconds and the UI allows 90 seconds.

The backend authenticates with `Authorization: Token …` to the [official Make AI Agents API](https://developers.make.com/api-documentation/api-reference/ai-agents). It checks the actual agent, exact instruction SHA-256, token limit and absence of mutation tools before running. `POST /ai-agents/v1/agents/{id}/run?teamId=3365938` uses a new execution UUID as thread ID, one user message and no requested tool overrides. Native output consists of `status`, `answer`, `source` and `quote`; server validation converts it to the public answer/citations contract. There are no browser-visible Make credentials.

Refresh account inspection with authenticated `POST /api/integrations/verify` and `{}`. This does not run scenarios or invoke a model. Detailed scenario names are operator-only; public status exposes an aggregate count and the approved agent summary. Inspection caches are timestamped and do not establish permanent service health.

The current acceptance covers eight cases: seven baseline passes plus a targeted successful tenant-retrieval retest on the final runtime. The first multilingual hint failed; full pinned source copies for explicitly named files fixed the retrieval gap while preserving native RAG and exact citation checks. The current local suite has 142 Node tests and 14 browser checks. Seven archive documents remain unchanged; current capability source is pinned at `5a19c13ef21ee5891bbb26ffb87a2bdcfabc8f1f`. [Acceptance and failure provenance](PRODUCTION-ACCEPTANCE.md).

The runtime now uses a dedicated organization-bound token in `MAKE_API_KEY`, limited to `ai-agents:read`, `ai-agents:write` and `scenarios:read`. The official run endpoint requires agent-write; this scope also permits agent configuration changes, so it is not intrinsically read-only. The application exposes no such mutation API. See [credential setup/rotation](MAKE-RUNTIME-CREDENTIAL.md). Production agent/scenario inspection and denied datastore/token-admin reads passed after rotation. A fresh fixed single-step inference after rotation passed on 25 November and cost 1.91 credits; replay cost zero. See [current acceptance](PRODUCTION-ACCEPTANCE.md).

## Credit receipts

No purchase or upgrade is performed. Normal questions reserve seven credits against the owner-approved 100 total; fixed verification reserves five. Protected exact-limit approval preserves prior spend. Reported usage is atomically reconciled; uncertain calls retain their allocation and are not automatically retried. Latest use is 87.72/100, including failed attempts. Private live budget is authoritative; this is not a provider-wide billing cap.

A separate six-credit scenario reservation and bounded settlement records the operator's reviewed Make receipt without duplicate refunds. The backend does not independently verify external receipt authenticity. The actual isolated audit probe cost one credit and is included in lifetime spend.

## Company website research

The configured provider is direct public HTTPS website metadata, not a paid enrichment API. The default allowlist is `make.com`, `cloudflare.com`, `github.com`. Requests accept a root domain only. Redirects remain on that exact domain or its `www` host, with no IPs, arbitrary paths, ports or credentials. Robots and HTML responses have explicit byte/time/redirect bounds. The service parses title/description with parse5, retains source excerpts and observation time, and deduplicates by domain. Missing employee counts, contacts and scores remain null/empty. The actual Make.com and Cloudflare journeys were verified live.

Add a broader research provider only with authorized credentials, reviewed terms and privacy scope, attribution and corresponding adapter tests. Do not relabel this metadata pipeline as verified firmographics or contact discovery.

## CRM

Version 2.4 adds a direct server-side HubSpot adapter using the owner's explicitly approved contact-only service key and existing EU1 account. `CRM_MODE=test-only` permits only clearly marked test contacts and explicit write confirmation. Create/find/read/update operations persist execution receipts and verify destination readback; duplicate email never silently overwrites a contact. See [HubSpot configuration, limits and live evidence](HUBSPOT-INTEGRATION.md).

The legacy Make HubSpot/audit scenario remains inactive/unlinked and is not invoked by this adapter. Its old Slack module now uses the approved internal audit endpoint, but the upstream native Make HubSpot connection remains absent. This does not make the knowledge agent write-capable or enable customer-data automation. Missing/misconfigured HubSpot settings still return `503 crm_unconfigured` without writes.

## Existing scenarios

The active three-module webhook/datastore flow is preserved; its literal shared order key needs a reviewed identity/datastore contract before testing. Three Slack modules were replaced with internal audit calls using native keychain 290520. A separate one-operation on-demand probe verified actual audit delivery and returned to inactive; the original workflows were not executed. [Audit evidence](evidence/release-2.6.0-make-audit.json).

The nine old queued requests were rechecked and deleted by exact IDs after owner approval. All four queue readbacks were zero and all five scenario blueprints/activation states remained unchanged. This cleanup did not execute a workflow. Missing OpenAI/HubSpot Make connections, support/knowledge sources and actual batch destination remain prerequisites. The audit credential has no AI/CRM permissions. [Exact scenario and queue status](LEGACY-SCENARIO-READINESS.md).
