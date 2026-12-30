# SQLite data plan (proposal, not implemented)

## Today
App data is stored on the device through `src/lib/storage.ts`, mostly as whole lists per feature.

## Phase 1: SQLite, local only
- Add a repository interface matching the current `storage` calls.
- Store one row per record: `id`, `type`, `payload` (JSON), `created_at`, `updated_at`, `deleted_at`.
- Migrate once, inside a transaction. Verify record counts and keep the old data for at least one release.
- Use soft deletes so deleted items can be recovered or purged safely.

## Not planned
The owner decided on 2026-12-30: no cloud sync and no subscription, so no CRDT, change tracking or sync phase.
Backup files are now password-encrypted (`src/lib/backup-crypto.ts`). Encrypting in-app data is a possible later step.

## Rules
- Core features keep working offline and without a subscription.
- No migration ships without a tested backup and restore.
