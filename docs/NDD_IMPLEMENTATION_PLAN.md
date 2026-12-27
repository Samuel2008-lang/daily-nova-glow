# NDD Implementation Plan and Test Catalog

Last updated: 2026-12-19
Branch: setup/development-workspaces
Status: architecture approved; Stage A implementation exists but remains under active verification. Do not mark complete while full CI browser tests fail.

## 1. Design principles
- NDD must execute observable tests and report evidence, not merely inspect API availability.
- Tests must never read, overwrite, export, or delete the user's personal productivity content.
- All test-created data must live in a dedicated NDD namespace or isolated test store, use deterministic test IDs, and be cleaned up in a finally/recovery path.
- A test passes only when its expected outcome is observed. Permission state, scheduling acceptance, or opening a settings screen is not proof of delivery.
- Each test records start/end timestamps, outcome, evidence summary, and error/timeout details without personal content.
- Outcomes: PASS, FAIL, NEEDS_DEVICE_TEST, SKIPPED, STOPPED_BY_USER, INTERRUPTED.
- A stopped session must preserve all completed results and mark the current/remaining tests accurately.
- Manual mode runs one test per user action. Continuous mode advances automatically and supports pause, resume, and stop.
- Every timed/background test defines an expected time, deadline, and configurable grace period.

## 2. Architecture boundaries
### Shared/web layer
- NDD session controller and typed test catalog.
- Session state machine: idle, preparing, running, waiting, paused, stopping, completed, interrupted, failed.
- Persistent session metadata in an NDD-only storage namespace.
- Web-visible runner UI and report exporter.
- Test-data sandbox / adapter. Never use the user's real task list as a fixture.
- App-level exclusive-test guard while an NDD session is active.
- Event/evidence recorder with bounded event data and no personal content.

### Android-only layer (Stage B)
- User-visible foreground service for eligible time-bounded test sessions.
- Ongoing notification with Pause, Resume, Stop, and Open NDD actions.
- Scheduled alarms for tests requiring precise timing.
- Native notification observation/instrumentation to record supported lifecycle events.
- Recovery detection after app restart; never claim recovery if Android terminated or force-stopped the process.
- Explicit permission checks and accurate reporting of unavailable/revoked permissions.
- No broad Accessibility Service and no automatic tapping of notifications or other apps.

## 3. NDD integrity/self-test catalog
| ID | Test | Expected evidence |
|---|---|---|
| NDD-001 | Session start | Session enters running state and records start timestamp |
| NDD-002 | Manual step | Exactly one test runs per Start/Next action |
| NDD-003 | Continuous progression | Runner advances through the catalog without extra user taps |
| NDD-004 | Pause | No next test starts while paused |
| NDD-005 | Resume | Runner continues at the correct next test |
| NDD-006 | Stop | Current/remaining tests are marked accurately; completed results remain |
| NDD-007 | Timeout | A deliberately bounded test times out and runner continues safely |
| NDD-008 | Failure isolation | One failing test does not corrupt following results |
| NDD-009 | Persistence | Session metadata and results survive ordinary route changes/reloads where supported |
| NDD-010 | Recovery | Interrupted sessions are detected and labelled honestly |
| NDD-011 | Report export | Export contains test metadata/results and excludes personal content |
| NDD-012 | Cleanup | Test namespace is cleared without touching normal app storage |

## 4. Stage A web-preview test catalog
### Runner and application shell
- WEB-001: NDD route is available only in development preview.
- WEB-002: Manual mode visibly runs one test and waits for Next.
- WEB-003: Continuous mode advances automatically.
- WEB-004: Pause, resume, and stop work and preserve the result history.
- WEB-005: Exclusive Testing Mode blocks normal Daily Nova navigation while active and releases on pause/stop according to the approved UX.
- WEB-006: Session survives supported web background/route lifecycle events and reports browser reload/closure honestly.
- WEB-007: Progress, timestamps, timeout, failure, and partial report are accurate.

