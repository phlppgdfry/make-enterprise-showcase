# Current readiness and remaining work

Updated **3 December 2026**. The protected public showcase works. The original mission covering every legacy workflow and unrestricted customer production remains **partially complete**. [Acceptance](PRODUCTION-ACCEPTANCE.md) and [release evidence](evidence/release-2.6.0.json) distinguish actual cloud proofs from local tests.

## Verified

| Capability | Actual boundary |
| --- | --- |
| Public application | Sites/Cloudflare Worker + D1; HTTPS health, responsive UI, icons, source links, loading/errors and protected execution/audit history |
| Code verification | 142 Node tests, 14 desktop/mobile browser checks; runtime GitHub validate/browser/Pages green; dependency audit reports zero vulnerabilities |
| Knowledge agent | Seven unchanged archive documents and current addendum pinned at `5a19c13ef21ee5891bbb26ffb87a2bdcfabc8f1f`; eight cases covered by seven baseline passes and one successful targeted tenant retest with real RAG and validated citation |
| Credits | Explicit 100-credit total; preserved spend 87.72, remaining 12.28; includes failed calls and isolated Make audit probe; no purchases or automatic model retries |
| HubSpot | Direct backend create/find/read/update of application-marked test contacts, explicit confirmation and destination readback. Fresh existing-contact readback passed December 3; no new contact needed |
| Research | Actual approved homepage metadata, timestamp and attribution; no contact discovery or independently verified firmographics |
| Queue cleanup | Nine reviewed old empty requests deleted by exact ID after owner approval and fresh checks; four queues zero; all five scenario blueprints/activation states unchanged; [receipt](evidence/release-2.6.0-queue-cleanup.json) |
| Make audit | Three legacy Slack modules migrated; dedicated append-only keychain. One real isolated Make execution persisted/read back its D1 receipt; original business queues not executed |
| Recovery | Real owner-private isolated hosted D1 restore with full checksum/count/credit verification; separate 1,000-row actual D1 import check; no production DB binding or integration credentials |
| Backup/notifications | December 3 encrypted artifact authenticated and restored locally; encrypted copy observed owner-private in approved Drive account, independently downloaded, checksum matched and locally restored. Incident-test email receipt verified |

Runtime: `d06367afd0d14efaae55428d964dac12c081e626`, Sites version **24**, environment **4**. Documentation-only delivery commits are associated with that tested runtime; a GitHub push alone does not redeploy the Worker.

## Still required

| Priority | Work | Exact prerequisite |
| --- | --- | --- |
| P0 | Five original workflows | Approved identity/datastore policy for active 8199349; native provider authorizations and actual support/knowledge sources for 8199345/8199357; native Make HubSpot connection and guarded test contract for 8199351; actual batch destination and replay/error semantics for 8199353. Then verified success/failure/duplicate tests per workflow. [Per-scenario detail](LEGACY-SCENARIO-READINESS.md) |
| P1 | Independent key custody | Owner chose to store the key in their own password manager or second device. Actual copying and recovery verification still require owner completion; key has not been uploaded or printed |
| P1 | Operational policy | Owner-approved retention, recovery owner/objectives and incident handling before continuous customer operations. Full hosting-provider PITR/traffic failover not verified |

The audit credential cannot substitute for AI or CRM credentials. Do not copy the backend operator key into Make, expose runtime secrets, bind unrelated accounts, process customer records or overwrite the shared datastore key to force a passing release.

## Deliberate limits and optional improvements

Automatic cleanup remains **off**, explicitly deferred. Seven-day visibility does not physically delete rows or HubSpot contacts. No scheduled backup or purge was activated. Exports are bounded at 1,000 rows/table and five MB; a growth/retention decision is required before those limits.

Individual accounts/roles are necessary when multiple operators/customer records are introduced. Broader research requires an authorized provider, privacy/terms review and source validation. Dutch UI/custom domain are optional. Future knowledge refreshes remain reviewed and version-pinned; no automatic ingestion of every commit. The agent addendum remains at the reviewed December 2 snapshot and is not a real-time queue or backup inventory. For the later cleanup/cloud-copy results use this acceptance report and its dated receipts; no new model calls or knowledge refresh were needed for this operational cleanup.

**PARTIALLY COMPLETE — FURTHER WORK REQUIRED.** Agent retrieval, internal audit delivery and isolated hosted recovery gaps are closed. Queue cleanup and downloaded-cloud-copy recovery are also verified. Legacy business execution and owner-dependent custody/operational decisions are not marked complete.
