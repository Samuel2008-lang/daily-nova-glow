# Daily Nova — Development Status

Last updated: 2027-01-02
Repository: Samuel2008-lang/daily-nova-glow
Active branch: `setup/development-workspaces`
Milestone: **Engineering Stage 5A / Stage 5B / NDD Stage A — Prerequisite-enforced NDD & FSIE**
Verification status: **Unit-tested** (`bun test src/lib/ndd/ packages/fsie/ src/lib/speech-format.test.ts`: 40 pass, 0 fail). **Not yet browser-verified** (Cloudflare Pages Preview manual acceptance pending). **Not yet physically Android-verified** (S20 Ultra mic, permissions, and 11 `AND-*` checks pending). `npm ci`/`build`/`lint` in this VM blocked by `EALLOWREMOTE` on `package-lock.json`.

## 2027-01-02 — Active repair pass (latest branch head)

Current branch head: `b0224d4c7d2c289094cf12c585d3c1c229d65b64`. All changes below are on `setup/development-workspaces`; `main` and `lovable/nova-development` were not changed.

Committed in this pass:
- Notes, Diary and Journal dictation controls were repositioned inside the writing area; Notes Title remains separate from the mic.
- Quotes page actions were consolidated into a top-right overflow menu; the ZenQuotes attribution line was removed; the visible session allowance is now 20.
- Tasks rich-text editor now has an underline toolbar control, and underline markers are converted to/from editor HTML and rendered by the rich-text display layer. Regression tests were added for underline formatting.
- Android hardware Back now sends non-root routes through an in-app route stack; at the root, the native Activity finishes normally.
- Calendar month arrows are fully visible when enabled and dim when disabled. Closing a note resets the selected calendar date.
- Rewarded ad requests now await AdMob initialization, have a bounded 60-second timeout, and no longer show duplicate success toasts.
- Android dictation finalizes on the provider's stopped event, with a longer fallback; the duplicate keyboard-blur call was removed and the disclosure text shortened.

Not yet verified: the new code has not completed runner-backed CI, Android Java compilation, web build, lint, or browser/device acceptance. GitHub Actions run **53231824791** (Daily Nova CI, run 1706) is in progress; it includes web/unit/lint/build checks, Android native compilation, and the configured debug-APK job. Cloudflare Preview run **53231824779** is queued. Do not treat either as passed until completed and inspect the results.

Still requires separate evidence or a user/device step:
- Actual far-field/loudspeaker speech recognition quality and microphone sound behaviour across all recording locations. The recognizer cannot guarantee accurate transcription in noisy/distant acoustic conditions.
- AdMob test-device registration for the Samsung phone: its actual test-device ID is not available in repository data, so do not invent or hardcode one. Until registered, do not treat live ad behaviour as a safe test.
- Intermittent navigation/panel disappearance needs reproduction evidence before a safe root-cause fix can be claimed.
- Verify calendar selection behaviour and rich-text save/reopen in browser and Android.
- Update this section after CI/preview results; preserve CDD, CDD and BDD. No merge to `main` or production release.

## Read first / continuation
The root `AI_HANDOFF.md` is the canonical onboarding document for any new chat, AI or developer. Read it, then this file, then `docs/NDD_IMPLEMENTATION_PLAN.md`.

**If the user says only “continue”, inspect the live branch head and workflow runs, then resume the first unfinished item below. Do not ask the user to repeat project context or decisions.** GitHub is the source of truth; this status may lag the latest commit.

## Stage & Terminology Reference
- **Original Blueprint Phase 5 (v1.3.0):** Task Reminder System Upgrade (3-intensity reminder dashboard, strong full-screen alarms, native Android exact alarms via `AlarmManager`, per-intensity vibration, early reminders, configurable snooze). Tracked independently from Stage 5A/5B.
- **Engineering Stage 5A:** Voice and speech engineering (transcription accuracy, automatic punctuation/capitalisation, duplicate prevention, pause/resume preservation, cursor-safe editing, and Android verification).
- **Engineering Stage 5B:** Nova Developer Diagnostics (NDD) development and validation (developer-only automated & guided self-testing, `dailynova_ndd_*` isolation, manual report export).
- **NDD Stage A:** Detailed first NDD validation scope within NDD (`NDD-001–016`, `NAV-001–010`, `HAB-001–012`, `TASK-001–026`, `NOTE-001–014`, `DIA-001–010`, `JOU-001–009`, `REP-001–010`, `ISO-001–009`). Not another name for Stage 5A.
- **Strategic Product Roadmap PDF:** Separate 3-phase execution plan (Foundation & Feel, Security & Intelligence, Scale & Reliability).

## Current priority — Engineering Stage 5A voice fixes

**Stage 5A is IN PROGRESS and NOT VERIFIED.** The latest repair increment addresses browser final/interim reconciliation, processing-state UI, and focused-field routing in Notes, Diary, Journal, Habits and task memo/category. Automated checks and preview deployment for this increment are pending. NDD Stage 5B remains paused; do not add, activate, or revise the NDD voice catalogue during this pause.

Latest voice repair increment is being committed to `setup/development-workspaces`; inspect the live branch head and Actions before claiming verification.

Implemented in this repair:
- Unified production speech formatting with the FSIE formatter. The app's `formatVoiceText` compatibility export delegates to the same formatter, so its tests exercise production behaviour.
- Context-aware spoken punctuation handling preserves ordinary uses of words such as “period”, “comma”, “question mark”, “colon”, and “semicolon” when they are not clear formatting commands.
- Added exact insertion-boundary tracking. Personal correction learning now compares only the dictated region, requires the surrounding text anchors to remain unchanged, and retains the conservative word-count/stable-word/local-edit gate.
- Improved native recognition stop handling so the app waits for the plugin's final result/stopped event, with a bounded fallback; listener cleanup and failure-state reset are handled.
- Improved browser recognition finalization for automatic end, no-speech, microphone, and network errors so the UI does not remain stuck in a listening state.
- Quick Capture now inserts speech at its captured caret/selection like Notes, Diary, Journal and Habits.
- Updated the published privacy policy to explain local formatting/correction storage and that personal corrections are not sent to Daily Nova or used to train a shared model.

Earlier baseline verification on `683eda0...` (not proof for the current repair increment):
- Full Daily Nova CI push run `50487402946`: success; browser smoke tests, unit tests, standalone FSIE build, ESLint, web build and artifact upload all passed.
- Full Daily Nova CI pull-request run `50487406810`: all job steps passed (run completion was still being finalized at the time of this note).
- Daily Nova Web CI pull-request run `50487406814`: success.
- Cloudflare Pages Preview run `50487402969`: success.

Current repair increment (verification pending):
- Browser finalization now reconciles finalized chunks with the latest interim hypothesis to avoid dropping the last phrase or duplicating an overlapping phrase; word-boundary reconciliation tests were added.
- Processing state is surfaced with a spinner and the mic control is disabled until processing completes.
- Dictation target follows the last focused field: Diary/Journal entry or tag; Notes topic, tag or content; Habits name or tag; task memo or custom category. Diary, Journal and Notes mic controls now sit beside the “Start writing” heading.
- Task memo editor now reports focus to the shared speech target.
- These changes have not yet passed full CI, lint/build, browser preview inspection, or physical-device testing. Noise suppression and far-field recognition cannot be proven from browser CI and remain provider/device-dependent.

**Not yet verified:** real microphone capture/transcription quality, permission behaviour on the user's Android device, Nigerian-English accuracy, and end-to-end save/reopen behaviour on physical Android. Those belong to the user-led Stage 5A acceptance test phase; green CI is not a substitute for them.

NDD boundary: existing `VOI-001`–`VOI-049` remain unchanged and inactive/deferred. No changes were made to `src/lib/ndd/extended-checks.ts`, `src/lib/ndd/guided-checks.ts`, or `docs/NDD_COMPLETE_TEST_CATALOG.md`. After the user completes Stage 5A testing, review the results together and only then prepare the NDD update. Do not duplicate the existing VOI checks.

Product decisions preserved: device/OS recognition is the native default; browser Web Speech is the web route; no silent provider fallback; no paid transcription service; no offline model selected or automatically downloaded; no shared speech-model training; no use of personal app content as training data. No merge to `main`, APK, production deployment, or release.

