# Daily Nova Development Status

Last updated: 2026-12-15
Repository: Samuel2008-lang/daily-nova-glow
Active working branch: setup/development-workspaces

## Current milestone
Stage 5 Part B — Nova Developer Diagnostics (NDD)
Current activity: repository audit in progress; implementation rebuild has not started.

## Audit scope and inspected files
- `src/pages/DeveloperDiagnostics.tsx`
- `package.json`
- `src/App.tsx`
- `src/pages/Tasks.tsx`
- `src/components/ReminderEditor.tsx`
- `src/lib/task-reminders.ts`
- `src/lib/notifications.ts`
- `android/app/src/main/AndroidManifest.xml`

## NDD current implementation
The current NDD page is a browser-oriented technical diagnostics screen. It checks JavaScript runtime, secure context, network status, temporary localStorage write/read/remove, IndexedDB API availability, storage estimate, Capacitor runtime, and browser permission-query states.

Existing controls include step-by-step and continuous modes, pause/resume/stop controls for the continuous loop, progress counters, runtime event capture, and manual JSON report export.

### Confirmed NDD gaps
1. Tests are mostly environment/API probes, not visible end-to-end tests of Daily Nova features.
2. No NDD Exclusive Testing Mode or app-navigation lock exists.
3. No persistent test-session storage or interruption/recovery flow exists.
4. No Android foreground service or persistent Android notification controls exist.
5. No native notification listener / delivery evidence integration exists.
6. No scheduled background test controller with per-test deadlines and grace periods exists.
7. No user interaction handoff flow for manual notification interaction exists.
8. No dedicated NDD self-test suite verifies runner controls, session lifecycle, and report integrity.
9. Current reports are generated from in-memory checks/events; a stopped or process-interrupted session is not durably recoverable.
10. Existing permission checks only query permission state; they do not prove actual notification delivery or feature behaviour.

## Daily Nova reminder implementation findings
- Tasks screen currently groups reminders into Today, Upcoming, Attention, and Done. Attention contains All, Missed, Paused, and Unscheduled filters.
- Count badges in the inspected Tasks implementation are conditional on count > 0.
- Reminder create/edit flows save task data locally and call the task notification scheduler when a due date/time exists.
- Task reminder scheduling handles the primary reminder, optional early reminder, optional after-reminder, repeat configuration, alert level, sound, vibration, snooze duration, and route metadata.
- The notification service imports Capacitor Local Notifications and exits early on non-native platforms for scheduling. Therefore, a web preview cannot prove actual native task notification delivery through this service.
- Browser permission-query state is not proof of notification display or delivery.
- The app registers native Local Notifications listeners for notification action and receipt events, and routes/handles snooze, complete, and strong reminder events.
- The current Android app manifest explicitly declares INTERNET only. It does not itself declare notification, exact-alarm, or full-screen-intent permissions, nor a custom NDD foreground service or notification listener. Capacitor/plugin manifest merging and generated native configuration must be inspected before concluding the final merged manifest lacks any plugin-provided entries.
- App routing currently exposes the NDD diagnostics route only in development mode. There is no exclusive-testing route guard/lock in the inspected app shell.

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
Stage A can verify web-rendered UI, reminder grouping/filter/count logic, temporary local test data workflows, local storage behaviour, and browser-side errors. It cannot claim native notification delivery because the current notification scheduler is native-only.
Stage B must verify native notification posting/display, Android scheduling and permission behaviour, Strong alarm behaviour, vibration, background/closed-app cases, and other device-dependent behaviour.

## Testing sequence
1. Finish repository/native integration audit.
2. Rebuild and verify NDD itself.
3. Implement and run NDD integrity/self-tests.
4. Stage A: run browser-verifiable Daily Nova feature tests in the web preview.
5. Review failures and fix them; repeat relevant tests.
6. Obtain explicit user approval before building an APK.
7. Stage B: test native Android behaviour on the user's Samsung Galaxy S20 Ultra 5G.

## Project boundaries
- Do not build an APK without explicit approval at the time.
- Do not merge into `main`.
- Do not publish or release.
- Keep work on `setup/development-workspaces`.
- No cloud sync.
- NDD must not read personal notes, tasks, habits, diary entries, journal entries, or attachments.
- No personal content in NDD reports or diagnostics.
- No automatic diagnostics upload; reports are exported manually by the user.

## Immediate next action
Finish inspecting native build/plugin integration and reminder UI configuration. Then write the concrete NDD implementation plan and rebuild in small verifiable changes.
