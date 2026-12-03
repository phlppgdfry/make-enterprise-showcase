# Make Enterprise Workbench

[![Validate workflows](https://github.com/phlppgdfry/make-enterprise-showcase/actions/workflows/validate.yml/badge.svg)](https://github.com/phlppgdfry/make-enterprise-showcase/actions/workflows/validate.yml) [![Production health](https://github.com/phlppgdfry/make-enterprise-showcase/actions/workflows/production-health.yml/badge.svg)](https://github.com/phlppgdfry/make-enterprise-showcase/actions/workflows/production-health.yml)

A traceable automation showcase by Philippe Godfroy: ask an actual Make knowledge agent, research approved company websites and inspect persistent execution records. The operational application and the synthetic reference laboratory are clearly separated.

[**Open the operational application**](https://make-enterprise-workbench-phlppgdfry.kippieg.chatgpt.site) · [Health](https://make-enterprise-workbench-phlppgdfry.kippieg.chatgpt.site/api/health) · [Current status and remaining work](docs/PRODUCTION-READINESS.md) · [Reference lab](https://phlppgdfry.github.io/make-enterprise-showcase/)

## Version 2.6

Version 2.6 adds a real Make-to-D1 audit adapter, a private isolated hosted recovery service, bounded bulk imports and an owner-approved 100-credit total with prior spending preserved. Three legacy Slack modules now use internal audit registration. A one-operation isolated Make probe verified delivery without executing queued business workflows or sending messages.

Named archive questions now receive bounded full source text from the same immutable commits used by the independent citation validator, alongside native Make retrieval. This fixes the Dutch tenant-boundary question without changing the seven uploaded documents, stored agent permissions or citation checks. The eight acceptance cases are covered by seven baseline passes plus the successful targeted retest; this is not represented as eight fresh calls on the final runtime.

The responsive interface includes architecture exploration, workflow icons, favicon/touch/share assets, source links, private execution receipts, confirmed HubSpot test actions and an operator-only scenario audit view. Locking clears private results and prevents late responses from restoring them. [Release acceptance](docs/PRODUCTION-ACCEPTANCE.md) records exact runtime identity, earlier failures and remaining prerequisites.

## Actual capabilities

| Capability | Operational behavior | Boundary |
| --- | --- | --- |
| Repository knowledge | Browser → authenticated backend → existing Make Repo Kennisagent → validated citations | Seven archive documents at `885c72b6a247ef9f9aabe7bc540339888397f403`, plus a separate current-release source at `5a19c13ef21ee5891bbb26ffb87a2bdcfabc8f1f`; both use immutable citations |
| Company research | Actual HTTPS homepage metadata, robots checks, source excerpts and observation time | Approved domains only; no invented contacts, emails, fit scores or independently verified firmographics |
| Execution ledger | D1 persistence, request IDs, audit events, idempotency and uncertain-state handling | Single operator; seven-day retrieval period; physical retention purge is operator-triggered |
| Credit control | Server-side allocation, provider usage receipts and atomic reconciliation | Explicitly approved 100-credit total; preserved spend, no purchases or automatic model retries |
| Integration inspection | Read-only inspection of the real agent and existing scenarios | Detailed inventory and execution history require operator access |
| CRM | HubSpot create/find/read/update adapter with confirmed writes and destination readback | Operator-only, application-marked test contacts; no customer writes, messages, enrollment or deletions |

Release **2.6.0** has **142 passing Node tests and 14 desktop/mobile browser checks**. Final-runtime public browser acceptance, existing marked HubSpot contact readback, public health/security checks and runtime GitHub Actions passed. All eight agent acceptance cases are verified with explicitly recorded baseline/retest provenance. The ledger records **87.72/100 credits**, leaving **12.28**, including failed attempts. No credits were purchased. Hosted application-level recovery passed. The nine old empty queue items were cleaned up by exact ID with scenario state preserved. The latest owner-private Drive backup was independently downloaded, checksum-matched and restored locally. Full customer operations and all five legacy workflows remain unverified. [Exact remaining work](docs/PRODUCTION-READINESS.md).

## Architecture

```mermaid
flowchart LR
  Browser[Vanilla HTML / CSS / JavaScript] --> API[Same-origin Cloudflare Worker]
  API --> Auth[Operator authentication / validation / rate limits]
  Auth --> Ledger[(D1 executions / audit / credit ledger)]
  Auth --> Make[Existing Make knowledge agent]
  Auth --> Research[Approved public company websites]
  Make --> Sources[Pinned quotation validation]
  Sources --> Ledger
```

The Worker serves both frontend and API through Sites. Secrets remain server-side. Public visitors can inspect health and capability status; model calls, research, history and maintenance require a separate operator key. The browser holds that key only in tab memory. Model output is rendered as text. A verified quotation proves provenance, not the truth of every claim in an answer.

The original GitHub Pages lab remains available with synthetic support, tenant-scoped knowledge retrieval and deterministic lead scoring. It does not use a model, live research or connected business accounts. Its Node gateway (`scripts/server.js`) is a separate local reference, not the operational backend.

## Local setup

Node.js **22.13+**, preferably Node 24, npm and a full Git clone are required. The build reads seven archive sources and a separate current capability source from their pinned commits.

```bash
git clone https://github.com/phlppgdfry/make-enterprise-showcase.git
cd make-enterprise-showcase
npm ci
npm run test:all
npm run build:production
npm run start:production
```

Open `http://127.0.0.1:4179`. The local preview has an in-memory SQLite database, the development key `local-preview-only`, and **no Make credentials**. Its data disappears on restart. It can fetch real approved public company websites when network access is available.

For the original synthetic lab, run `npm start` and open `http://127.0.0.1:4173`. `SHOWCASE_API_TOKEN` enables that reference gateway's authenticated fixture endpoints. It is distinct from the hosted operator key.

## Production configuration

| Setting | Purpose |
| --- | --- |
| `MAKE_API_KEY` | Existing authorized Make token; secret runtime storage only |
| `MAKE_ZONE` | Make API region; this deployment uses `eu1.make.com` |
| `OPERATOR_API_KEY` | Independent high-entropy operator bearer secret |
| `RESEARCH_DOMAINS` | Optional approved domains; defaults to `make.com,cloudflare.com,github.com` |
| `DB` | D1 binding provisioned from `production/.openai/hosting.json` |
| `HUBSPOT_ACCESS_TOKEN` | Approved contact-only HubSpot key; encrypted runtime secret |
| `HUBSPOT_PORTAL_ID` | Selected account, stored in runtime configuration |
| `CRM_MODE` | Must be `test-only`; customer operations are not enabled |
| `SCENARIO_AUDIT_KEY` | Encrypted append-only credential for five bounded scenario audit identities |

The owner approved secure runtime storage, the contact-only HubSpot key and at most 100 existing Make credits total. No credentials are in source control. The operator key remains in ignored, owner-readable `exports/production-operator-key.txt`. HubSpot credentials are not provided to local preview or CI.

## Verification and deployment

```bash
npm run test:all          # 142 Node tests, local experiments and static blueprint audit
npm run test:browser      # 14 desktop/mobile UI checks with local provider fixtures
npm run format:check     # Production source formatting
npm run build:production # Bundle Worker and public assets
npm run smoke:production # Actual public checks; no metered AI calls
npm audit                # Dependency advisories
```

CI installs locked dependencies, tests, builds, checks formatting and audits dependencies. The public production health workflow runs every six hours and on manual dispatch. Sites publication is performed with authenticated source/archive tooling; a GitHub push alone does not redeploy the Worker. The artifact records its canonical GitHub source commit, which is returned by `/api/health`.

See [deployment, environment setup and rollback](docs/PRODUCTION-DEPLOYMENT.md), [architecture and security boundaries](docs/PRODUCTION-ARCHITECTURE.md), [integration configuration](docs/PRODUCTION-INTEGRATIONS.md), [repository audit](docs/REPOSITORY-AUDIT.md) and [release acceptance](docs/PRODUCTION-ACCEPTANCE.md).

## Existing Make resources

The existing agent is reused, with all seven archive documents and read-only permissions preserved. Three existing Slack modules were migrated to internal audit. One separate manual-only audit probe was created for safe isolated verification and is inactive. The five original workflows were not executed as part of this release; their remaining provider, datastore, destination and queue prerequisites are documented in [legacy readiness](docs/LEGACY-SCENARIO-READINESS.md).

The older blueprint deployment tooling still defaults to a plan and requires explicit selection and configuration for writes. The incomplete legacy datastore provisioner no longer claims successful schema provisioning. SDK sketches and earlier audit scores remain historical material, not supported production services.

## Limits before real customer operations

CRM is restricted to confirmed, application-marked test contacts in the authorized HubSpot account. Customer operations require individual access governance and an approved business schema. Research provides self-published website metadata, not contact discovery. The seven uploaded documents are historical; a separate immutable release addendum supplies current capabilities. Live health/status remain authoritative for runtime identity. The dedicated Make token is organization-bound with agent read/write and scenario read only; agent-write is required by Make for inference and is broader than the agent’s read-only application role. Physical retention remains manual at the owner’s request. Continuous customer operations also need approved backup custody/recovery and operational ownership. An isolated hosted application restore is verified; managed D1 point-in-time recovery and full traffic failover remain unverified; this showcase is not represented as an unrestricted enterprise production system.
