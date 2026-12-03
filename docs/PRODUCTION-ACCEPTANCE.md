# Production acceptance — release 2.6.0

Verified through **3 December 2026**, including the final exact-ID queue cleanup and independently downloaded cloud-backup restore. Verdict: **PARTIALLY COMPLETE — FURTHER WORK REQUIRED** for the original full enterprise mission. The controlled public showcase is operational; five original business workflows are not production-verified.

Public application/backend: https://make-enterprise-workbench-phlppgdfry.kippieg.chatgpt.site

Health: https://make-enterprise-workbench-phlppgdfry.kippieg.chatgpt.site/api/health

Documentation/reference lab: https://phlppgdfry.github.io/make-enterprise-showcase/

## Release identity

- Tested deployed canonical commit: **`d06367afd0d14efaae55428d964dac12c081e626`**, branch `main`, pushed to GitHub.
- Sites artifact commit: `559fab3408bbd3bffbc63148039a4b0e37e14679`.
- Saved version **24**, environment revision **4**; deployment `appgdep_6b11249fb2a48191b2ba8ccafb07051a` returned **succeeded**.
- Current capability source: `5a19c13ef21ee5891bbb26ffb87a2bdcfabc8f1f`; seven archive sources unchanged at `885c72b6a247ef9f9aabe7bc540339888397f403`.
- Subsequent documentation-only delivery is identified by the Git commit containing this report. It does not claim another Worker deployment; deployed runtime remains the exact SHA above. [Machine-readable release](evidence/release-2.6.0.json).

## Gates

| Requirement | Result | Evidence and scope |
| --- | --- | --- |
| Repository audit | PASS | Source, actual Make blueprints, queued item details, deployment bindings and current gaps inspected; [legacy inventory](evidence/release-2.6.0-legacy-readiness.json) |
| Frontend/backend/recovery builds | PASS | Production Worker/public assets and separately isolated recovery Worker built; no framework migration |
| Unit/integration/regression | PASS | 142 Node tests, zero failures: validation, authorization, idempotency, provider boundaries, budget, SSRF, persistence, audit permissions and recovery rollback. Local fixtures are not cloud provider proofs |
| Browser checks | PASS | 14 local desktop/mobile checks; [actual public browser](evidence/release-2.6.0-browser.json) rendered a real stored Make response/citation and audit data, verified lock clearing/mobile width and no page/network failures; no new inference |
| Public deployment/security checks | PASS | HTTPS health + D1, homepage/CSP/assets, private routes denied anonymously, unauthorized inference denied. Release credential review has no known exposure; this is not a security certification |
| Make agent | PASS with provenance | Eight cases: seven baseline passes on `f32a1eb...` plus successful targeted archive-retrieval retest on final runtime; not eight new final-runtime calls. Same stored prompt/archive/permissions; only named archive requests receive bounded trusted source copies and search guidance. [Results and failures](evidence/release-2.6.0-agent.json) |
| Make audit delivery | PASS | Isolated actual execution `6844326b7f4241e3988261b6371cdc3a`, one operation/100 centicredits, verified D1 receipt. Probe inactive afterward; no original queued workflow run. [Receipt](evidence/release-2.6.0-make-audit.json) |
| HubSpot direct adapter | PASS, test-only | Prior create/find/update/readback preserved; December 3 [fresh marked-contact readback](evidence/release-2.6.0-crm-readback.json) used actual provider with no write. Customer operations remain disabled |
| Research | PASS, limited | Actual allowlisted homepage metadata with attribution/observation time; prior live receipts retained. No contact enrichment or independent company validation claim |
| Hosted application recovery | PASS | [Actual isolated D1 snapshot restore](evidence/release-2.6.0-hosted-recovery.json): checksum, 54 executions, 190 audit rows, three leads, two cache rows, original 6202/7500 ledger; negative/replay tests. [Actual 1,000-row bulk import](evidence/release-2.6.0-hosted-bulk-import.json) used two statements and preserved original snapshot |
| Latest backup | PASS including downloaded cloud copy | December 3 AES-GCM artifact authenticated and restored locally, including 67 executions/247 audit rows and 8772/10000 ledger. Encrypted copy observed owner-private, independently downloaded from Drive, matched original bytes and restored locally. [Cloud-copy restore](evidence/release-2.6.0-cloud-backup-restore.json). [Backup](evidence/release-2.6.0-backup.json), [copy](evidence/release-2.6.0-drive-copy.json) |
| Runtime CI/CD | PASS | [Validate/build/security](https://github.com/phlppgdfry/make-enterprise-showcase/actions/runs/47063917821), [browser](https://github.com/phlppgdfry/make-enterprise-showcase/actions/runs/47063917802), [Pages](https://github.com/phlppgdfry/make-enterprise-showcase/actions/runs/47063915034). [Normal live health](https://github.com/phlppgdfry/make-enterprise-showcase/actions/runs/47067281581) also passed. Sites publication separate from GitHub CI |
| Five original scenario executions | BLOCKED | Native provider bindings, real destinations/sources, safe datastore input/key contract and complete error/replay proofs absent. Three audit-module migrations do not close those gaps |
| Nine old queued requests | PASS, cleaned up | Owner-approved exact-nine deletion after fresh ID/date/scope/empty-data checks; queues zero; all scenario blueprints and activation states unchanged. No runs or CRM writes. [Cleanup receipt](evidence/release-2.6.0-queue-cleanup.json) |
| Independent key/operational ownership | BLOCKED | Owner will arrange second key storage; actual custody and recovery-owner/retention decisions unconfirmed. Managed PITR/full traffic failover not established |
| Automatic cleanup | NOT APPLICABLE to activation | Explicitly deferred by owner; remains off. Visibility expiry is not erasure |

## Agent regression and credit accounting

The full baseline produced seven passes and one tenant-question abstention despite real RAG execution. A first generic multilingual search hint still failed. The final request adapter supplies bounded full copies of explicitly named catalog files, read from the same pinned commits as the validator, and still requires native retrieval. The unchanged tenant test then passed with the exact gateway/agent prohibition citation and actual `essential_context_retriever` success. It cost 172 centicredits. No assertion was weakened or answer fabricated.

The seven unaffected cases send the same effective agent request as the baseline. Their original execution/iteration IDs are retained alongside failed attempts and targeted runtime identity. This is targeted regression evidence, not a fresh uniform eight-call run.

The owner approved 100 existing credits total, raised from 75 without resetting spend. Latest reconciled allocation is **87.72/100**, remaining **12.28**. This includes failed calls and the one-credit isolated Make probe. Normal dispatch reserves seven, fixed verification five; unknown usage stays allocated. No purchase/upgrade, automatic retries or ledger reset. The application ledger is not the whole Make account balance or a provider billing cap.

## Security and remaining work

Runtime Make, contact-only HubSpot, operator and dedicated append-only audit credentials remain separated. Model content is rendered as text; current-source and exact quote validation remain independent of inference. Recovery is double-authenticated, host/environment-bound, empty-target-only and has no production database or integration keys. The recovery encryption key was never uploaded. Provider scopes and a passing dependency audit do not prove an enterprise SLA or semantic truth of every model sentence.

See [current readiness](PRODUCTION-READINESS.md), [per-scenario prerequisites](LEGACY-SCENARIO-READINESS.md), [hosted recovery procedure](HOSTED-RECOVERY.md), and [December 1 historical acceptance](PRODUCTION-ACCEPTANCE-2026-12-01.md). Historical counts, limits and blockers in archived reports are observations at those dates, not current facts.
