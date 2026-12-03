# Legacy Make scenario prerequisites

Updated December 3, 2026. The public website uses its own protected Make-agent, research and HubSpot adapters. These do not execute the five older webhook scenarios.

## Verified changes

Three Slack modules in scenarios 8199345, 8199351 and 8199353 were replaced with the approved internal audit endpoint. Other modules/routing and original activation states were preserved. HTTP v4 references Make keychain 290520, not a plaintext blueprint credential. The URL is fixed and redirects are disabled. The key can append only bounded audit metadata for the five allowlisted scenario IDs; it cannot read history or operate AI/CRM/backups. The keychain itself is not a per-host allowlist.

A separate one-module on-demand probe, scenario 8930340, completed execution `6844326b7f4241e3988261b6371cdc3a`: one operation, 100 centicredits and a verified D1 receipt. It returned to inactive without a webhook or schedule. This proves Make-to-backend audit delivery, not completion of the original workflows. No external messages were sent. [Migration](evidence/release-2.6.0-scenario-migration.json), [actual execution](evidence/release-2.6.0-make-audit.json).

## Open per scenario

| ID | Actual state | Required before safe execution |
| --- | --- | --- |
| 8199349 | Active webhook → datastore → response; literal shared write key | Approved input identity/schema and isolated datastore/key policy; collision-safe mapping; then success/failure/duplicate tests without overwriting existing records |
| 8199345 | Inactive support flow; upstream OpenAI connection absent | Authorized provider connection and actual support source/policy, valid input schema, reviewed read-only output; existing audit destination is ready |
| 8199351 | Inactive HubSpot batch; Make HubSpot connection absent | Native Make HubSpot authorization, test-only field/ownership/confirmation guards equivalent to the direct adapter, valid input schema and duplicate handling; existing audit destination is ready |
| 8199353 | Inactive branch/iterator/count flow with internal audit | An actual approved batch destination and validated write contract, safe replay/partial-failure handling and idempotency; iterator/aggregator output alone is not an ETL result |
| 8199357 | Inactive completion flow; upstream OpenAI connection absent | Authorized provider connection, actual tenant-scoped knowledge source and validated source citations; a completion module is not a vector index |

The existing default Make AI provider does not establish an OpenAI module connection. The encrypted HubSpot backend secret is not a native Make OAuth connection and was not extracted or copied. Do not select unrelated accounts or broaden the audit credential to substitute for either connection.

## Queued requests

Read-only inspection found two support, three CRM, two batch and two knowledge requests, all dated November 4. Every queue item detail returned an empty `data` object on the latest inspection. No usable business input or test ownership can be established from those responses; no body values are published.

After the owner requested completion following the limited-deletion explanation, each of the exact nine IDs was re-read and matched its creation time, scope, size and empty returned data. They were deleted with explicit ID arrays, never a blanket delete. All four queue readbacks were zero; all five scenario blueprint hashes and activation states matched before/after. No scenario, AI, messaging or CRM action ran. [Cleanup evidence](evidence/release-2.6.0-queue-cleanup.json).

An earlier preflight hit Make HTTP 429 before any DELETE was dispatched. That failure was preserved privately; the subsequent completed attempt paced requests and rechecked every item. Exact reviewed IDs and private before/after metadata remain under ignored `exports/`; no payload values or credentials were published.

For new isolated tests use approved synthetic input and non-customer destinations. Do not activate the old workflows until providers, input validation, destinations and queue handling are resolved. Existing names do not prove billing reconciliation, DLQ, token-bucket throttling, Pinecone search, exactly-once delivery or self-healing.