### Tasks / reminder interface
- WEB-101: Today, Upcoming, Attention, and Done tabs render and navigate.
- WEB-102: Attention filters All, Missed, Paused, and Unscheduled select the correct test fixtures.
- WEB-103: Zero-count badges are hidden; positive counts are displayed.
- WEB-104: Create a temporary reminder in the isolated NDD sandbox.
- WEB-105: Edit and save a temporary reminder; verify only the sandbox record changes.
- WEB-106: Complete and reopen a temporary reminder.
- WEB-107: Pause and resume a temporary reminder.
- WEB-108: Verify reminder configuration values are saved/read in the sandbox: alert level, sound, vibration, snooze, early reminder, repeat unit/interval/duration.
- WEB-109: Verify test data cleanup and confirm normal app storage was not accessed.
- WEB-110: Verify search, filters, and task deep-link routing using test fixtures.

### Browser capability boundaries
- WEB-201: Browser notification API availability/permission state may be recorded as capability information only.
- WEB-202: If a browser notification is explicitly generated in a supported preview context, record permission, API call result, and any observable browser event separately.
- WEB-203: Never mark native Android notification delivery as passed in Stage A.
- WEB-204: Mark exact alarms, Android full-screen alert, native vibration, background/closed-app delivery, and native notification actions as NEEDS_DEVICE_TEST.

### Diary and Journal word-count checks (Stage A Part 6)
- WEB-DIARY-WORDCOUNT-001: verify zero initial count, whitespace-aware counting (spaces, repeated spaces, newlines and tabs), and consistency with the isolated saved Diary entry.
- WEB-JOURNAL-WORDCOUNT-001: verify the same behaviour for Journal.
- Both workflows interact with the visible editor, assert the visible stats value and NDD-only saved content, and clear the synthetic fixture in `finally`.

## 5. Stage B Android test catalog (after explicit APK approval)
- AND-001: Runtime notification permission state and request outcome.
- AND-002: Schedule a uniquely identified NDD test notification and record scheduler acceptance.
- AND-003: Observe notification posted event, where instrumentation supports it.
- AND-004: Ask the user to confirm visible presentation when the OS does not expose reliable proof.
- AND-005: Test delivery at configured time plus grace period.
- AND-006: Verify NDD ongoing notification actions: pause, resume, stop, open.
- AND-007: Verify native exact-alarm permission and scheduling behaviour.
- AND-008: Verify Strong reminder alert presentation, sound, vibration, snooze, and dismissal.
- AND-009: Verify app background and screen-off behaviour.
- AND-010: Verify process interruption, force-stop distinction, restart detection, and partial report.
- AND-011: Verify test notification cleanup and no impact on normal reminders.

## 6. Safety and evidence rules
- Use a dedicated NDD namespace, e.g. `dailynova_ndd_*`; never enumerate the production task store to create a snapshot.
- Never use a real personal reminder as the test fixture.
- Do not put reminder titles, descriptions, diary/journal text, notes, attachment names, location labels, or other personal content in NDD logs or reports.
- A notification listener may observe Daily Nova's own test notification metadata only to the minimum extent required; do not inspect other apps' notifications.
- Notification posted != notification visibly shown != user tapped notification. Record each separately.
- The user performs any required tap/interaction; NDD asks first and then records the resulting app event.
- Stop always produces a partial report and cleanup result.

## 7. Implementation order
1. Introduce typed test result/session models and isolated NDD test storage.
2. Add session controller with bounded execution, pause/resume/stop, deadlines, grace periods, timeout and partial reports.
3. Rebuild the NDD UI around visible feature tests and self-tests.
4. Add web exclusive-testing route guard and sandbox-aware Tasks test adapter.
5. Add Stage A test cases and run them in preview.
6. Fix all web-stage failures and review evidence.
7. Obtain explicit approval before APK build.
8. Implement Android foreground-service notification controls and native test instrumentation.
9. Run Stage B on the physical device.

