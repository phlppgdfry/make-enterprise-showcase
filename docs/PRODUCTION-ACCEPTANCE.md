# Production acceptance — 1 December 2026

**Public controlled showcase: verified. Unrestricted enterprise/customer production readiness: NO.** Earlier evidence remains in the [25 November report](PRODUCTION-ACCEPTANCE-2026-11-25.md). This report records actual operations, including unsuccessful attempts; a passing model test is not a security certification or proof of every generated statement.

## Release identity

- Application/backend: https://make-enterprise-workbench-phlppgdfry.kippieg.chatgpt.site
- Health: https://make-enterprise-workbench-phlppgdfry.kippieg.chatgpt.site/api/health
- Documentation: https://phlppgdfry.github.io/make-enterprise-showcase/
- Version **2.5.0**, runtime commit **`b9f39d47d8d550789c11db485a4a5d69a60d16a8`**.
- Sites artifact `a5d23de5194fc529c5d582eff66756f39d04af89`, saved version **17**, deployment `appgdep_6b0ee7f940dc819191a5daa9d02d3ee2`: **succeeded**, environment revision **3**.
- Current capability source `2cfe2004758776791d70b3b251e35c737a51c8c4`; seven archive documents remain at `885c72b6a247ef9f9aabe7bc540339888397f403`.
- The report/evidence delivery commit is a documentation-only follow-up, traceable through Git history to the exact tested runtime above. Runtime rebuilds are not required for documentation-only changes.

## Release gates

