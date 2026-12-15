# Daily Nova Development Status

Last updated: 2026-12-15
Repository: Samuel2008-lang/daily-nova-glow
Active working branch: setup/development-workspaces

## Current milestone
Stage 5 Part B — Nova Developer Diagnostics (NDD)
Current activity: initial NDD, Tasks, reminder scheduling, app routing, and native build integration audit completed. Approved architecture documented. First implementation slice committed: persistent NDD session store, isolated reminder fixture sandbox, and bounded test execution controller. UI integration and verification remain pending.

## Audit scope and inspected files
- `src/pages/DeveloperDiagnostics.tsx`
- `package.json`
- `src/App.tsx`
- `src/pages/Tasks.tsx`
- `src/components/ReminderEditor.tsx`
- `src/lib/task-reminders.ts`
- `src/lib/notifications.ts`
- `android/app/src/main/AndroidManifest.xml`
- `scripts/patch-native.mjs`
- `android/app/src/main/java/com/forgexdigital/dailynova/MainActivity.java`
- `android/app/build.gradle`
- `capacitor.config.ts`

## NDD current implementation
The current NDD page is a browser-oriented technical diagnostics screen. It checks JavaScript runtime, secure context, network status, temporary localStorage write/read/remove, IndexedDB API availability, storage estimate, Capacitor runtime, and browser permission-query states.

Existing controls include step-by-step and continuous modes, pause/resume/stop controls for the continuous loop, progress counters, runtime event capture, and manual JSON report export.

### Confirmed NDD gaps
1. Tests are mostly environment/API probes, not visible end-to-end tests of Daily Nova features.
2. No NDD Exclusive Testing Mode or app-navigation lock exists.
3. No persistent test-session storage or interruption/recovery flow exists in the UI.
4. No NDD Android foreground service or persistent Android notification controls exist.
5. No native notification listener / delivery evidence integration exists.
6. No scheduled background test controller with per-test deadlines and grace periods is connected to the UI.
7. No user interaction handoff flow for manual notification interaction exists.
8. No dedicated NDD self-test suite verifies runner controls, session lifecycle, and report integrity.
9. Current reports are generated from in-memory checks/events; a stopped or process-interrupted session is not durably recoverable through the current UI.
10. Existing permission checks only query permission state; they do not prove actual notification delivery or feature behaviour.
11. The new session store, reminder sandbox, and controller modules are not imported by `DeveloperDiagnostics.tsx`.
12. The controller's pause/resume helpers only change persisted state; they do not suspend/resume an in-flight test. Stop does not abort the active test, classify remaining tests, or create a complete partial report.

## Daily Nova reminder implementation findings
- Tasks screen groups reminders into Today, Upcoming, Attention, and Done. Attention contains All, Missed, Paused, and Unscheduled filters.
- Count badges in the inspected Tasks implementation are conditional on count > 0.
- Reminder create/edit flows save task data locally and call the task notification scheduler when a due date/time exists.
- Reminder configuration includes Light, Medium, and Strong alert levels; sound, vibration, snooze, early reminder, repeat interval and duration, plus location/checklist/attachment configuration.
- Task reminder scheduling handles the primary reminder, optional early reminder, optional after-reminder, repeat configuration, alert level, sound, vibration, snooze duration, and route metadata.
- The notification service uses Capacitor Local Notifications and exits early on non-native platforms for scheduling. Therefore, the web preview cannot prove actual native task notification delivery through this service.
- Browser permission-query state is not proof of notification display or delivery.
- The app registers native Local Notifications listeners for notification action and receipt events, and routes/handles snooze, complete, and strong reminder events.
- App routing exposes the NDD diagnostics route only in development mode. There is no exclusive-testing route guard/lock in the inspected app shell.

## Native Android integration findings
- The checked-in app manifest explicitly contains INTERNET only.
- `scripts/patch-native.mjs` is run by postinstall and cap:sync and injects Android permissions including POST_NOTIFICATIONS, VIBRATE, WAKE_LOCK, RECEIVE_BOOT_COMPLETED, SCHEDULE_EXACT_ALARM, USE_EXACT_ALARM, and USE_FULL_SCREEN_INTENT, among others. This script must be considered when checking the generated/merged manifest.
- The patch script does not currently add FOREGROUND_SERVICE / FOREGROUND_SERVICE_SPECIAL_USE permissions or declare a custom NDD service/notification listener component.
- `MainActivity.java` is currently a bare Capacitor BridgeActivity subclass.
- Capacitor Local Notifications is configured in `capacitor.config.ts`; task notification scheduling is native-only.
- Native exact-alarm/full-screen behaviour is not verified by source inspection alone. It must be validated on a real Android build/device, after the web stage and explicit APK approval.