## 8. Non-negotiable project boundaries
- No APK build without explicit approval at the time.
- No merge to main, release, or publication without explicit permission.
- Keep development on setup/development-workspaces.
- No cloud sync or automatic diagnostics upload.
- Never read personal notes, tasks, habits, diary entries, journal entries, or attachments.


## 9. Latest Stage A verification record (2026-12-17)
Branch: `setup/development-workspaces`
Last verified code head before documentation updates: `ab229e575bb00bc8c0047b916b674de0513dbfe0`.

- Mode persistence fix: the diagnostics reconciliation loop no longer reapplies the previously persisted mode over a fresh idle selection. The mode controls expose `aria-pressed`, and the E2E runner test checks switching Continuous → Step-by-step.
- Runner lifecycle change: the NDD diagnostics host was separated from the lazy feature-route Suspense boundary so a feature screen's lazy load should not suspend the controller host. Return navigation uses React Router.
- CI run #49934839575: **failed**. Browser smoke tests reported 49 passed, 12 failed, and 1 flaky across desktop/mobile Chromium. Failures include NDD runner/recovery progress assertions and Tasks visible create/save workflows. The CI job skipped unit tests, FSIE build, ESLint and CI web build after the browser smoke step failed.
- Preview run #49934839553: **succeeded**. Alias: https://setup-development-workspaces.daily-nova-glow.pages.dev. Deployment: https://12ca3f7f.daily-nova-glow.pages.dev.
- The successful preview deployment does not establish that the NDD UI works. Stage A acceptance criteria remain open.

Next required work: diagnose the remaining browser failures from the exact failing test traces/error contexts, fix underlying product/test-driver causes without weakening assertions, and rerun full CI. Keep all five WEB outcomes at PASS, both Android checks at NEEDS_DEVICE_TEST, and preserve privacy/cleanup assertions. Stage B remains excluded and requires separate explicit APK approval.

Required methodology wording remains **CDD, CDD and BDD**.



## 10. Repair pass after CI #49934839575 (2026-12-17)
Code commit: `d262576685414bfd7b0f1fd92172a2f0024aeeea` on `setup/development-workspaces`.

- All five visible feature workflow definitions now return to Diagnostics in `finally` cleanup before the controller finalizes/publishes each test result. This is intended to make route restoration deterministic even if the host callback is stale or unavailable.
- NDD Tasks workflow and the associated browser UI workflows select the visible **In 1 hour** preset before saving, making future-time validation explicit.
- The prior CI log confirms progress UI synchronization failures after a persisted result, failed visible Tasks creation, and a separate onboarding overlay interception in a voice test.
- Verification status for these changes: **PENDING**. The prior CI result remains failed (49 passed, 12 failed, 1 flaky); a new successful full CI run is required before Stage A acceptance. Do not change expected outcomes or remove regression coverage to obtain a green run.

Keep both Android checks as `NEEDS_DEVICE_TEST` in web preview. Keep the privacy boundary and exact methodology phrase **CDD, CDD and BDD**.



### Follow-up automation result (2026-12-17)
After the repair pass, GitHub Actions ran against the updated branch head:
- Daily Nova CI push run #49937934818: **failure**.
- Daily Nova CI pull-request run #49937938350: **failure**.
- Cloudflare preview run #49937934895: **failure**.
- The GitHub connector returned a missing-log-blob error for all three job-log downloads, so the new failure cause is not yet confirmed. Do not infer that the code changes caused a particular TypeScript/build/test error without logs.
- The earlier CI #49934839575 log remains the last accessible detailed test trace: NDD progress did not refresh visibly after the first result; Tasks reminder creation was not visible after save; and a separate onboarding overlay intercepted a voice test.

Stage A remains **BLOCKED / NOT VERIFIED**. Next action is to obtain the failed job logs or run the branch locally, diagnose the current failure, fix it, and rerun the full suite. No test assertions were removed or relaxed. Preserve **CDD, CDD and BDD**.



