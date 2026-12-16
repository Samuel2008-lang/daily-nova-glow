# Daily Nova Development Status

Last updated: 2026-12-16
Repository: Samuel2008-lang/daily-nova-glow
Active working branch: setup/development-workspaces

## Current milestone
Stage 5 Part B — Nova Developer Diagnostics (NDD)

Current status: NDD now has visible, route-based Habits and Tasks workflows in its manual/continuous runner. The runner navigates to each isolated feature screen, types into the real UI, clicks controls, verifies saved sandbox state, cleans up fixtures, and returns to diagnostics. The latest changes have not yet passed a complete CI run or a fresh preview deployment, so Stage A remains incomplete.

## Latest implementation
Latest implementation commit: 5f41552ca694dd893e2494349ba0bb11f71bd00b

- src/lib/ndd/test-controller.ts: session-scoped manual/continuous execution, pause/resume, stop, timeouts, evidence and result persistence.
- src/lib/ndd/session-store.ts: dedicated NDD session key, bounded reports/events and interrupted-session recovery.
- src/lib/ndd/reminder-sandbox.ts: isolated reminder fixture namespace.
- src/lib/ndd/habits-adapter.ts: separate NDD-only Habits and Recently Deleted storage; production habit/trash storage is not read or modified.
- src/lib/ndd/tasks-adapter.ts: separate dailynova_ndd_tasks storage; no production task-store access.
- src/lib/ndd/ui-driver.ts: browser-preview driver for visible route changes, character-by-character input, rich-text entry, button clicks and UI assertions.
- src/pages/Habits.tsx: optional NDD sandbox mode; sandbox persistence uses only the NDD adapter and suppresses production notifications, haptics and learned corrections.
- src/pages/Tasks.tsx: isolated NDD sandbox mode; no production reminder scheduling/cancellation, widget/geofence synchronization, production task storage or correction learning.
- src/App.tsx: development-only Tasks and Habits sandbox routes. Exclusive mode permits only diagnostics and approved NDD sandbox routes. Normal app navigation returns when paused/completed.
- src/pages/DeveloperDiagnostics.tsx: two visible feature workflows and two Android items marked NEEDS_DEVICE_TEST.
- src/lib/ndd/report.ts: allow-listed private report with bounded evidence and metadata.

## Current NDD test catalog
### Visible web feature workflows
1. WEB-HABITS-UI-001 — Navigate to isolated Habits, type a habit into the real input, add it, mark it done, verify the saved completion state, clean up NDD-only data, and return to diagnostics.
2. WEB-TASKS-UI-001 — Navigate to isolated Tasks, type a reminder into the real rich-text editor, save it, complete it through the task card, verify the NDD-only record, clean up, and return to diagnostics.

These workflows use only dailynova_ndd_habits, dailynova_ndd_habits_trash and dailynova_ndd_tasks. They do not read or modify production Habits, Tasks, Notes, Diary or Journal records.

### Device-only items
- ANDROID-001 — Native Android notification delivery: NEEDS_DEVICE_TEST.
- ANDROID-002 — Strong alarm, native vibration and background delivery: NEEDS_DEVICE_TEST.

### Additional browser E2E coverage
- Existing Tasks sandbox E2E: Today/Upcoming/Attention/Done, Attention filters, create/edit, pause/resume, complete/reopen and delete.
- NDD runner navigation to the visible Habits sandbox, session pause/resume/stop, route guard, report export and interrupted-session recovery.
- Tasks E2E now waits for the reminder editor overlay to close before interacting with underlying task-card controls, addressing the previously observed intercepted-click failure.
- Existing application route, accessibility, mobile layout, Notes/Diary/Journal editor and voice-disclosure smoke tests.

Important: browser preview cannot prove native Android notification delivery, exact alarms, full-screen alarm presentation, native vibration or background/closed-app delivery.

## Verification status
- Latest implementation commit: e1aaf44509830b3ebeb2986aafa937219162a6fc.
- Earlier Cloudflare Pages Preview run 49647104394 succeeded, but predates the current visible Habits/Tasks runner changes and is not evidence that the latest code is deployed.
- Full CI run 49647104411 failed on the earlier NDD/Tasks E2E suite (8 browser-test failures). Identified issues included strict-mode ambiguity in a Passed label, route-navigation expectations conflicting with hidden app chrome, stale test progress assertions, and a Tasks delete flow blocked by an open overlay.
- CI run 49684029917 was cancelled before dependency installation; preview run 49684029571 was cancelled during dependency installation after a newer branch update.
- CI run 49684114404 and preview run 49684114344 were queued for an intermediate implementation commit (a887401c97d155623304167fb7ff914c2ba4e01a). The final test-only commits that added explicit editor-dismissal waits came afterward; no completed CI or preview result has been verified for the latest implementation commit.
- No completed CI result has yet been verified for the latest implementation commit.
- No fresh preview deployment or human inspection of the latest NDD route has been verified.
- No physical-device validation has been performed.
- Stage A is not complete. Do not claim the visible workflows pass until current branch CI and preview have been checked.

## Remaining work
1. Run full current-branch CI; fix any TypeScript, unit, Playwright, lint or build failures.
2. Fix the previously failing Tasks delete/overlay E2E test and verify the new visible Tasks workflow.
3. Deploy and inspect the latest Cloudflare preview; verify manual and continuous runner behavior, navigation, report export and cleanup.
4. Expand isolated visible workflows to Notes, Diary, Journal and other screens only after dedicated NDD storage adapters prevent production personal data from being read or changed.
5. Stage A must pass before Android work.
6. Stage B Android foreground-service/session notification controls and native instrumentation are not implemented. They require separate approval and physical-device testing.
7. Obtain explicit approval before any APK build. No APK has been built.

## Project boundaries
- Never build an APK without explicit approval at the time.
- Never merge into main.
- Never publish or release without explicit permission.
- Keep development on setup/development-workspaces.
- No cloud sync.
- NDD must not read personal notes, tasks, habits, diary entries, journal entries, location labels or attachments.
- NDD fixtures stay in dedicated dailynova_ndd_* namespaces.
- No personal content in diagnostics or reports.
- No automatic diagnostics upload; reports are exported manually.
- No broad Accessibility Service permissions or automatic notification tapping.

## Reference documents
- docs/NDD_IMPLEMENTATION_PLAN.md — approved architecture, self-test catalog, Stage A/B catalog and privacy rules.
