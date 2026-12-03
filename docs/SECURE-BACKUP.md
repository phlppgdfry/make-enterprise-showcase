# Encrypted private backup and authenticated recovery

The repository provides a dependency-free Node.js CLI for **AES-256-GCM** encryption of the existing private database export. It authenticates the encrypted contents and format, rejects tampering/wrong keys and restores into isolated in-memory SQLite before reporting success. It never writes decrypted data to disk or uploads a backup to another service.

This improves the previous checksum-only file: the encrypted artifact is authenticated by the holder's secret key. It is not a digital signature or proof of authorship against another holder of that key. Offsite custody, independent key escrow, scheduled backups, retention decisions and managed hosted recovery remain separate requirements.

## Commands

Use an owned local directory on macOS/Linux. Key, source and encrypted files must be regular owner-only files, not symlinks or hard links. Parent directories may not be shared-writable or symlinked. New files use mode `0600`; existing files are never overwritten. Do not use a network filesystem for this guarantee.

```bash
mkdir -m 700 /private/path/backup-keys
mkdir -m 700 /private/path/backup-artifacts
npm run backup:secure -- keygen --key-file /private/path/backup-keys/showcase.backup.key
npm run backup:secure -- capture \
  --key-file /private/path/backup-keys/showcase.backup.key \
  --operator-key-file /private/path/operator-key.txt \
  --output /private/path/backup-artifacts/showcase.sealed-backup.json
npm run backup:secure -- verify \
  --key-file /private/path/backup-keys/showcase.backup.key \
  --input /private/path/backup-artifacts/showcase.sealed-backup.json
```

`capture` contacts only the existing production Site's protected `/api/backup`, with redirect rejection, timeout and streamed byte limits. The operator credential is read from its private file, never a CLI argument value or output. It validates the export, encrypts with a fresh random 96-bit nonce and 128-bit authentication tag, verifies an isolated restore, writes the encrypted artifact and then re-reads/authenticates/restores that actual file. Console output contains only verification metadata, row counts, source/checksum and budget totals.

For an existing trusted private JSON export, replace `capture` with `seal --input /private/path/export.json`, omit `--operator-key-file`, and keep the key/output flags. The plaintext source already existed; the CLI does not delete it. It never exports or overwrites production data during verification.

## Key custody

Keep the generated 32-byte key separate from the encrypted backup. Do not commit, print, email or upload it to an unapproved destination. Losing the only key makes recovery impossible; storing it beside every backup defeats independent custody. A separate folder on the same Mac is local separation, not offsite disaster recovery or key escrow.

The authorized local release verification uses a key in the owner's private configuration directory and an encrypted artifact in ignored `exports/secure-backups`. Neither is committed. No new cloud account, paid storage, external message, cleanup job or deletion schedule is created.

The export retains the existing limits of 1,000 rows/table and a five-MB table payload. Encryption adds bounded overhead; it does not remove those limits. Application-level recovery verifies schema, every restored row count and the lifetime credit ledger. The separately deployed recovery Worker has now verified an isolated hosted restore preserving the ledger; this encryption CLI itself never performs hosted restore. See [hosted recovery](HOSTED-RECOVERY.md).

References: [Node.js authenticated encryption](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [deployment/recovery operations](PRODUCTION-DEPLOYMENT.md).

## Approved offsite delivery — 1 December 2026

The owner approved an encrypted copy to the existing personal Drive account's private **Make Enterprise Backups** folder. The final encrypted artifact was copied through the authenticated desktop sync client, local bytes/checksum matched, and the cloud preview showed **private to owner only**. The key remained on the Mac. No sharing, storage purchase or automatic backup/deletion schedule was created. This manual delivery is separate from the CLI, which never uploads. This older receipt did not establish remote downloaded-byte verification. The December 3 downloaded-copy verification is recorded below; independent key escrow remains unverified. [Current evidence](evidence/release-2.5.0-drive-backup.json).


## December 3 snapshot and owner key handoff

The latest stored AES-GCM artifact authenticated and restored locally with 67 executions, 247 audit events and the preserved 8772/10000 credit ledger. Its encrypted bytes were copied to the approved Drive folder. The cloud copy was observed as owner-private, independently downloaded through the web UI, checksum-matched to the original encrypted artifact and authenticated/restored locally. [Cloud-copy restore](evidence/release-2.6.0-cloud-backup-restore.json). [Backup verification](evidence/release-2.6.0-backup.json), [copy evidence](evidence/release-2.6.0-drive-copy.json).

The owner chose to arrange a separate password-manager or second-device copy. Use the existing raw 32-byte `backup.key` file under the owner's private `~/.config/make-enterprise-showcase/` directory; do not generate a replacement, display it, place it in Git/chat, or store it alongside Drive ciphertext. Use the password manager's secure file attachment/import facility, or an offline second device with approved access. Confirm that the file can be recovered independently and used with `backup:secure verify` on a stored artifact before marking custody complete. Neither that copy nor an independent-device drill has been verified by this release. Agree recovery ownership and retention separately; no automated deletion is activated.