## Approved NDD architecture
- Time-bounded background tests with explicit deadlines and configurable grace periods.
- NDD Exclusive Testing Mode, locking normal Daily Nova screens while a session is active.
- Persistent Android foreground-service notification with Pause, Resume, Stop, and Open NDD actions where Android permits.
- Notification monitoring that distinguishes scheduled, posted, and visibly presented events.
- User-mediated interaction when a test requires tapping a notification or interacting with the screen; no broad accessibility-based auto-tapping.
- Persistent test session state and recoverable interruption handling where platform constraints allow.
- Evidence/event recorder with timestamps and no personal productivity content.
- Complete and partial reports, including stopped, skipped, interrupted, and needs-device-test outcomes.
- Manual step-by-step and continuous test modes.

## Stage A / Stage B testing boundary
Stage A can verify web-rendered UI, reminder grouping/filter/count logic, temporary test-data workflows, local storage behaviour, browser-side errors, and UI navigation. It cannot claim native reminder notification delivery because the current task notification scheduler is native-only.
Stage B must verify native notification posting/display, Android scheduling and permission behaviour, Strong alarm behaviour, vibration, background/closed-app cases, and other device-dependent behaviour.

## Testing sequence
1. Design the NDD test-controller/session model and safe test-data isolation.
2. Rebuild NDD's visible web interface and browser test runner.
3. Implement and run NDD integrity/self-tests.
4. Stage A: run browser-verifiable Daily Nova feature tests in the web preview.
5. Review failures and fix them; repeat relevant tests.
6. Obtain explicit user approval before building an APK.
7. Implement native NDD foreground-service/session controls and Stage B test integrations.
8. Stage B: test native Android behaviour on the user's Samsung Galaxy S20 Ultra 5G.

## Project boundaries
- Do not build an APK without explicit approval at the time.
- Do not merge into `main`.
- Do not publish or release.
- Keep work on `setup/development-workspaces`.
- No cloud sync.
- NDD must not read personal notes, tasks, habits, diary entries, journal entries, or attachments.
- No personal content in NDD reports or diagnostics.
- No automatic diagnostics upload; reports are exported manually by the user.

## Implementation plan
See `docs/NDD_IMPLEMENTATION_PLAN.md` for the approved architecture, integrity/self-test catalog, Stage A web test catalog, Stage B Android test catalog, privacy rules, and implementation order.

## First implementation slice
Added on `setup/development-workspaces`:
- `src/lib/ndd/session-store.ts`: typed session/result/event models, dedicated NDD-only persistence key, bounded event/evidence history, result recording, interrupted-session marking, and explicit session cleanup.
- `src/lib/ndd/reminder-sandbox.ts`: isolated NDD-only reminder fixtures with create/update/list/delete/cleanup operations. It does not import or access the production task store.
- `src/lib/ndd/test-controller.ts`: bounded per-test execution with timeout, evidence capture, timestamped results, configurable deadline/grace waiting, and pause/resume/stop session-state helpers.

## Verification — latest recheck
Checked the branch files directly on 2026-12-15:
- `DeveloperDiagnostics.tsx` remains the previous browser diagnostics interface and does not import or invoke the new NDD session store, sandbox, or test controller.
- The current interface does not perform visible Daily Nova feature tests, does not persist its runner state, and does not implement Exclusive Testing Mode.
- Controller pause/resume/stop are not yet a complete cancellable execution lifecycle; the stop helper does not abort active work or classify unrun tests.
- GitHub Actions CI run `49504124865` for controller commit `5e443022672d49c18663ace9ce2cd94bc949baf2` completed with conclusion `cancelled`. The Node setup step was cancelled; dependency install, tests, lint, and web build were skipped.
- Cloudflare Pages Preview run `49504125095` completed with conclusion `cancelled`. Dependency installation was cancelled; web build and deployment were skipped.
- The commit has no successful combined status checks returned by the status endpoint.
- Therefore no successful CI build, browser test run, or preview deployment is verified for this implementation slice.

## Immediate next action
Finish the controller lifecycle with externally controlled cancellation and reliable pause/resume/stop semantics; add unit tests for persistence, sandbox isolation, and controller behaviour; integrate the controller into a rebuilt NDD UI; implement NDD integrity tests and Stage A feature tests; then rerun CI and verify the web preview. Keep Android foreground-service work for Stage B after Stage A passes and explicit APK approval is obtained.
