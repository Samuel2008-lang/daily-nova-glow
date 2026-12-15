# Daily Nova Development Status

Last updated: 2026-12-15
Repository: Samuel2008-lang/daily-nova-glow
Active working branch: setup/development-workspaces

## Current milestone
Stage 5 Part B — Nova Developer Diagnostics (NDD)

Current status: **NDD runner integration is implemented as an initial web-preview slice; full Stage A verification is still pending.** The NDD page now uses the shared controller, persists session results, runs isolated reminder-sandbox tests, exercises the production reminder bucket/deep-link/count helper logic, records Android-only items as NEEDS_DEVICE_TEST, and supports exclusive testing mode during active sessions.

## Latest implementation added
- `src/lib/ndd/test-controller.ts`
  - Session-scoped execution controller for manual and continuous modes.
  - Per-test timeout is isolated from session cancellation, so one timeout does not poison later tests.
  - External stop aborts the active test; completed results are preserved and unstarted tests are marked SKIPPED.
  - Pause/resume uses cooperative checkpoints and a wait gate.
  - Supports deadline/grace waiting and evidence collection.
  - Controller subscriptions can be updated when the NDD page is re-mounted after in-app navigation.
- `src/lib/ndd/test-controller.test.ts`
  - Automated tests for one-at-a-time manual execution, continuous progression, pause/resume checkpoint behaviour, stopping an active test, stopping between manual steps, timeout isolation, and failure isolation.
- `src/lib/ndd/session-store.ts`
  - Dedicated NDD-only persistent session key.
  - Session-change event for the app shell.
  - Exclusive-mode state helper.
  - Bounded result/evidence/event persistence and interrupted-session marking.
- `src/lib/ndd/session-store.test.ts`
  - Automated tests for session persistence, interrupted-session handling, separation from production task storage, and reminder-sandbox CRUD isolation.
- `src/lib/ndd/reminder-sandbox.ts`
  - Separate NDD-only reminder fixture namespace. No production task-store import or access.
- `src/pages/DeveloperDiagnostics.tsx`
  - Replaced the old passive browser/API diagnostics screen with a visible test-runner interface.
  - Step-by-step and continuous modes, pause/resume/stop, progress, per-test outcomes/evidence, session recovery handling, and manual JSON report export.
  - Current catalog includes sandbox create/read, configuration edit/persistence, state transitions, cleanup, reminder dashboard bucket classification, reminder deep-link destinations, zero-count badge behaviour, and two Android NEEDS_DEVICE_TEST entries.
  - Test reports contain test IDs, outcomes, bounded evidence and timestamps; they do not include personal productivity content.
- `src/lib/reminder-status.ts` and `src/pages/Tasks.tsx`
  - Centralized the positive-count badge rule and reminder deep-link destination mapping.
  - The Tasks screen now uses those same helpers that NDD tests exercise.
- `src/App.tsx`
  - Added NDD Exclusive Testing Mode.
  - While a session is preparing/running/waiting/stopping, normal app navigation and auxiliary UI are hidden and route changes return to NDD.
  - Pausing releases the app lock; the in-memory runner can remain paused while the user navigates elsewhere in Daily Nova, then be reattached when NDD is reopened.
  - Stopping or completing the session releases the lock.
  - If the app is reloaded and the in-memory controller no longer exists, an unfinished persisted session is marked interrupted rather than falsely resumed.

## Current NDD test catalog
### Web preview tests
1. WEB-SBX-001 — Create and read an isolated reminder fixture.
2. WEB-SBX-002 — Edit alert level, snooze, early reminder, vibration and repeat settings in the sandbox.
3. WEB-SBX-003 — Verify paused, completed and reopened fixture states.
4. WEB-SBX-004 — Clean up the NDD fixture namespace.
5. WEB-TASKS-001 — Exercise production reminder bucket classification and deep-link destination helpers using synthetic data.
6. WEB-TASKS-002 — Exercise the same positive-count helper used by Tasks to ensure zero badges stay hidden.

