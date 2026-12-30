# SQLite / CRDT data plan (proposal, not implemented)

## Today
App data is stored on the device through `src/lib/storage.ts`, mostly as whole lists per feature.

## Phase 1: SQLite, local only
- Add a repository interface matching the current `storage` calls.
- Store one row per record: `id`, `type`, `payload` (JSON), `created_at`, `updated_at`, `deleted_at`.
- Migrate once, inside a transaction. Verify record counts and keep the old data for at least one release.
- Use soft deletes so a later sync cannot bring deleted items back.

## Phase 2: change tracking
- Add `device_id` and a logical clock to each change, plus an outbox table.
- Merge per field, last writer wins, for tasks, habits and settings.
- Habit completion dates merge as a set with removal markers.
- Use a text CRDT (for example Yjs) for Notes, Diary and Journal bodies only if concurrent editing is needed.

## Phase 3: sync and encryption (needs owner decisions)
- Choose the backend, sign-in method and key recovery.
- Encrypt on the device before upload; the server stores ciphertext only.
- Update the privacy policy, which today can describe data as local only.

## Rules
- Core features keep working offline and without a subscription.
- No migration ships without a tested backup and restore.
