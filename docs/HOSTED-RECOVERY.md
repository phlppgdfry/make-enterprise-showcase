# Isolated hosted recovery

The owner approved a separate owner-private Sites project and D1 database for application-level restore testing. This is not a production failover service or proof of managed D1 point-in-time recovery.

## Verified environment

- Project: `appgprj_6b0ef2325e34819199c1541d382e984a`.
- Private URL: `https://make-enterprise-recovery-phlppgdfry.kippieg.chatgpt.site`.
- Binding: `RECOVERY_DB`, never the production `DB` binding.
- No Make, HubSpot or production operator credentials.
- Source: `recovery/`; build with `npm run build:recovery`.
- Immutable Drizzle migrations are under `recovery/drizzle/`.

The hosted drill restored the authenticated December 1 snapshot: 54 executions, 190 audit events, three research records, two integration-cache rows and the exact 6202/7500 credit ledger. Full data checksum matched. Anonymous/missing-credential requests were rejected, tampering failed, matching replay caused no duplicate writes and a different snapshot was refused. See [actual restore evidence](evidence/release-2.6.0-hosted-recovery.json).

A subsequent real D1 bulk-import check inserted 1,000 explicitly synthetic rows in a separate probe table using two prepared statements. Original restored data and credits remained unchanged. This exercised the same bounded JSON import helper used for restore; it was not another production snapshot restore. See [bulk-import evidence](evidence/release-2.6.0-hosted-bulk-import.json).

## Procedure for the next drill

1. Obtain owner approval for a fresh empty, owner-private isolated target. Reuse an existing empty target if available; do not create duplicate infrastructure by default.
2. Verify its exact project ID, audience and separate database binding. The production database and integration secrets must be absent.
3. Configure `RECOVERY_ONLY=1` and an encrypted `RESTORE_API_KEY`. The private Sites bypass credential must also be supplied through `OAI-Sites-Authorization`; application authentication separately requires `Authorization`.
4. Build and publish the reviewed recovery source with the existing Sites source/archive workflow. Preserve schema-only migration history. Verify both authentication gates before importing.
5. Authenticate/decrypt the stored AES-GCM artifact locally in memory using `openBackup` from `scripts/secure-production-backup.mjs`. Never upload the encryption key or write a plaintext transfer file. Submit the validated object to `POST /api/restore` with both credentials through an in-memory client.
6. Compare the returned and independently read `GET /api/recovery` checksum, all table counts and lifetime credit ledger with the authenticated snapshot. Record timestamps and exact runtime/snapshot identities in a sanitized receipt.
7. Test a matching replay, a different snapshot, tampering and missing credentials. Inspect the provider logs if anything fails; do not reset the target to hide failure.

The existing target is already restored and deliberately cannot accept a newer snapshot. Never clear it or restore over production to force a new test. Imports are atomic and refuse any nonempty target; unknown columns, oversized rows, body limits and mismatched checksums fail closed. There is no arbitrary SQL endpoint.

## Recovery ownership and limits

Export is bounded at 1,000 rows per table and five MB. Bulk import uses bound JSON chunks, bounded row sizes and at most 30 prepared statements. Backups exclude credentials and ephemeral rate-limit buckets. Restoring database state alone does not recreate provider accounts, runtime secrets, domains or traffic routing.

The owner chose to arrange independent key storage in their own password manager or second device. Completion and a recovery owner still require owner confirmation. The only verified key location remains the Mac; no second custody or loss-of-device recovery is claimed. Keep the key separate from encrypted Drive backups. Automatic deletion and scheduled backups remain off. Agree retention, recovery objectives and incident ownership before customer operations.