### Device-only items
- ANDROID-001 — Native Android notification delivery: NEEDS_DEVICE_TEST.
- ANDROID-002 — Strong alarm, native vibration and background delivery: NEEDS_DEVICE_TEST.

Important boundary: the six web tests currently cover isolated sandbox operations and shared reminder logic. They do **not** yet automate the complete visible Tasks screen (create/edit/delete interactions, actual rendered tabs/filters, real reminder scheduling UI, or browser notification presentation). Those end-to-end Stage A cases remain outstanding.

## Verified existing product behaviour from source audit
- Tasks screen groups reminders into Today, Upcoming, Attention, and Done.
- Attention contains All, Missed, Paused, and Unscheduled filters.
- The Tasks UI hides zero-count badges and displays positive counts through the shared helper.
- Reminder create/edit flows use local production task storage and the reminder scheduler.
- Reminder configuration includes Light, Medium, Strong, sound, vibration, snooze, early reminder, repeat interval and duration.
- The Capacitor Local Notifications scheduling path is native-only; browser permission state is not proof of notification delivery.
- NDD must never use production task storage as a fixture source.

## Native Android findings and Stage B boundary
- The checked-in manifest explicitly contains INTERNET only.
- `scripts/patch-native.mjs` injects app permissions including POST_NOTIFICATIONS, VIBRATE, WAKE_LOCK, RECEIVE_BOOT_COMPLETED, SCHEDULE_EXACT_ALARM, USE_EXACT_ALARM and USE_FULL_SCREEN_INTENT.
- The patch script does not yet declare an NDD foreground service or notification-listener component.
- `MainActivity.java` remains a bare Capacitor BridgeActivity subclass.
- No Android NDD foreground-service notification controls or native notification observation integration have been implemented.
- Stage B remains blocked until Stage A web tests pass and explicit approval is given before any APK build.

## Verification status
- A previous Cloudflare Pages Preview run for commit `86f3dd1c6ef7abf0b53f65597065e8c79c88f8ce` completed successfully, including the web build and deployment. That run predates the subsequent reminder-helper, NDD test-suite and controller refinements; it is not evidence that the latest branch head is deployed.
- Several intermediate CI/preview runs were cancelled because newer commits arrived while they were running.
- The latest implementation commit at the time of this status update is `7a05b2c8156f956428e1a32ec8b05ea51402ccfe`. No successful CI or preview result has yet been verified for that exact commit.
- No claim is made that the latest branch passes tests, lint or build until the latest workflows complete successfully.
- No physical-device validation has been performed.

## Remaining work before Stage A can pass
1. Verify the latest commit with CI: install, Bun tests, browser smoke tests, FSIE build, ESLint and web build.
2. Fix all test/lint/build failures and rerun.
3. Verify the latest Cloudflare preview deployment and open the NDD route on the user's device/browser.
4. Add browser end-to-end tests for the actual rendered Tasks UI using strictly isolated NDD fixtures; do not read or mutate production tasks.
5. Add NDD self-tests for report export, exclusive-mode route locking, route reattachment, pause/resume/stop and interruption handling.
6. Run the complete Stage A suite and review the evidence/report.
7. Only after Stage A succeeds, request explicit approval before building an APK.
8. Implement Android foreground-service/session notification controls and native instrumentation, then perform Stage B on the Samsung Galaxy S20 Ultra 5G.

## Project boundaries
- Never build an APK without explicit approval at the time.
- Never merge into `main`.
- Never publish or release without explicit permission.
- Keep development on `setup/development-workspaces`.
- No cloud sync.
- NDD must not read personal notes, tasks, habits, diary entries, journal entries, location labels or attachments.
- NDD fixtures stay in the dedicated `dailynova_ndd_*` namespace.
- No personal content in diagnostics or reports.
- No automatic diagnostics upload; reports are exported manually by the user.
- Do not add broad Accessibility Service permissions or automatic notification tapping.

## Reference documents
- `docs/NDD_IMPLEMENTATION_PLAN.md` — approved architecture, self-test catalog, Stage A/B catalog and privacy rules.