### CI execution clarification (2026-12-17)
The apparent failures of runs #49937934818, #49937938350, and #49937934895 were rechecked against GitHub's Actions job metadata. Each job completed within 3–6 seconds with `runner_id: 0`, an empty `steps` array, and no runner assigned. Retrying the jobs produced the same result. These are **workflow jobs that never started on a runner**, not evidence of a source-code build or test failure. The connector also cannot retrieve the missing job-log blobs, so the exact GitHub-side reason is not available here. Do not describe these as failed NDD assertions or as a code regression. A real runner-backed CI execution is still required to verify the repair commit.


## 11. Midnight rollover repair and latest verification boundary (2026-12-17)
Current code head: `a9a487410cd5c3d6c606083baeb2529da157c628` on `setup/development-workspaces`.

The previous detailed CI run occurred close to midnight. Its Tasks tests selected the visible **In 1 hour** preset but asserted the reminder in the Today tab. When that preset crossed midnight, the app correctly classified the reminder as Upcoming; the test's fixed Today assumption caused a false visible-card failure. Repairs now:
- Inspect the saved NDD-only task fixture after the visible editor saves.
- Select Today or Upcoming according to the fixture's due date before checking the visible card.
- Apply the same bucket-aware approach to the standalone Tasks browser test and after restoring a completed NDD reminder.

No production data is read to choose the test tab. The test uses only its synthetic isolated task fixture.

The new CI run #49948286432 and Cloudflare preview run #49948286448 completed without receiving a runner (`runner_id: 0`, empty steps). They are not test/build results and do not verify or deploy the latest changes. The last detailed runner-backed run #49934839575 (49 passed, 12 failed, 1 flaky) predates the latest return-navigation and midnight-rollover changes.

Stage A remains **BLOCKED / NOT VERIFIED**. Do not weaken assertions or mark workflows passed without a real runner-backed test. Preserve **CDD, CDD and BDD**. Stage B remains excluded; no APK build, merge, or production release.



## 12. Confirmed CI infrastructure blocker — billing/spending restriction (2026-12-17)
The user supplied the exact GitHub Actions annotation from Daily Nova CI:

> The job was not started because recent account payments have failed or your spending limit needs to be increased. Please check the 'Billing & plans' section in your settings.

Latest affected push workflows on branch `setup/development-workspaces`, commit `a81f054cf3a604da60fa8ef10e1684ddb1102dcb`:
- Daily Nova CI run #49948369689, job #153953724321.
- Cloudflare Pages Preview run #49948369696, job #153953719851.

Both jobs had no assigned runner, no execution steps, and 0 ms billable time. The annotation confirms an account billing/spending restriction. It does not identify whether the specific cause is a failed recent payment or a spending-limit setting.

This is not evidence of an NDD test failure or a source-code build error. The user/account owner must inspect GitHub Settings → Billing & plans. Do not change spending limits, payment methods, or authorize charges without informed user approval. After the restriction is resolved, rerun CI and preview workflows, then continue Stage A verification using real runner-backed evidence. Until then, Stage A remains **BLOCKED / NOT VERIFIED**.

Preserve the exact methodology wording **CDD, CDD and BDD**. No APK, merge to main, or production release.


## 13. Guided in-app verification (2026-12-18)

The first guided-check implementation is documented in [NDD_GUIDED_TESTING_SPEC.md](./NDD_GUIDED_TESTING_SPEC.md). It adds 20 human-guided checks across Tasks, Habits, Notes, Diary, Journal, voice input and unified search. The in-app panel remains visible over the current sandbox route, explains that the user is inside the web preview, gives instructions and expected results, and accepts It worked / It didn't work / Can't complete plus optional bounded feedback. The five original visible workflows remain automated; Android checks remain device-only.

