# Daily Nova Development Status

Last updated: 2026-12-15
Repository: Samuel2008-lang/daily-nova-glow
Active working branch: setup/development-workspaces

## Current milestone
Stage 5 Part B — Nova Developer Diagnostics (NDD)
Current activity: initial code audit completed; NDD rebuild has not started in this session.

## Current implementation audit
Inspected:
- `src/pages/DeveloperDiagnostics.tsx`
- `package.json`

Current NDD page is a browser-oriented technical diagnostics screen. It currently checks JavaScript runtime, secure context, network status, temporary localStorage write/read/remove, IndexedDB API availability, storage estimate, Capacitor runtime, and browser permission-query states.

Existing controls include step-by-step and continuous modes, pause/resume/stop controls for the continuous loop, progress counters, runtime event capture, and manual JSON report export.

Important gaps against the approved NDD specification:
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

## Testing sequence
1. Rebuild and verify NDD itself.
2. Implement and run NDD integrity/self-tests.
3. Stage A: run browser-verifiable Daily Nova feature tests in the web preview.
4. Review failures and fix them; repeat relevant tests.
5. Obtain explicit user approval before building an APK.
6. Stage B: test native Android behaviour on the user's Samsung Galaxy S20 Ultra 5G.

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
Continue the NDD audit by inspecting the app routing, Tasks/reminder implementation, native Android manifest, notification scheduling and native plugin integration. Then produce a concrete implementation plan and rebuild NDD in small verifiable changes.