| Gate | Result | Verified evidence and boundary |
| --- | --- | --- |
| Repository audit/build | PASS | Existing stack and user changes preserved; Worker builds; actual public health reports the runtime above |
| Unit/integration/regression | PASS | **133 Node tests** including quota approval preserving spend, authorization, idempotency, exact citations and runtime source-ID serialization |
| Local browser | PASS | **12 desktop/mobile checks**, also green in CI; local provider fixtures are not cloud evidence |
| Public browser | PASS | Real desktop/mobile site, current source citation and saved real-answer replay, private quota display/clearing, no overflow/page errors/failed requests |
| Security review | PASS within scope | Auth/same-origin checks, bounded requests, write confirmation, credit gate, strict source validation; dependency audit reports zero vulnerabilities; 218 tracked/build files scanned against available local secrets with zero matches |
| Make agent | PASS | **Eight fresh cases on the published runtime**, including prompt injection, missing private data, current HubSpot restrictions and an actual successful knowledge-retrieval tool step |
| Agent preservation | PASS | Existing ID/name, seven context IDs unchanged, medium model/token cap retained, zero scenario/MCP mutation tools; only instructions updated |
| CRM | PASS for marked test records | Real public browser → Worker → HubSpot: create, duplicate lookup, separately confirmed update and destination readback for test contact `943101849812`; no messages/customer records |
| Research | PASS within scope | Fresh Cloudflare homepage metadata fetched on 1 December and read back; no invented contacts, enrichment or fit scores |
| Persistence/local recovery | PASS | Actual AES-256-GCM stored artifact authenticated and restored into isolated in-memory SQLite; **54 executions, three research rows, budget 6202/7500** preserved |
| Private offsite backup | PASS with limits | Final encrypted artifact visible in approved Drive account as owner-only; local sync-copy checksum verified. Remote downloaded-byte checksum and independent key escrow are not established |
| Incident email | PASS | Real health step passed; deliberate notification-test failure in run 46586430941; owner confirmed receiving email. Normal health run 46680386666 subsequently passed |
| Deployment/public URL | PASS | Provider success plus actual public API/assets/auth and browser checks |
| CI/CD/runtime | PASS | [Node/build/format/security](https://github.com/phlppgdfry/make-enterprise-showcase/actions/runs/46679093166), [browser](https://github.com/phlppgdfry/make-enterprise-showcase/actions/runs/46679093967), [Pages](https://github.com/phlppgdfry/make-enterprise-showcase/actions/runs/46679090234), [normal public health](https://github.com/phlppgdfry/make-enterprise-showcase/actions/runs/46680386666) |
| Legacy Make scenario execution | BLOCKED | Five actual blueprint inspections: active shared literal datastore key; inactive scenarios lack connection references and approved Slack destinations. No unsafe execution/activation/edit performed |
| Hosted disaster recovery | BLOCKED | Requires managed hosting restore/admin capability and an approved isolated hosted restore target; local recovery is not hosted recovery |
| Independent key custody/retention | BLOCKED | Encryption key remains separately on the owner's Mac as authorized; independent custody, recovery ownership and an approved retention policy still required |
| Automatic cleanup | NOT APPLICABLE to activation | Owner explicitly deferred it; remains off. Visibility expiry does not physically delete rows or HubSpot contacts |

## Credit accounting and failed attempt

The owner explicitly approved **75 existing credits total**. The protected one-time authorization changed only the limit from 50 to 75 and preserved the existing **46.07** spend. No purchase, reset or direct unbudgeted model execution occurred. The private UI now shows the actual allocation and blocks unsupported new dispatches.

The first December answer failed exact-source validation and was withheld, charging **1.95**. Its raw answer was not retained, so the precise original quotation/URL mismatch cannot be reconstructed. The correction lets the agent select a reviewed source ID; the server resolves its immutable URL and still checks the exact quotation and current-source requirement. Unknown IDs and mismatched quotes are rejected; safe diagnostic reason codes avoid logging raw answers.

A successful transition smoke call cost **1.78** and observed the preceding runtime during deployment propagation; it is not counted among the eight final-runtime cases. All **eight final-runtime cases were fresh**, costing **12.22**. Total recorded lifetime use is **62.02/75**, leaving **12.98**. The public browser replays an actual stored answer with zero new inference. Reservations remain seven credits for arbitrary questions and five for the fixed probe; this is an application control, not an account-wide provider billing cap.

## Evidence

- [Release identity and CI](evidence/release-2.5.0.json), [agent cases](evidence/release-2.5.0-agent.json), [preservation receipt](evidence/release-2.5.0-knowledge.json), [initial rejected attempt](evidence/release-2.5.0-initial-rejection.json)
- [Quota authorization](evidence/release-2.5.0-budget-authorization.json), [public browser](evidence/release-2.5.0-browser.json), [CRM roundtrip](evidence/release-2.5.0-hubspot.json), [fresh research/readback](evidence/release-2.5.0-research.json)
- [Actual encrypted-artifact recovery](evidence/release-2.5.0-encrypted-backup.json), [private Drive copy](evidence/release-2.5.0-drive-backup.json), [received incident notification](evidence/notification-acceptance-20261201.json)
- [Live read-only operations](evidence/release-2.5.0-operations.json), [scenario preflight](evidence/release-2.5.0-make-readiness.json), [secret scan](evidence/release-2.5.0-secret-scan.json), [bounded provider log review](evidence/release-2.5.0-worker-review.json)

The older CRM receipt correctly returned `crm_contact_not_owned` after its seven-day visibility expired; the fresh marked test contact proved the current adapter. A standalone research harness had an `ok()`/`ok` assertion error after receiving a successful API result; a separate authenticated readback verified that stored result. Neither issue is concealed as a clean initial run. Provider log review covered 11 recent events (10 ok, one canceled), zero error-level events; it is not continuous or exhaustive monitoring.

No keys, private Drive URL, plaintext database export, raw headers/IPs or real customer records are published. Future knowledge refreshes remain reviewed and version-pinned; the agent does not ingest every commit automatically.

## Final verdict

**PARTIALLY COMPLETE — FURTHER WORK REQUIRED**

The authorized application, HubSpot test CRM, current knowledge agent, actual research, public release, private encrypted offsite copy and incident-email receipt are verified. The full enterprise mission still requires safe legacy scenario destinations/connections, hosted recovery verification and independent key/retention/operational governance. See [the exact remaining prerequisites](PRODUCTION-READINESS.md).