Guided outcomes are explicitly user-confirmed, not independent browser proof. Do not label them independently verified unless a browser assertion or isolated-store check establishes the result. Pending prompts must be cancelled when the session is stopped. Historical 29-entry checkpoint superseded by the complete 231-entry Parts 1–6 catalog documented in docs/NDD_COMPLETE_TEST_CATALOG.md. Stage A Part 6 word-count coverage remains automated for both Diary and Journal.

This is an initial guided-workflow foundation, not completion of Stage A. Full browser CI and manual preview validation remain required. Preserve CDD, CDD and BDD.


## 2026-12-19 — Complete Parts 1–6 checklist integrated

The user supplied the complete checklist for Parts 1–6. It is now represented in `src/lib/ndd/extended-checks.ts` and documented in `docs/NDD_COMPLETE_TEST_CATALOG.md`.

- 7 automated visible web checks (five original workflows plus Diary and Journal word-count checks).
- 20 previously defined guided feature checks.
- 193 additional guided checks: NDD runner/session (16), exclusive navigation (10), Habits (12), Tasks (26), Notes (14), Diary (10), Journal (9), reports (10), isolation (9), Stage 5A voice/speech (49), methodology (11), and Stage A acceptance gates (17).
- 11 Android-only checks (`AND-001`–`AND-011`) are automatically classified `NEEDS_DEVICE_TEST` in web preview; they are not presented as browser passes.

Total runner catalogue: **231 entries** (220 web/voice/methodology/acceptance entries plus 11 Android boundary entries). Part 3 remains a separate/deferred feature suite and is not included in Stage A acceptance. Guided responses remain user-confirmed evidence, not independent browser proof. Full verification is pending; Stage A remains BLOCKED / NOT VERIFIED until full CI passes and the latest preview is manually inspected. No APK, merge to `main`, or release.

Preserve the exact methodology phrase **CDD, CDD and BDD**.

## 14. Staged NDD execution — 2026-12-19

The 231-entry catalogue is executed in four sequential phases, never as one combined run:

1. **Phase 1 — Automated visible web checks (7):** active now. Run the five visible feature workflows plus Diary and Journal word-count checks. Phase 1 acceptance requires seven PASS results.
2. **Phase 2 — Original guided checks (20):** do not start until Phase 1 is accepted. These are user-confirmed interactions, not independent browser proof.
3. **Phase 3 — Additional guided checks (193):** do not start until Phase 2 is completed and reviewed.
4. **Phase 4 — Android device checks (11):** device-only. They remain NEEDS_DEVICE_TEST in web preview and require separate approval before an Android test build.

The NDD interface displays all four groups and their counts, while the active runner and progress denominator are scoped to Phase 1. Phase progress must be derived from the active suite and its result IDs; a legacy persisted session must not cause Phase 1 results to disappear. A Phase 1 stop, skip, interruption or failure is not acceptance. Do not claim Stage A complete until the required gates and preview review are satisfied.

Preserve isolated NDD storage, synthetic fixtures, local-only reports and the exact methodology wording **CDD, CDD and BDD**.

### 2026-12-19 — Phase 1 progress rendering follow-up
- The NDD Phase 1 progress indicator now uses the persisted Phase 1 session cursor as a lower bound alongside the count of Phase 1 result records, capped at the seven-test suite size. Result rows remain filtered by the Phase 1 test IDs.
- The progress element exposes the stable `ndd-progress` test hook and polite live-region announcement. Playwright runner and recovery assertions now target that hook instead of relying on an unscoped text locator.
- This is a regression repair, not a verification pass. Phase 1 remains blocked until the latest full CI run passes and the matching Cloudflare preview is inspected. No user testing is requested yet.


## 2026-12-27 — Android-first handoff and NDD Stage B implementation boundary

