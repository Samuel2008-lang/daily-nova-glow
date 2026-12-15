# Daily Nova Development Status

Last updated: 2026-12-15
Repository: Samuel2008-lang/daily-nova-glow
Active working branch: setup/development-workspaces

## Current milestone
Stage 5 Part B — Nova Developer Diagnostics (NDD)

Current status: **NDD web-preview runner and isolated Tasks UI test path are implemented. Latest preview deployment succeeded. Full CI for the latest code commit is still running, so Stage A is not yet declared complete.**

## Latest implementation
Latest code commit: `71686b9bdf56f8ad187055236fa77ab3ea414b0b`

- `src/lib/ndd/test-controller.ts`
  - Session-scoped execution controller for manual and continuous modes.
  - Manual mode advances one test per user action; continuous mode advances automatically.
  - Pause/resume uses cooperative checkpoints.
  - Stop aborts the active test, preserves completed results and marks unstarted tests skipped.
  - Per-test timeout is isolated from session cancellation.
  - Supports bounded deadline/grace waiting, evidence, and callback reattachment after SPA navigation.
- `src/lib/ndd/session-store.ts`
  - Dedicated NDD-only session storage key and session-change event.
  - Bounded event/result persistence, exclusive-mode state, and interrupted-session marking.
- `src/lib/ndd/reminder-sandbox.ts`
  - Separate NDD reminder fixture namespace.
- `src/lib/ndd/tasks-adapter.ts`
  - Separate `dailynova_ndd_tasks` key for real Tasks screen browser tests.
  - Does not import or call production storage.
- `src/pages/Tasks.tsx`
  - Supports an explicit NDD sandbox mode using only the NDD task adapter.
  - Skips real notification scheduling/cancellation, widget/geofence synchronization, image-cache reads and production task storage in sandbox mode.
  - Disables learning corrections from synthetic sandbox reminder text.
- `src/App.tsx`
  - Development-only `/__developer/tasks-sandbox` route.
  - Developer routes skip normal reminder rescheduling, geofence and widget startup.
  - Developer routes hide normal app chrome.
  - NDD Exclusive Testing Mode redirects normal navigation to the diagnostics page while active.
- `src/pages/DeveloperDiagnostics.tsx`
  - Visible test runner with manual and continuous modes, pause/resume/stop, progress, evidence, outcomes and manual JSON report export.
  - Catalog includes six web logic/sandbox tests and two Android items explicitly marked `NEEDS_DEVICE_TEST`.
- `src/lib/ndd/report.ts`
  - Strict allow-list report builder with bounded results, evidence, events and metadata.
- Automated tests cover controller lifecycle, callback reattachment, session recovery, sandbox isolation, report privacy/bounds and NDD task-adapter isolation.
- Playwright E2E tests now exercise the rendered Tasks screen in isolated storage: Today/Upcoming/Attention/Done, Attention filters, create/edit, pause/resume, complete/reopen and delete.
- Playwright E2E also covers manual NDD progression, report export and exclusive-route-lock/pause-release behaviour.

## Current NDD test catalog
### Web preview logic tests
1. WEB-SBX-001 — Create and read an isolated reminder fixture.
2. WEB-SBX-002 — Edit alert level, snooze, early reminder, vibration and repeat settings in the sandbox.
3. WEB-SBX-003 — Verify paused, completed and reopened fixture states.
4. WEB-SBX-004 — Clean up the NDD reminder fixture namespace.
5. WEB-TASKS-001 — Verify production reminder bucket classification and deep-link mapping using synthetic fixtures.
6. WEB-TASKS-002 — Verify zero-count badge visibility logic.

### Browser E2E coverage
- Actual rendered Tasks tabs and Attention filters.
- Actual rendered Tasks create/edit, pause/resume, complete/reopen and delete.
- Dedicated NDD task storage is used; the production `dailynova_tasks` key is not used by the sandbox.
- Manual NDD test progression and JSON report export.
- Exclusive route guard remains active while a session runs and is released on pause.
- Existing application route, accessibility, mobile layout, notes/diary/journal and voice-disclosure smoke tests remain in the suite.

### Device-only items
- ANDROID-001 — Native Android notification delivery: `NEEDS_DEVICE_TEST`.
- ANDROID-002 — Strong alarm, native vibration and background delivery: `NEEDS_DEVICE_TEST`.

Important: browser preview cannot prove native Android notification delivery, exact alarms, full-screen alarm presentation, native vibration or background/closed-app delivery.

## Verification status
- Latest code commit: `71686b9bdf56f8ad187055236fa77ab3ea414b0b`.
- Latest Cloudflare Pages Preview workflow run: `49646423067` — **success**. Build and deployment steps completed.
- Latest full Daily Nova CI workflow run: `49646423015` — **in progress** at the time of this update, currently on browser smoke tests. Do not claim full Stage A pass until the run completes successfully.
- Earlier full CI for commit `4427ea40774fe8337949dd0b2dc07374e17419be` passed, including browser smoke tests, automated tests, FSIE build, ESLint and web build. That pass predates the latest sandbox and E2E additions, so it does not replace verification of the current code.
- Preview URL: https://setup-development-workspaces.daily-nova-glow.pages.dev
- NDD route: https://setup-development-workspaces.daily-nova-glow.pages.dev/__developer/diagnostics
- NDD Tasks sandbox route: https://setup-development-workspaces.daily-nova-glow.pages.dev/__developer/tasks-sandbox
- The preview URL deployment succeeded, but a separate external browser inspection was not completed in this workflow.
- No physical-device validation has been performed.

## Remaining work
1. Verify the latest CI run for commit `71686b9`, including the new Tasks and NDD Playwright E2E tests. Fix any failures and rerun.
2. Verify the final status-file commit with CI and preview workflows.
3. Manually open the NDD route in a browser and review the report and test results; browser E2E does not replace a human preview review.
4. Stage A must pass before proceeding to Android work.
5. Stage B Android foreground-service/session notification controls and native instrumentation are not implemented. They require a separate approved implementation step and physical-device testing.
6. Obtain explicit approval before any APK build. No APK has been built.

## Project boundaries
- Never build an APK without explicit approval at the time.
- Never merge into `main`.
- Never publish or release without explicit permission.
- Keep development on `setup/development-workspaces`.
- No cloud sync.
- NDD must not read personal notes, tasks, habits, diary entries, journal entries, location labels or attachments.
- NDD fixtures stay in dedicated `dailynova_ndd_*` namespaces.
- No personal content in diagnostics or reports.
- No automatic diagnostics upload; reports are exported manually.
- No broad Accessibility Service permissions or automatic notification tapping.

## Reference documents
- `docs/NDD_IMPLEMENTATION_PLAN.md` — approved architecture, self-test catalog, Stage A/B catalog and privacy rules.