## NDD implementation map
- `src/lib/ndd/session-store.ts`: NDD-only session persistence and bounded events/results.
- `src/lib/ndd/test-controller.ts`: manual/continuous execution, pause/resume/stop, timeouts and outcomes.
- `src/lib/ndd/ui-driver.ts`: allow-listed React Router event navigation, character-by-character typing, rich-text entry, button clicks and bounded waits.
- `src/App.tsx`: app-level NDD navigation event bridge and exclusive route guard.
- `src/lib/ndd/habits-adapter.ts`: NDD-only Habits and Recently Deleted storage.
- `src/lib/ndd/tasks-adapter.ts`: NDD-only Tasks storage.
- `src/lib/ndd/content-adapter.ts`: NDD-only Notes, Diary and Journal storage.
- `src/lib/ndd/report.ts`: allow-listed bounded report data; no personal content.
- `src/pages/DeveloperDiagnostics.tsx`: visible runner, five feature workflows, Android device-only checks and manual report export.
- `src/App.tsx`: development-only sandbox routes and exclusive route guard.
- Feature pages support NDD sandbox mode and must not read/write production personal data while sandboxed.

## Privacy and safety invariants
- Never read, export, transmit or mutate production Notes, Tasks, Habits, Diary, Journal, location labels or attachments as part of NDD.
- Fixtures use only dedicated `dailynova_ndd_*` keys.
- No cloud sync or automatic report upload.
- Reports are manually exported and contain test IDs, outcomes, timestamps and bounded technical evidence only.
- No broad Accessibility Service or automated notification tapping.
- Android force-stop, shutdown, revoked permissions and battery restrictions can interrupt background work.
- Browser preview cannot verify native notifications, exact alarms, full-screen alarm presentation, vibration or background/closed-app delivery.

## Required engineering workflow
The user explicitly requires **CDD, CDD and BDD**. Preserve this exact wording. Follow the project's documented context/contract/component-driven practices and express user-visible behaviour with BDD scenarios and acceptance tests.

For meaningful changes: read current code/specs; define acceptance criteria; add/update unit and Playwright tests before or alongside implementation; implement the smallest safe change; run focused tests, full CI, lint and builds; inspect the preview; update both `DEVELOPMENT_STATUS.md` and `AI_HANDOFF.md`; commit only to `setup/development-workspaces`; verify GitHub Actions. Never weaken meaningful tests just to manufacture a green pipeline.

## Verification gates

### Stage A — Web preview
- [x] Fix NDD runner progress/session synchronization and route handoff in source.
- [x] Fix Tasks pause workflow assertions and recovery-test route synchronization.
- [ ] Verify the latest navigation fix with full CI: browser tests, unit tests, FSIE build, ESLint and web build.
- [x] Deploy current branch preview; [ ] inspect the rendered preview manually.
- [ ] Verify all five visible feature workflows, fixture cleanup, exclusive mode, pause/resume/stop, report export and recovery.
- [ ] Only then mark Stage A complete.

### Stage B — Android (excluded from current web completion)
- [ ] Native foreground service/session notification controls.
- [ ] Native test instrumentation.
- [ ] Real-device tests for notification delivery, exact alarms, Strong alarm, vibration and background/closed-app behaviour.
- [ ] **Never build an APK unless the user explicitly approves at that time.**

## Release boundaries
- No APK builds without explicit current approval.
- No merge to `main`.
- No production deployment, publishing or release without explicit permission.
- No production behaviour changes solely to satisfy NDD tests.
- Continue only on `setup/development-workspaces`.

## Links
- Repository: https://github.com/Samuel2008-lang/daily-nova-glow
- Branch: https://github.com/Samuel2008-lang/daily-nova-glow/tree/setup/development-workspaces
- AI handoff: https://github.com/Samuel2008-lang/daily-nova-glow/blob/setup/development-workspaces/AI_HANDOFF.md
- NDD plan: https://github.com/Samuel2008-lang/daily-nova-glow/blob/setup/development-workspaces/docs/NDD_IMPLEMENTATION_PLAN.md



## Latest NDD repair pass (2026-12-17)
Current code changes are on `setup/development-workspaces`; the most recent code commit before this status update is `d262576685414bfd7b0f1fd92172a2f0024aeeea`.

- The five visible NDD feature workflows now explicitly navigate back to Diagnostics from each workflow's `finally` cleanup, before the controller publishes the result. This removes reliance on a route callback owned by a hidden host as the only return path; the controller callback remains a fallback.
- The NDD Tasks workflow and its browser regression tests now select the visible **In 1 hour** preset before saving. This makes the test's future-time requirement explicit rather than depending on the editor's mount-time default.
- The Continuous → Step-by-step `aria-pressed` regression assertion remains in place.
- The previous full CI logs were retrieved and inspected. They confirm NDD progress UI did not reliably refresh after the first feature workflow, Tasks creation did not reliably produce a visible card, and a separate onboarding overlay intercepted a voice-disclosure test.
- These latest changes have **not yet been verified by a completed full CI run**. Do not mark Stage A complete. Re-run the full CI and inspect the exact new failures before further edits.

Required methodology remains **CDD, CDD and BDD**. No APK, merge to `main`, or production release was made.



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


## Latest continuation — midnight rollover and runner availability (2026-12-17)
Current code head: `a9a487410cd5c3d6c606083baeb2529da157c628` on `setup/development-workspaces`.