- Engineering Stage 5A remains implementation-present / Android-acceptance-pending. The 49 voice checks include 45 user-guided checks and four design exclusions; validate speech recognition, pause/restart transcript continuity, insertion, permission denial and provider quality on the physical S20 Ultra.
- Engineering Stage 5B staged NDD sequencing is committed. Phase 1 unlocks Stage 5A; later guided and Android suites require Stage 5A; Run All Web excludes Android-only checks. Completed prerequisite results are preserved when moving between individual suites.
- NDD Stage A's 220 web/voice/methodology checks remain unaccepted. The current priority is Android testing, not web-preview acceptance.
- NDD Stage B is not yet implemented as a native test harness: `extendedDeviceNddTests` returns `NEEDS_DEVICE_TEST` placeholders for all 11 Android checks. The Android source has no custom NDD foreground service or native test instrumentation; ongoing NDD notification actions and native observation hooks remain outstanding.
- NDD is development-only. Build a debug test APK with `npm run build:dev` before `npx cap sync android`, then run `cd android && ./gradlew assembleDebug`. A normal production-mode build hides Developer Diagnostics and the guided-check overlay.
- Build requirements: JDK 21, Android SDK platform/target 36, Gradle wrapper 8.14.3. No APK was built in this session because this execution environment has no Android SDK/ADB.
- This is a source audit and handoff, not a claim that the Android checks have passed.


## 2026-12-27 — Android-first APK readiness handoff

Current development branch head at this handoff: `427270e43caf4bb1ef472a07532fbb50e5a5aea6`.
The final transfer archive was inspected (SHA-256: `384623f248481968aafe78f4ad6f44ff0a4098adf6cbca6e4afbc4e3ccb8f311`). Its staged NDD changes were committed on the development branch; production `main` was not changed.

### Current implementation boundaries

- Engineering Stage 5A voice code exists, including native Capacitor speech recognition, pause/restart handling, transcript assembly and the 49-check voice catalogue. The catalogue contains 45 user-guided observations and four `NOT_APPLICABLE_BY_DESIGN` checks. Actual Android microphone/provider behaviour and speech quality are not accepted until tested on the physical S20 Ultra.
- Engineering Stage 5B NDD sequencing is implemented on the development branch. Phase 1 unlocks Stage 5A; Stage 5A then unlocks the later guided suites, Android suite and Run All Web. Run All Web excludes the 11 Android-only checks.
- Completed prerequisite results are now carried into later individual suites so Phase 1 / Stage 5A do not become falsely locked after switching suites. Run All and Phase 1 start fresh.
- NDD Stage A (the 220 web/voice/methodology checks) is not marked accepted here. The user has explicitly prioritised Android validation over web-preview acceptance; do not spend time on preview acceptance unless asked.
- NDD Stage B is separate from Engineering Stage 5B. The 11 `AND-001`–`AND-011` definitions currently return `NEEDS_DEVICE_TEST` placeholders. They are not a working Android instrumentation suite.
- Source audit found no custom NDD foreground service or native NDD notification instrumentation in the Android Java/Kotlin source. `MainActivity` is the standard Capacitor `BridgeActivity`; Local Notifications and Speech Recognition are Capacitor plugins. The planned ongoing NDD notification actions and native observation hooks remain unimplemented.

### Test APK build requirements

NDD diagnostics and the guided-check overlay are development-only (`import.meta.env.MODE === "development"`). A normal production-mode web build hides them. To create a **debug test APK with NDD visible**, build the web assets in development mode before syncing Android:

```bash
npm ci
npm run build:dev
npx cap sync android
cd android
./gradlew assembleDebug
```

Expected APK: `android/app/build/outputs/apk/debug/app-debug.apk`.

The Android project uses JDK 21, compile/target SDK 36 and Gradle wrapper 8.14.3. Confirm the matching Android SDK platform/build-tools are installed on the build machine. This environment did not have Android SDK/ADB available, so no APK was built in this session.

### Acceptance boundary

Do not call Engineering Stage 5A, Engineering Stage 5B, NDD Stage A, or NDD Stage B fully accepted solely from source implementation or unit tests. A debug APK is the required test artifact for the physical-device checks; it is not a release APK. Do not merge to `main`, create a release, or publish without separate approval.