- NDD's Tasks workflow now checks the saved NDD fixture's due date and opens the matching visible Today/Upcoming tab before asserting the reminder card. This addresses the confirmed midnight rollover in the previous CI: the **In 1 hour** preset can cross into tomorrow, so Today was the wrong list.
- NDD Tasks browser coverage now selects the correct bucket after save and after restoring a completed reminder.
- The general Tasks UI creation test now selects Today or Upcoming from the saved synthetic task's due date.
- These are code/test repairs, **not verified passes**. The last detailed CI run (#49934839575) predates these changes and reported 49 passed, 12 failed, 1 flaky. The new CI run #49948286432 and preview run #49948286448 never received a GitHub runner (`runner_id: 0`, no steps); they provide no build/test result and do not update the preview.

Stage A remains **BLOCKED / NOT VERIFIED**. Next: resolve the GitHub Actions runner-assignment blocker or run the current branch in a functioning local/remote runner; inspect all test outcomes and preview before acceptance. Preserve **CDD, CDD and BDD**. No APK, merge to `main`, or production release.



## Confirmed current blocker — GitHub Actions billing restriction (2026-12-17)
The user supplied the exact annotation from the latest failed Daily Nova CI job:

> The job was not started because recent account payments have failed or your spending limit needs to be increased. Please check the 'Billing & plans' section in your settings.

This confirms the current workflow block is an **account billing/spending restriction**, not a Daily Nova code failure and not an unexplained runner outage.

Affected push runs on commit `a81f054cf3a604da60fa8ef10e1684ddb1102dcb`:
- Daily Nova CI #49948369689, job #153953724321.
- Cloudflare Pages Preview #49948369696, job #153953719851.

Both jobs were never assigned a runner (`runner_id: 0`), had no execution steps, and recorded 0 ms billable runner time. The job annotation gives the reason: recent account payments failed **or** the Actions spending limit needs to be increased. The available evidence does not distinguish which of those account conditions applies.

**Next action:** account owner checks GitHub Settings → Billing & plans for payment status and Actions usage/spending limits. Do not increase a limit, add/replace a payment method, or authorize a charge without an explicit informed decision. Do not share payment-card/bank details in chat. After the account restriction is resolved, rerun CI and preview workflows; only runner-backed results can verify the code repairs.

Stage A remains **BLOCKED / NOT VERIFIED**. The latest detailed runner-backed test result is still #49934839575 (49 passed, 12 failed, 1 flaky), which predates later repairs. No APK, merge to `main`, or production release. Preserve **CDD, CDD and BDD**.


## Guided NDD testing implementation (2026-12-18)

Added `src/lib/ndd/guided-checks.ts` with 20 guided checks covering Tasks, Habits, Notes, Diary, Journal, voice input/formatting/corrections and unified search. Added a persistent in-app guided prompt overlay in `src/App.tsx`. The prompt names the current screen, provides numbered instructions and expected outcome, and collects It worked / It didn't work / Can't complete plus optional short feedback. The user remains in the web preview; no browser notification permission is requested automatically.

Historical checkpoint superseded on 2026-12-19: the complete user-supplied Parts 1–6 catalog is now integrated, with 231 entries. See docs/NDD_COMPLETE_TEST_CATALOG.md for the current catalogue and boundaries.

Historical verification note superseded. Latest full-catalog CI and Cloudflare preview workflows have been triggered; inspect their current run status before claiming verification. Stage A remains BLOCKED / NOT VERIFIED until the latest runs pass and the preview is manually inspected.


## 2026-12-19 — Stage A Part 6 word-count checks

Added two automated visible NDD workflows: `WEB-DIARY-WORDCOUNT-001` and `WEB-JOURNAL-WORDCOUNT-001`. Each checks an initial zero count and verifies that a synthetic four-word entry remains four words when separated by repeated spaces, a blank line and a tab. The tests inspect the visible stats value and matching NDD-only saved record, then clean the fixture in `finally`. Stable `data-testid` selectors were added to the two visible word-count values.

Historical 29-entry checkpoint superseded by the 231-entry catalog recorded below. The current full-catalog verification status is recorded in the latest section.


## 2026-12-19 — Full NDD checklist added

The complete user-supplied Parts 1–6 checklist is now wired into the NDD runner and documented in `docs/NDD_COMPLETE_TEST_CATALOG.md`. The catalogue contains 231 entries: 7 automated web checks, 20 existing guided checks, 193 additional guided checks covering the NDD/session/navigation/feature/report/isolation work, Stage 5A voice verification, execution methodology and Stage A acceptance gates, plus 11 Android-only checks. The 11 Android checks return `NEEDS_DEVICE_TEST` in browser preview. Part 3 feature suites remain separate/deferred and are not claimed as Stage A coverage.

The full-catalog Playwright runner regression was expanded to exercise every guided prompt and validate the report catalogue. CI verification is pending. Guided confirmations are user-reported, not independent browser proof. Stage A remains BLOCKED / NOT VERIFIED until all required CI jobs pass and the latest preview is manually inspected. No APK, main-branch update, merge or production release. Preserve **CDD, CDD and BDD**.

## 2026-12-19 — Staged NDD execution and Phase 1 focus

The user approved a sequential testing plan for the 231-entry NDD catalogue: 7 automated visible web checks, 20 original guided checks, 193 additional guided checks, and 11 Android-only checks. The current runner is scoped to Phase 1 only. Later phases remain catalogued but locked; they must not be silently run or counted in Phase 1 progress.

Latest pre-change verification on commit `5fbefb9aef96b4295c60029d80ab8e823c8cba99`:
- Daily Nova Web CI #50434492964: success.
- Cloudflare Pages Preview #50434486386: success.
- Daily Nova CI #50434492947: failure. The browser job completed 53 tests and reported 9 failures. Desktop/mobile NDD runner/recovery failures were caused by stale assertions expecting 29 or 231 tests rather than the newly approved Phase 1 scope; the mobile-only Quotes route smoke check also failed and remains a separate item to inspect. Do not treat the successful web-only workflow as full CI acceptance.

This change updates the NDD UI, session metadata, Phase 1 Playwright runner, recovery/smoke expectations, and NDD documentation. Verification for this staged implementation is pending new runner-backed CI and preview review. Stage A remains **BLOCKED / NOT VERIFIED** until required checks pass and the latest preview is manually inspected. No APK, merge to `main`, or production release. Preserve **CDD, CDD and BDD**.

## 2026-12-19 — Phase 1 progress-display repair

The staged NDD UI and runner are on `setup/development-workspaces`, commit `571fa249ec1712cd1355aa61b2d43bb256d4ccb6`. The latest full CI run #50435570335 failed in browser tests: 54 passed and 8 failed. The failures all involved the diagnostics progress text not showing the expected `1/7 tests recorded` after the first automated workflow. The separate web-only CI #50435570368 and Cloudflare Preview #50435566102 succeeded on the same commit. The first result was persisted in the NDD session, but the UI's Phase 1 result filter did not render it correctly.

Repair in progress: Phase 1 recognition now also checks the actual Phase 1 test IDs in persisted results/current test, not only the optional suite metadata. Progress is based on the filtered Phase 1 result count. The Playwright regression now separately asserts that the first Habit result was persisted before checking the visible counter. Recovery test coverage also verifies the first persisted result ID.

The 231-entry catalogue remains grouped as 7 automated visible web checks, 20 original guided checks, 193 additional guided checks, and 11 Android-only checks. Only Phase 1 is active. Later phases remain deferred until the preceding phase is accepted. Stage A remains **BLOCKED / NOT VERIFIED** pending runner-backed CI and latest preview inspection. No APK, merge to `main`, or production release. Preserve **CDD, CDD and BDD**.

### 2026-12-19 — Phase 1 progress rendering follow-up
- The NDD Phase 1 progress indicator now uses the persisted Phase 1 session cursor as a lower bound alongside the count of Phase 1 result records, capped at the seven-test suite size. Result rows remain filtered by the Phase 1 test IDs.
- The progress element exposes the stable `ndd-progress` test hook and polite live-region announcement. Playwright runner and recovery assertions now target that hook instead of relying on an unscoped text locator.
- This is a regression repair, not a verification pass. Phase 1 remains blocked until the latest full CI run passes and the matching Cloudflare preview is inspected. No user testing is requested yet.


## 2026-12-19 — NDD diagnostics lifecycle repair (verification pending)

The previous route adjustment (commit `f0dbf0138488d7858f205d0a0d558d58156d4587`) did not fix the CI regression. Full CI run #50441492423 still failed 8 browser cases (four NDD scenarios in desktop Chromium and mobile Chromium). The failure remained that the visible diagnostics progress element `[data-testid="ndd-progress"]` was absent after returning from the first visible feature workflow, even though the test had already confirmed that the NDD session stored `nextTestIndex: 1` and result ID `WEB-HABITS-UI-001`. Cloudflare preview workflow #50441492401 succeeded on that earlier commit, but that does not validate the NDD route lifecycle.

Inspection found that the app was switching between two separate `DeveloperDiagnostics` component instances: a hidden host instance on sandbox routes and a route-owned visible instance on the diagnostics route. That split lifecycle can detach the active runner's UI and callbacks during route transitions. The latest development-branch change keeps one `DeveloperDiagnostics` instance mounted across all `/__developer/*` routes, hiding it only while a feature sandbox is visible; the explicit diagnostics route no longer creates a second instance. This is the targeted lifecycle correction, not yet a proven fix.

Latest change commit: `2f0f5bfa78767fb32bd274ddc1dff6a6a25f8232` on `setup/development-workspaces`. Next: inspect the new CI run and verify the four failing scenarios on desktop and mobile, then the remaining CI jobs and matching Cloudflare preview. Do not weaken tests. NDD Stage A remains **BLOCKED / NOT VERIFIED** until the full checks pass and the preview is inspected. No change to `main`, no APK, no merge, and no production release. Preserve **CDD, CDD and BDD**.


## 2026-12-19 — Follow-up CI failure investigation (no verified fix yet)

Latest workflows on branch `setup/development-workspaces`, head `8f12018d100db3b570d1b821836b9b5ba5550865`:
- Full CI #50479717793: **failure**. Browser smoke tests: 54 passed, 8 failed.
- Full CI #50479712585: **failure**. Browser smoke tests: 54 passed, 8 failed.
- Web-only CI #50479717858: **success**.
- Cloudflare Pages Preview #50479712571: **success**.

Both failing CI jobs fail at the same assertion: Playwright cannot find `getByTestId("ndd-progress")` after the visible feature workflow returns to `/__developer/diagnostics`. This affects the Phase 1 runner, paused-session recovery, reload recovery and manual-runner smoke coverage, on desktop Chromium and mobile Chromium. It is not a dependency install, lint, TypeScript, build, Cloudflare, billing or runner-quota failure. The browser test stage is the failing stage; subsequent stages are skipped.

The previous App.tsx adjustment (commit `2f0f5bfa78767fb32bd274ddc1dff6a6a25f8232`) kept one lazy-loaded `DeveloperDiagnostics` component in `NddDiagnosticsHost` and changed the explicit diagnostics route to render null. This did not resolve the failure. Source review confirms the host is outside `<Routes>` but inside `BrowserRouter`, uses a separate `Suspense fallback={null}`, and currently returns null whenever the pathname is not under `/__developer/`. The diagnostics component contains the `ndd-progress` element in its normal render output. Therefore the current evidence narrows the issue to route/host visibility or lazy-component rendering after navigation; it does **not** yet prove which mechanism is responsible. Do not repeat the prior lifecycle change or weaken tests.

No new application-code change was made during this investigation. The run has no uploaded workflow artifacts, so there is no Playwright trace/screenshot artifact to inspect from these runs. Next investigation should add failure-only Playwright trace/screenshot/DOM diagnostics as CI artifacts (without recording personal app data), and/or add focused browser assertions for pathname, host presence, lazy boundary state and the rendered diagnostics heading immediately after return navigation. Then isolate the actual condition preventing the host from displaying before implementing a fix.

NDD Phase 1 remains **BLOCKED / NOT VERIFIED**. No merge, no main-branch change, no APK, no production release. Preserve **CDD, CDD and BDD**.


## 2026-12-19 — Playwright failure-artifact capture added (verification pending)

Follow-up on the CI investigation:
- The latest branch head before this workflow-only change was `ae402ccc21204e284e25d949e38ea1b9fd9e3113`. Web-only CI #50480349124 passed and Cloudflare Pages Preview #50480346110 passed on that head.
- Full CI #50480349207 was running at the time of inspection; a second full CI #50480346068 was also in progress. The prior completed full CI on the same head (#50480341175) was cancelled by the subsequent push, so no new NDD pass was established.
- Inspecting the full CI log confirmed Playwright already creates `trace.zip` attachments for failed tests (configured as `trace: "retain-on-failure"` in `playwright.config.ts`). The missing piece was workflow artifact upload: CI printed the trace paths but did not preserve them as downloadable Actions artifacts.
- Workflow-only commit `39a14292f4c536139e949f10b848410b7321b0f2` adds a failure-only `actions/upload-artifact@v4` step for `test-results/`, with a three-day retention period and warning (not another failure) if no files exist. This is diagnostic plumbing only; it does not change app behavior, test expectations, or test data.

Next: allow the workflow triggered by this commit to finish; inspect its result and, if browser tests fail, download and inspect the Playwright trace artifact before changing application code. Root cause is still unproven. NDD Phase 1 remains **BLOCKED / NOT VERIFIED**. No merge, no main-branch change, no APK, no production release. Preserve **CDD, CDD and BDD**.


## 2026-12-19 — Latest NDD CI diagnosis: browser recovery passes; two unit-test contract mismatches remain

Latest development head: `cccf4c85b8b85f93c14bb7655b10b0a00e831be5`.

Verified workflow results on this head:
- Full CI #50482558354: **failure**.
- Full CI #50482554961: **failure**.
- In both full runs, dependency installation succeeded and the browser smoke-test step succeeded. The unit-test step then failed; later FSIE package, lint and web-build steps were skipped because the job stops after the unit-test failure.
- Web-only CI #50482558349: **success**.
- Cloudflare Pages Preview #50482554956: **success**.

The previously failing paused-NDD-navigation browser scenario is no longer the reported failure: the complete browser smoke-test step passed on this head. The revised test now navigates between permitted NDD developer routes while the exclusive-mode guard is active, instead of expecting navigation out to Home. This is consistent with the intended NDD lock behavior.

The current full-CI blocker is two unit tests in the NDD test suite (151 passed, 2 failed; 153 total):
1. `src/lib/ndd/report.test.ts`, “caps report history and excludes event detail text”: the test creates 120 results and expects only 100, but `buildNddReport` currently retains the latest 250 (`slice(-250)`). The test fixture does not exceed the implemented 250-item limit, so it does not actually test that cap. The implementation and test expectation are inconsistent; decide the intended report cap, then align the implementation and test with that product/privacy requirement. Do not simply change the expected value without deciding the intended limit.
2. `src/lib/ndd/session-store.test.ts`, “exclusive mode is active only while a session is executing”: the test calls `createNddSession()` and immediately asks `isNddExclusiveModeActive()` to return true, but does not save the new session. The predicate reads the persisted session from localStorage; a newly created in-memory session is not visible to it until `saveNddSession()` is called. The test setup therefore does not match the predicate's persistence-based contract. Confirm the intended lifecycle, then either save the session in the test before checking or deliberately redesign the API if creation itself is meant to activate exclusive mode.

These are distinct from the earlier real Habits runtime defect (`calculateStreak` call corrected to imported `calculateHabitStreak`) and from the earlier Playwright expectation mismatch. The latest browser smoke step passing provides evidence that those two earlier issues are no longer blocking that step, but the full CI is still **not green**.

Next: resolve the two unit-test contract mismatches based on explicit product intent, rerun full CI, and then inspect the deployed Cloudflare preview in a real browser. NDD Phase 1 acceptance remains **BLOCKED / NOT VERIFIED** until full CI and the preview review pass. Android-only checks remain separate and not started. No changes to `main`, no merge, no APK, and no production release.


## 2026-12-19 — NDD unit-test contract and isolation repair (verification pending)

On development branch `setup/development-workspaces`:
- Kept the diagnostic report result cap at 250 and introduced the exported `MAX_REPORT_RESULTS` constant. The report test now generates 270 results, checks the retained count is 250, and verifies the oldest 20 are the ones omitted.
- Corrected the exclusive-mode lifecycle test: an unsaved in-memory draft does not lock navigation; saving the `preparing` session activates the persisted route guard; saving `paused` deactivates it; `running` activates it; and `completed` deactivates it.
- Added a report privacy sentinel assertion to ensure arbitrary private session fields and event detail text are not exported.
- Added a storage-isolation regression test that seeds synthetic records under representative production Habits, Tasks, Notes, Diary and Journal keys, exercises NDD session/reminder-sandbox operations, and asserts those production-key values remain unchanged.
- Session schema versioning was already present (`schemaVersion: 1` plus loader validation); no duplicate implementation was added.

These are code/test changes only. Full CI, lint, FSIE and build verification are pending. The storage test covers the listed operations and seeded keys; it is not a formal proof that every possible NDD code path is incapable of accessing production storage. NDD Stage A remains BLOCKED / NOT VERIFIED until runner-backed full CI and preview review pass. Android checks remain separate. No changes to `main`, no merge, no APK, and no production release.


## 2026-12-19 — NDD unit-test contract and isolation repair (verified)

The changes described in the preceding “verification pending” entry are now verified on commit `b94c0f1ed85a4caaa3f66be6e6b64ceb55a9c471`:
- Full CI run `50485283480`: success.
- Second full CI run `50485280230`: success. Its job steps confirm dependency installation, browser smoke tests, unit tests, standalone FSIE package build, ESLint, web build and build artifact upload all succeeded.
- Web-only CI run `50485283431`: success.
- Cloudflare Pages Preview workflow `50485280206`: success.

All four workflows checked out the same development commit. The report cap, persisted-session lifecycle test, report privacy sentinel, and representative storage-isolation regression test therefore pass in the runner-backed suite. The storage test remains scoped to its listed synthetic keys and operations; it is not a proof covering every possible code path. Workflow success is not equivalent to hands-on Android verification or complete NDD acceptance. NDD Stage A still requires the separate real preview review/acceptance; Android-only checks remain not started. No merge to `main`, APK release, or production deployment was performed as part of this verification.


## 2026-12-19 — Engineering Stage 5A source audit reopened

The user asked to return to Engineering Stage 5 Part A (voice/speech), inspect completion, and present its testing plan for review before adding or activating anything in NDD. This audit is separate from NDD Stage A (web-preview acceptance).

Audit baseline: branch `setup/development-workspaces`, head `dc6a63bb60af0bfa1de61b80b6e4766420f983c8`. The latest four workflows on that head (Daily Nova CI push and PR, Daily Nova Web CI PR, and Cloudflare Pages Preview) completed successfully. Those are general project/CI gates, not proof of voice recognition quality or Stage 5A acceptance.

Confirmed implemented:
- Native Capacitor speech-recognition path and browser Web Speech path, selected by platform; user-initiated start/stop and error handling are present.
- First-use speech-processing disclosure before recognition/permission; explicit acceptance is stored locally; decline blocks recognition.
- Device/browser locale is used with a safe `en-US` fallback.
- FSIE is a standalone deterministic text-processing package; it does not capture audio, call a network service, or load a speech model.
- Spoken formatting, explicit local correction mappings, IndexedDB/localStorage correction persistence, and a conservative correction-learning gate have unit tests.
- Speech insertion at the captured caret/selection is wired into Notes, Diary, Journal and Habits. Quick Capture also uses speech recognition.
- No user-facing voice-engine settings, model selector, or shared speech-model training pipeline is present, consistent with owner decisions.

Confirmed gaps/limitations requiring resolution or explicit acceptance before Stage 5A can be called complete:
1. The production hook calls `processSpeechText` from `packages/fsie`. The separate `src/lib/speech-format.ts` contains a different formatter and its tests do not prove the production FSIE path. FSIE currently converts words such as `comma` and `period` with broad regular expressions. That conflicts with the architecture requirement to preserve ordinary literal uses when command intent is ambiguous. Align the production formatter and tests; do not treat the duplicate formatter tests as production proof.
2. Correction learning is intentionally conservative (empty editor, one emitted segment, matching word count and a stable word anchor), but the hook still compares the whole saved editor text to the transcript rather than learning from an exact tracked insertion range. The architecture explicitly records this as a limitation. Test the safe skip cases and decide whether exact-range learning is required for Stage 5A acceptance; do not loosen the current gate.
3. The app has unit coverage for consent, formatting, correction extraction, insertion and learning gates, but no dedicated end-to-end suite proving real microphone capture/transcription and accuracy across providers/devices. Device-level accuracy and provider behaviour remain unverified.
4. Recognition-provider/device accuracy benchmarking is not complete. The approved default remains the device/OS service on native and browser Web Speech on web. Neither route is guaranteed offline or identical across devices.

Intentionally deferred/not a Stage 5A blocker under current owner decisions:
- No optional offline model has been selected or integrated. Any optional-model install/remove checks are not applicable until such a model exists; never mark them PASS merely because the feature is absent.
- No paid/credit-based online provider, hosted service, automatic fallback, or speech-model training pipeline is approved.
- A future ForgeX speech model is separate research, not a Daily Nova Stage 5A deliverable.
- Voice output and global voice commands are not part of the approved Stage 5A voice-to-text scope.

NDD catalogue boundary: the repository already contains 49 Stage 5A entries (`VOI-001`–`VOI-049`) in `src/lib/ndd/extended-checks.ts` and documents them in `docs/NDD_COMPLETE_TEST_CATALOG.md`. They are part of the deferred guided catalogue, not the active seven-check NDD Phase 1. Do not duplicate or activate them until the owner reviews and approves the Stage 5A test plan. The optional-model and offline expectations in that catalogue must be reconciled with the current device/browser-default decision before execution.

Next: present a focused Stage 5A test plan to the owner. After approval, repair any agreed production-path gaps, run Stage 5A tests separately, report PASS/FAIL/NOT TESTED/NOT APPLICABLE with evidence, then update the existing VOI catalogue (not duplicate it) only with approval. No code change, NDD catalogue change, main-branch change, APK, merge or release was made during this audit.


## 2026-12-19 — Stage 5A NDD runner setup (verification pending)

Engineering Stage 5A's implementation follow-up repairs are present in the development branch (including the production FSIE formatter, exact insertion-range tracking and correction-learning boundary work). The earlier source-audit gap list above is superseded by those later implementation changes; acceptance still requires actual microphone/provider testing.

NDD changes through commit `38b4cc2d6e6b1e416acfe9edde690a86da31b799`:
- Added a dedicated **Engineering Stage 5A — Voice and speech** runner phase using the existing `VOI-001`–`VOI-049` entries. No duplicate VOI catalogue was created.
- The runner sequence is seven automated visible web checks first. Stage 5A unlocks only when all seven Phase 1 checks pass.
- Step-by-step mode runs one test and waits for Next. Continuous mode advances automatically but pauses at each guided prompt until the user records PASS, FAIL or SKIPPED.
- Phase 1 results are carried forward into the Stage 5A session, so one exported report contains both phases.
- 45 VOI checks require user observation. `VOI-036`, `VOI-040`, `VOI-041` and `VOI-042` automatically record `SKIPPED` with `NOT_APPLICABLE_BY_DESIGN`: raw transcripts are not exposed in the normal UI, offline recognition is not guaranteed, and no optional offline model is selected or integrated.
- Seven older generic `GUIDE-VOICE-*` prompts are excluded from the remaining original guided phase to avoid duplicating the dedicated VOI suite. The remaining counts are 13 original non-voice guided checks and 144 additional non-voice guided checks.
- The NDD catalogue now reports 224 unique scheduled entries: 7 automated web + 49 Stage 5A voice + 13 original non-voice guided + 144 additional non-voice guided + 11 Android-only. The 49 VOI checks are reclassified from the existing extended catalogue, not counted twice.
- The other general guided phases remain catalogued but are not enabled by this focused Stage 5A setup. Android-only checks remain device-only.

Verification boundary:
- The earlier Stage 5A implementation code commit `683eda0dab3d707c118bbbed76659291a3c15a69` had a successful Full CI push run `50487402946` and Cloudflare preview run `50487402969`.
- Documentation follow-up commit `09a4a296cd8b038a5affc3bf68d07ec2132b4b9e` had Cloudflare preview success `50487791542`. Its Full CI run `50487791600` failed at the Quotes-page browser accessibility smoke check (61 passed, 1 failed); the failure log identified the toast close button's missing accessible name and toast-list markup. The failed-job retry was cancelled by a later push.
- The NDD runner changes listed above have not yet completed their own CI/build/browser verification. Do not call the NDD setup ready for user testing until the latest branch workflows pass and the matching development preview is inspected.
- This is still a web-preview test setup. It does not verify Android native SpeechRecognizer behaviour. No APK has been built or approved.
- No changes to `main`, no merge, no production deployment, and no release.

Next: verify the latest development-branch CI and Cloudflare preview; fix any reproducible NDD setup failures without weakening tests; then provide the user with the preview and a guided Stage 5A test sequence. Record manual outcomes only from the user's actual observations.

Follow-up documentation commit `80ee6434758b3900b27a0791298a70f75bfcc43b` clarifies the 45 user-guided / 4 not-applicable Stage 5A split and explicitly separates browser recognition verification from native Android SpeechRecognizer verification. The NDD catalogue documents 224 unique scheduled entries after excluding the seven superseded generic voice prompts; the 49 VOI checks are counted once.

## 2026-12-19 — NDD browser-regression alignment

Updated the NDD browser regression tests to match the staged runner UI introduced for Stage 5A:
- `tests/e2e/app-smoke.pw.ts` and `tests/e2e/ndd-recovery.pw.ts` now start the seven-check Phase 1 suite using its current `Start Phase 1 checks` control (instead of the retired generic `Start tests` label).
- `tests/e2e/ndd-recovery.pw.ts` and `tests/e2e/ndd-runner.pw.ts` now assert the actual session-state text (`paused`, `running`, `completed`) rendered in the progress line, rather than expecting obsolete `Session ...` phrases.
- The previous CI run showed 56 browser tests passing and 8 failing because those old test selectors/labels no longer matched the staged runner. The dedicated Stage 5A unlock/prompt test passed in both desktop Chromium and mobile Chromium.
- Latest code/test commit: `8674647eb18cc9ca0219dac2b695caa2da6b5cec`.
- Cloudflare Pages preview deployment for that commit succeeded (run `50548826610`). The Web CI build also succeeded (run `50548829851`).
- Full browser regression CI is still running as of this note (runs `50548826640` push and `50548829867` pull request); do not describe the full suite as green until it finishes.
- The current preview can be used for supervised Phase 1/Stage 5A acceptance testing while that broader regression run completes, but automated regression verification remains pending.
- No production branch changes, merge, APK build, production deployment or release. Android-native microphone acceptance remains separate and unverified.



## 2026-12-19 — Full browser regression root-cause repairs (verification pending)

Inspected the full CI Playwright failure logs and downloaded the failure-artifact ZIP. Confirmed three root causes, each reproduced in desktop and mobile Chromium:
- NDD Tasks sandbox routes were still mounting the normal-app Daily Reset full-screen modal through AppChrome. The modal backdrop intercepted clicks on reminder controls. AppChrome now omits Daily Reset on /__developer/* routes while preserving the navigation needed by the paused-session flow. A browser assertion verifies the sandbox has no modal dialog.
- Reload recovery was functioning and persisted the interrupted state, but the test searched for obsolete text (Session interrupted). The UI's canonical state is rendered in ndd-progress; the test now asserts interrupted and preserved 1/7 progress there.
- The Phase 1 runner completed all seven checks, but its test used a broad getByText(/completed/i) locator that matched both the progress line and a result description. The assertion now scopes to ndd-progress.

Also made the normal Tasks and app-smoke browser tests deterministic by setting the time-based Daily Reset dismissal in their isolated test profiles. This prevents a real evening-only modal from intermittently covering unrelated test actions; it does not change user-facing production behavior.

The latest full CI on the previous head (5a46e13f3d79cda98a5c7c18ba6ce7b48f3f4220) showed 57 passed, 6 failed and 1 flaky. The 6 failures were these three test cases on desktop and mobile. The Tasks workflow test had one flaky first attempt because the same Daily Reset modal intercepted its delete action; its retry passed.

The fixes are committed only to setup/development-workspaces. Full CI, web CI, Cloudflare preview and runner build verification are pending for the new commit. Do not call regression green until the new full CI completes successfully. No changes to main, no merge, no APK, no production deployment or release.


## 2026-12-20 — Full browser regression verified; NDD pacing adjusted

- Commit `5b6919eb04c98be7b686f906e10e343829bc0adb` passed all four runner-backed workflows: Full CI push `50550211292`, Full CI pull request `50550215730`, Web CI `50550215842`, and Cloudflare Pages preview deployment `50550211354`. Job-level steps confirm browser smoke tests, unit tests, FSIE build, ESLint, web build, and preview deployment all succeeded.
- The matching preview is `https://setup-development-workspaces.daily-nova-glow.pages.dev/__developer/diagnostics`.
- Follow-up commit `0fdc96069a9d60c230b413b86e85e2736318a382` slows the shared visible NDD UI driver for both Step-by-step and Continuous execution: 70 ms between typed characters, 450 ms after visible button clicks, and 500 ms after navigation. This replaces the previous 28 ms typing interval and 180 ms click wait so the simulated interactions are easier to observe. This pacing change is committed but its own CI and preview deployment are pending.
- Stage 5A remains the existing 49-check voice suite: 45 user-guided observations and four approved NOT_APPLICABLE_BY_DESIGN checks (VOI-036, VOI-040, VOI-041, VOI-042). The complete check-by-check scope is in `docs/NDD_COMPLETE_TEST_CATALOG.md`; do not duplicate these IDs or add a second voice catalogue.
- Stage 5A is not complete until the user runs and records the 45 guided checks, reviews the four design exclusions, and inspects the resulting report. Browser CI does not verify real microphone/provider quality or native Android SpeechRecognizer behaviour. Android-only checks remain separate and device-only.
- No changes to `main`, no merge, no APK build, no production deployment or release.


## 2026-12-20 — Stage 5A NDD readiness and paced interaction follow-up

- Confirmed the dedicated NDD Stage 5A suite is already wired in `src/pages/DeveloperDiagnostics.tsx`: it selects all 49 `VOI-001`–`VOI-049` definitions from `extendedGuidedNddTests`, unlocks only after all seven Phase 1 checks pass, and records Phase 1 plus Stage 5A in the same NDD session. The existing `docs/NDD_COMPLETE_TEST_CATALOG.md` documents the complete 49-check scope (45 guided observations and four not-applicable-by-design checks); no duplicate suite was added.
- Latest full CI for pacing commit `dfb6cceef334507c007b639dcf48a0e8902c8da6` exposed two regression areas: the Tasks smoke test assumed a restored reminder always returns to Today, and Phase 1 did not unlock Stage 5A because its seven-check run did not achieve seven PASS outcomes. The first issue is corrected by resolving the reminder's actual Today/Upcoming bucket after re-enabling it.
- Applied the same observable pacing to every shared visible action helper in `src/lib/ndd/ui-driver.ts`: both standard input and contenteditable typing now use 70 ms per character; both selector clicks and button-text clicks now wait 450 ms; navigation waits 500 ms. Thus Step-by-step and Continuous use the same slower visible interaction pacing.
- These follow-up changes are committed on `setup/development-workspaces`; fresh full CI and preview verification are pending. Do not start user interactive Stage 5A acceptance until Phase 1 produces seven PASS results and the latest preview has been inspected.
- No changes to `main`, no merge, no APK build, no production deployment or release.


## 2026-12-21 — Live speech transcript implementation (verification pending)

- Added an interim-transcript callback to the shared native and browser speech hook.
- Browser recognition rebuilds the current interim segment from each recognition event while retaining each final result once; successive interim snapshots are not appended as new words.
- Native partial results are surfaced immediately as the provider supplies them.
- Notes, Diary, Journal and Habits render live transcript text into the editor using the captured initial value and caret/selection range. Final transcription replaces provisional text at that same range instead of appending a duplicate copy.
- This is an initial live-transcription increment only. Stop/processing feedback, focused-field routing and the Diary/Journal/Notes microphone repositioning have now been added in the current repair increment; CI/preview verification is pending. App-level noise suppression is not exposed by the current browser/native recognition APIs and remains provider/device-dependent. Distant-speech quality requires physical-device testing and cannot be guaranteed.
- Automated verification and preview deployment are pending. Do not claim Stage 5A acceptance until tests/builds and deployment complete. No production branch change, merge, APK, production deployment or release.


## 2026-12-21 — NDD Phase 1 Tasks check stabilization
- Increased `WEB-TASKS-UI-001` from a 20-second to a 45-second overall timeout. Its visible workflow contains several individually bounded waits, so the prior overall limit could expire before the test completed.
- Added early evidence after the synthetic reminder is confirmed in NDD-only storage, so a later UI-stage failure retains useful diagnostic context.
- This is a test-runner robustness change, not a relaxation of pass criteria. Stage 5A remains locked until all seven Phase 1 checks genuinely pass.
- Change committed on `setup/development-workspaces`; production `main` was not modified. CI and preview verification are pending.


## 2026-12-21 — Reminder editor build-error repair (verification pending)

- Fixed the malformed newline string in `src/components/ReminderEditor.tsx` that caused Vite/esbuild to fail at line 196 (`Unterminated string literal`). The title extraction now splits on the escaped newline sequence.
- The failing Web CI log identified this compile-time syntax error; dependency installation completed. The full CI run was still running browser smoke tests at the time of inspection.
- This repair is committed to `setup/development-workspaces` only. Fresh full CI, web build, and Cloudflare preview deployment must pass before sharing the preview as current or declaring the web build ready. Stage 5A manual microphone/provider acceptance and native Android checks remain outstanding. No `main` changes, merge, APK build, production deployment, or release.


## 2026-12-21 — Full CI test failure repair

- The earlier full CI runs were not merely cancelled: the latest completed full CI run failed at `npm test` after 161 passing tests and one failing speech reconciliation test. The overlap assertion exposed that whitespace tokenization in `reconcileSpeechTranscript` used an over-escaped regex, so a shared word boundary was duplicated.
- Corrected the whitespace regex in `src/lib/speech-insertion.ts` for both normalization and token splitting. Fix commit: `c81e3f98f39417e41668114b874deadca16fb1df`.
- Browser smoke tests passed on the failed run; unit tests stopped the remaining FSIE/lint/build steps. Fresh full CI and preview checks are required for this fix; do not declare success until they finish.


### 2026-12-21 follow-up: full-CI speech reconciliation
- Fixed the remaining over-escaped whitespace tokenization in `reconcileSpeechTranscript`: finalized and interim phrases are now split on actual whitespace before shared-word overlap detection.
- This addresses the CI case that produced `hello there there how are you` instead of `hello there how are you`.
- Commit: `a52e60d425467c9a5416c241d1161ef4390f4dd5`.
- Verification is pending on the updated branch; do not mark Stage 5A complete until CI and manual acceptance pass.


## 2026-12-21 — Stage 5A voice UX engineering follow-up

Completed the requested engineering follow-ups on `setup/development-workspaces`:
- **Punctuation:** the production FSIE formatter no longer invents a terminal full stop on every dictated phrase or adds one before paragraph breaks. Explicit spoken punctuation commands remain supported, capitalization remains conservative, and ordinary uses of words such as “period”, “comma”, “colon” and “question mark” remain literal when command intent is unclear. FSIE and app formatter expectations were updated.
- **Search voice input:** the unified Search page now has a single microphone beside the search field. It uses the existing speech-recognition hook, inserts at the captured selection, shows processing state, and updates the query from interim recognition without duplicating it.
- **Task memo caret insertion:** VisualMemoEditor reports the current Markdown caret/selection offsets from its contenteditable selection. ReminderEditor captures that range before the microphone takes focus and inserts dictated text at that range, including replacing a selected range. The memo defaults to end insertion until the user selects another position.
- **Focus protection:** Notes, Diary, Journal, Habits and Tasks now snapshot the active destination when recording starts. Later focus changes do not redirect interim or final transcript text into a different field; each field's captured selection is used as well.

Code and test changes are committed to the development branch. Fresh Full CI, Web CI and Cloudflare preview verification for this follow-up is pending; do not call these changes verified until the latest workflows finish successfully. Production `main` was not changed. No APK, merge, production deployment or release was performed.


## 2026-12-21 — Voice recording controls and transcript overlap repair

- Replaced the misleading unchanged microphone glyph with a distinct filled Stop-square icon while recognition is active on Notes, Diary, Journal, Habits, Tasks, and unified Search. The control's accessible label and title now describe the current action.
- Added explicit live recording and processing status text to Notes, Diary, and Journal. Search, Habits and Tasks expose state through the Stop/processing control and accessible labels.
- Browser recognition now reconciles overlapping final result segments as they arrive and reconciles finalized text with the current interim hypothesis for the live preview. This avoids appending the same shared boundary words twice when a provider revises or overlaps segment boundaries.
- Native recognition already replaces the provisional transcript with the latest partial hypothesis rather than appending each partial callback; it therefore does not concatenate repeated interim snapshots. Repeated words emitted inside a single provider hypothesis cannot safely be removed automatically without risking deletion of words the user actually said. Provider-level recognition accuracy remains device/service dependent; the app preserves the provider's words rather than silently rewriting legitimate repetitions.
- Verification for this follow-up is pending. Keep changes on setup/development-workspaces; main remains untouched. No APK, merge, production deployment or release.


Follow-up on 2026-12-21: visible recording/processing status rows were also added to Habits, Tasks and unified Search, so these screens show more than a spinner-only icon. Browser transcript assembly now reconciles overlapping finalized chunks and the live finalized/interim boundary. The latest code includes these additional UI states; fresh workflow verification is running/pending.


## 2026-12-21 — Native speech repetition investigation and snapshot handling

- Confirmed the Android plugin's partialResults handler receives complete recognition hypotheses in `matches`, not incremental text deltas. The native pipeline now makes that contract explicit through `selectLatestSpeechHypothesis`: it takes only the best candidate from the latest callback and replaces the prior snapshot; it never concatenates callback snapshots or alternative candidates.
- Added regression tests proving that successive hypotheses replace earlier snapshots, alternatives are not joined, empty hypotheses are safe, and intentional repeated words/phrases inside a single hypothesis are preserved (for example, “yes yes” and “thank you, thank you”).
- Important limitation: if the Android recognition provider itself returns a single best hypothesis that already repeats a phrase the speaker did not say, the plugin exposes only text candidates here, not word-level timing/audio evidence. Automatically deleting repeated phrases would also delete legitimate repetition. This change prevents app-side callback accumulation but cannot honestly guarantee correction of repetition already present in one provider hypothesis. Further provider-level diagnosis needs a reproducible raw-recognition sample/device trace; do not apply a blanket deduplication filter.
- Changes remain on `setup/development-workspaces`. Production `main` untouched; no APK, merge, production deployment or release.


## 2026-12-21 — Privacy-safe speech recognition diagnostics

- Added development-only recognition diagnostics for native Android and browser speech callbacks. They record only source, callback phase, candidate count, selected transcript character length, whether the hypothesis changed, and a count of adjacent repeated word/phrase patterns.
- Diagnostics are held in a bounded in-memory buffer (maximum 100 events) and written to the development console as metadata only. Transcript text, audio, editor content, identifiers and personal content are never stored or logged. Diagnostics are disabled outside development builds; there is no network or automatic upload path.
- The repetition detector is diagnostic only: it does not alter transcript text. Intentional repetitions remain intact. This lets us identify whether repeated phrase patterns are already present in provider callbacks before considering any corrective strategy.
- Added unit coverage for repeated words, repeated multi-word phrases, separated words, and ordinary unique speech.
- Next investigation: collect a development diagnostic trace for a short controlled utterance and compare whether the repeated pattern is present in the provider candidate or introduced later by UI insertion. Do not infer a provider defect until the event trace demonstrates it.
- CI and preview verification for these changes is pending. Changes remain on `setup/development-workspaces`; production `main` untouched. No APK, merge, production deployment or release.


## 2026-12-21 — In-app speech repetition diagnostics viewer
- Added an NDD panel that displays the last 100 metadata-only recognition events and supports explicit user-initiated metadata export/clear.
- Each event identifies source (Android/browser), phase (partial/final), and stage (provider/formatted/insertion), plus candidate count, character length, repeated adjacent phrase-pattern count, and whether the same stage changed since its prior event.
- The panel is available in the development-mode Cloudflare preview because the preview workflow runs `npm run build:dev`; the NDD routes and panel remain gated to development mode and are absent from production builds.
- Diagnostics remain in memory only. The buffer contains no transcript, audio, editor text, personal content, user identifier, or network upload. The comparison state stores only a numeric fingerprint, not transcript text. Export is manual and contains metadata only.
- The recognizer records metadata at provider output, after FSIE formatting, and at the exact speech insertion payload. If the repeated-pattern count first appears at a later stage, that narrows the responsible layer. If it is already present at provider output, the recognition provider supplied it; the app will not automatically delete it because genuine repetition must be preserved.
- Existing voice/NDD test catalogues were not changed. Stage 5A still requires the user's real-device acceptance checks; browser preview cannot prove Android provider behaviour or microphone quality.
- Latest change set is on `setup/development-workspaces`. Await runner-backed Full CI, Web CI, Cloudflare preview, and preview inspection before declaring this viewer ready for user testing. No APK, merge to `main`, production deployment, or release.


## 2026-12-21 — Browser speech result lifecycle hardening

- Reworked Web Speech API handling to apply only entries at or after `event.resultIndex`, retaining stable earlier segments and replacing changed interim snapshots by result index.
- The live transcript is rebuilt from the ordered provider segments. Final/interim boundaries are no longer reconciled with overlap-removal heuristics, so repeated phrases spoken intentionally across segments are preserved.
- Each recording starts with a fresh segment map; finalization reads one assembled snapshot and remains guarded against duplicate commits.
- Browser recognition callbacks are detached before aborting during hook unmount. Native Android listeners remain per-session listener handles (not global `removeAllListeners`), and late callbacks are ignored after finalization. The Capacitor `start()` result remains unused; partial hypotheses are the sole live/final text source.
- Added unit cases for changed-index updates, interim-to-final replacement, live snapshot replacement, stale-index cleanup, and intentional repeated segments.
- Verification for this commit is pending. CI must pass before the change is treated as verified. Browser CI cannot establish Android-native provider accuracy; real-device acceptance remains required.
- Changes remain on `setup/development-workspaces`; production `main` is untouched. No merge, APK build, production deployment, or release.


## 2026-12-22 — Phase 1 speech-session resilience implementation (verification pending)

- Browser Web Speech recognition now treats unexpected provider `onend` as a recoverable interruption while the user has not pressed Stop. It restarts the same recognition session with bounded exponential backoff; manual Stop, unmount, and fatal permission/audio-capture errors prevent restart and finalize once.
- Android Capacitor recognition now treats an unexpected `listeningState: stopped` as a session boundary rather than immediately ending the user's dictation. It retains the latest complete hypothesis for that segment, starts a fresh recognition session, and combines session segments in order. Manual Stop/unmount cancels pending restarts. No automatic word/phrase deduplication is applied, so intentional repetitions are preserved.
- Added a shared bounded restart-backoff helper and unit tests. Existing indexed browser result snapshots, interim replacement, captured caret/selection insertion, and privacy-safe metadata diagnostics are retained.
- This is an initial Phase 1 implementation, not yet accepted as fixed. Full CI, Web CI, Cloudflare preview, and a real-device S20 Ultra Android microphone test are still required. In particular, verify that Android plugin stopped events reliably delimit a complete speech segment and that a pause resumes without duplicate or lost words.
- All changes remain on `setup/development-workspaces`. Production `main` remains untouched; no merge, APK build, production deployment, or release.


### 2026-12-22 — Phase 1 CI failure correction
- Inspected Full CI browser smoke-test logs: 62 checks passed; the browser speech permission-denial test failed in Chromium and mobile Chromium because the UI toast title no longer matched the expected accessible message (`Microphone denied`).
- Restored the explicit `Microphone denied` title for permission/service denial while keeping `Microphone unavailable` for audio-capture failures.
- Removed restart-attempt resets on provider `started` events in browser and Android flows so repeated short-lived sessions cannot continually reset the bounded retry counter.
- Latest correction is on `setup/development-workspaces`; verification of this exact commit is pending. Android device behaviour still requires manual S20 Ultra testing.

- Retry budget is reset only after a non-empty speech hypothesis is received, not merely because the provider reports `started`; this bounds silent restart loops while allowing a healthy dictation session to recover after genuine speech resumes.

## 2026-12-22 — Native dictation pause accumulation and duplicate-finalization repair

- Corrected the Android live interim callback to render the full accumulated transcript: all completed pause-separated segments plus the current provider hypothesis. Previously it sent only the current segment, so speech after a pause replaced the earlier words in the editor until finalization.
- Corrected final assembly to build from completed segments plus the current hypothesis only. The derived accumulated snapshot is no longer used as a fallback alongside already completed segments, which could append the same completed speech twice when the user stopped during a pause.
- Added focused unit tests for pause-separated phrase accumulation, stopping with no active hypothesis, and preserving intentional repeated phrases across a pause.
- This repairs two app-side state-handling defects. It does not yet prove or eliminate repetitions already present in a provider-supplied hypothesis. The existing privacy-safe diagnostics remain necessary to locate any remaining duplication at provider, formatting, or insertion stage.
- Changes are on `setup/development-workspaces` only. Full CI, Web CI, and Cloudflare preview verification for this exact change are pending. Real-device S20 Ultra acceptance is still required. No changes to `main`, no merge, no APK build, no production deployment or release.


## 2026-12-23 Native audit fixes
- Fixed Android manifest permission injection in `scripts/patch-native.mjs`: the insertion matcher now accepts both same-line and multiline `<application>` tags, instead of requiring a space immediately after the tag name.
- Corrected the README storage description: primary records use local browser/device storage and reminder image attachments use IndexedDB; SQLite is not currently used.
- Added the currently required Android permission declarations to the checked-in source manifest as well as fixing the idempotent post-sync patcher. Kept `SCHEDULE_EXACT_ALARM` and omitted `USE_EXACT_ALARM` to avoid declaring the more restricted alternative. A generated/synced Android build and on-device permission verification are still required; no APK was built or released.
- AdMob App Open handling and Android security flags remain under investigation; no changes were made to cleartext, mixed-content, or backup settings.

- Fixed the App Open ad flow in `src/hooks/use-admob.ts`: it now uses the plugin's dedicated `loadAppOpen`, `isAppOpenLoaded`, and `showAppOpen` methods rather than routing an App Open unit through the interstitial API. SDK initialization is shared to avoid a startup/action race.

- The checked-in manifest now contains 17 permission declarations from the existing feature list; the script remains idempotent. Validate the generated Android manifest and runtime permission flow on an Android device before release.


## 2026-12-27 — Preserve NDD prerequisites between sequential suites

- Fixed a state-continuity defect found during Android-readiness review: starting Phase 2, Phase 3 or Android checks previously created a fresh session that discarded the completed Phase 1 / Stage 5A results. That could make the next suite appear locked again.
- Completed prerequisite results now carry forward into subsequent individual suites; results belonging to the suite being rerun are filtered out. Phase 1 and Run All still start fresh.
- Added a unit test for prerequisite-result carry-forward and fresh Run All behaviour. Await the current branch CI result before treating this follow-up as verified.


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

## 2026-12-28 — Cross-stage implementation repair (verified status)

Latest verified implementation code head: 47b887e2b1953b0a346b28329a6e4156273c7591.
All work remains on setup/development-workspaces. Do not merge to main or touch the Lovable branch without approval.

### NDD catalogue and execution scope

- Correct catalogue: Phase 1 automated app/WebView checks = 7; Engineering Stage 5A voice checks = 49; Phase 2 original guided checks = 20; Phase 3 additional guided checks = 144; Phase 4 Android device checks = 11. Total = 231.
- NDD Stage A app checks total 220 (7 + 49 + 20 + 144). Phase 4 is the separate 11-check Android suite. “Run All App Checks” deliberately excludes Android-only checks; the Android suite remains separately selectable.
- Restored all 20 original guided checks to Phase 2. Four original voice observations had been filtered out; they are now retained alongside the 49 Stage 5A checks because they have distinct test IDs.
- Added catalogue tests for the 20/49/144/11 counts, total 231 and unique IDs. Updated the NDD Playwright runner test from the obsolete 224 count and web-preview label to the correct 231 count and app/WebView label.
- Phase 1 labels and guided voice instructions describe the Android app/WebView workflow, not Cloudflare web-preview acceptance. Guided/manual outcomes remain explicitly user-confirmed evidence, not independent instrumentation proof.

### Engineering Stage 5A — Voice

- Native pause-separated segments, captured insertion ranges and cursor-safe insertion remain in place.
- Native speech restarts now retry with bounded backoff after repeated start failures. The retry budget resets after a successful resumed session, so several pause/resume cycles do not prematurely end a long dictation.
- The Android hook continues to preserve real repeated words; it does not globally deduplicate repeated words or append the same interim transcript repeatedly.
- The automated browser and unit suites pass. No physical S20 Ultra test was performed or requested in this implementation pass.

### Original Blueprint Phase 5 — Reminder system

- Indefinite Android repeats use a native one-shot alarm and re-arm the next occurrence after delivery rather than relying on Android's inexact repeating-alarm API.
- Minute/hour repeats use bounded arithmetic when recovering after missed occurrences. Day/week/month/year recurrence uses calendar arithmetic; monthly schedules remain anchored to their original day (Jan 31 → Feb 28 → Mar 31), and yearly schedules restore leap-day dates when possible.
- Reminder-before and reminder-after notifications repeat with the parent task and remain aligned to the original due-date anchor, including calendar offsets.
- Finite repeat expansion uses the same anchored calendar rules. The reminder dashboard categorizes repeating tasks by their next actual occurrence. Past one-off reminders remain Missed even if their due date is today.
- The reminder editor uses the functional Android sound picker: choose a phone ringtone or audio-library file, import it into app-private storage, retain a FileProvider URI, grant System UI read access, restore that grant after boot/app replacement, and preview custom audio natively.
- Android allowBackup=false is enforced. Cleartext and mixed-content traffic are disabled. Native patch markers are fail-fast and idempotent; postinstall does not run Capacitor sync before web assets exist.
- Removed the obsolete binary bun.lockb; package-lock.json and the text bun.lock remain.

### NDD Stage B native checks and notification

- AND-001/002/003/005/011 perform native notification permission, pending-schedule, delivered-list, timed-delivery and isolated-cleanup probes.
- AND-007 remains NEEDS_DEVICE_TEST until exact delivery is evidenced; it does not report PASS merely because exact-alarm permission is granted. AND-004/006/008/009/010 remain honest NEEDS_DEVICE_TEST outcomes where visible presentation, actions, Strong alarm, background operation or process interruption must be observed.
- The NDD session notification has pause/resume/stop/open actions, route handling, native ongoing presentation and recovery handling. A transient action/channel setup failure resets the setup promise so later sync attempts can retry.

### Automated verification — passed

Verified against implementation code head 47b887e2b1953b0a346b28329a6e4156273c7591:

- Daily Nova CI: success (run 52207710908).
- Browser smoke tests: success, including the corrected NDD runner catalogue test.
- Unit tests: success, including reminder occurrence/status and NDD catalogue count/unique-ID tests.
- Standalone FSIE package build: success.
- ESLint: success.
- Production web build: success.
- Android SDK 36 / JDK 21 sync, native patch application and compileDebugJavaWithJavac: success. This is compile-only and did not assemble an APK.
- Daily Nova Web CI: success (run 52207710900).
- Cloudflare Pages Preview deployment: success (run 52207706926).

### Platform and acceptance boundary

- Android imposes Doze limits on setExactAndAllowWhileIdle: in deep idle it cannot deliver more than once per nine minutes per app. Frequent reminders can therefore be delayed by Android while in Doze, even with exact-alarm access. When exact-alarm access is denied, the native scheduler falls back to the permitted inexact idle alarm. Do not promise OS delivery precision beyond these platform rules.
- No APK was created, no S20 Ultra acceptance test was performed, and no production deployment/merge occurred. Those are separate from developer implementation and automated verification.


## 2026-12-28 — Reminder startup reconciliation ordering

- Fixed a startup race in `src/App.tsx`: daily reminder channel/permission initialization now completes before stored task reminders are reconciled. Previously both asynchronous operations started independently, so task scheduling could race the notification permission request on first launch or after the app is reopened following a restart.
- The reconciliation still walks every stored task and cancels stale reminder IDs for completed, disabled, unscheduled or invalid tasks before scheduling eligible future occurrences. Existing repeat-anchor and bounded finite-occurrence logic is unchanged.
- The source Android manifest declares `RECEIVE_BOOT_COMPLETED`; `DailyNovaSoundPermissionReceiver` restores System UI read grants for saved custom-sound URIs after boot/package replacement. App startup also rebuilds task schedules from local task storage when the app process launches.
- **Boot-recovery verification boundary:** the checked-in app manifest alone does not prove that the Capacitor Local Notifications boot-restoration receiver is present in the final merged Android manifest, nor that all exact one-shot repeat alarms survive reboot without duplication. Verify the merged manifest during native sync/build and perform a reboot acceptance check on Android before marking this specific behaviour PASS. Do not represent this as completed solely from the source manifest.
- Change committed on `setup/development-workspaces`; `main` and the Lovable branch remain untouched. No APK was assembled and no device test was performed.


## 2026-12-28 — CI now verifies merged Android notification boot receiver

- Extended the Android CI job to run Gradle `processDebugMainManifest` before Java compilation.
- CI now inspects the actual Gradle merged debug manifest (not just the app source manifest) and fails unless it contains Capacitor's `LocalNotificationRestoreReceiver`, the `BOOT_COMPLETED` intent action, and `RECEIVE_BOOT_COMPLETED` permission.
- This closes the previous source-only evidence gap for manifest merging. The new check has been committed but must pass on the current workflow run before the merged-manifest condition is marked verified.
- The app still reconciles schedules from saved task data at normal app startup, and the startup ordering fix runs notification initialization before task schedule reconciliation.
- Actual reboot delivery, exact-alarm behaviour under Android settings/Doze, and no-duplicate delivery remain physical-device behaviours; CI cannot prove them. No APK is assembled by this workflow.


## Verification result — merged boot receiver and Android compile

- The CI run for the current implementation completed the Android native job successfully: Capacitor sync/native patches passed, Gradle generated the merged debug manifest, the assertion found `LocalNotificationRestoreReceiver`, `BOOT_COMPLETED`, and `RECEIVE_BOOT_COMPLETED`, and `compileDebugJavaWithJavac` passed.
- The separate Web CI and Cloudflare Pages Preview workflows also completed successfully for the same source revision.
- The full Daily Nova CI browser-smoke/unit/lint/build job was still running at the time of this documentation update; do not mark that overall workflow green until it completes.
- These checks do not assemble an APK and do not replace a physical reboot/delivery acceptance test.
