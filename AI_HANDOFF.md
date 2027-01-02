# Daily Nova — AI / Developer Handoff

> Canonical entry point for every new chat, AI agent or developer. Read this before making changes.

## 2027-01-02 — Active repair pass (latest branch head)

Latest verified app/source commit: `c939a66b48225d3e222234280ada13a0a2523d16`. Documentation follow-up commits are on `setup/development-workspaces`; `main` and `lovable/nova-development` were not changed.

Committed and confirmed in source:
- Notes, Diary and Journal dictation controls are positioned inside the writing area; Notes Title remains separate from the microphone.
- Quotes actions are consolidated in a top-right overflow menu; the ZenQuotes attribution was removed; daily session allowance is 20.
- Tasks memo formatting supports bold, italic, underline, strikethrough, headings and lists; underline has a toolbar action and display renderer.
- Android hardware Back uses the in-app route stack; at the root, MainActivity exits normally.
- Notes calendar close resets selected date; calendar navigation buttons use visible enabled/disabled states.
- Rewarded-ad flow awaits AdMob initialization, listens for reward/dismiss/failure events and times out safely.
- Speech recognition uses replaceable interim hypotheses and pause-separated native/browser segments. A one-time sound was added at recording start and after processing completes.
- Browser/unit test expectations were aligned with the current speech disclosure and agreed Notes placeholder.

Verification:
- CI run **53233389856** (run 1719) completed successfully for commit `c939a66b48225d3e222234280ada13a0a2523d16`: browser smoke tests **72 passed**, unit tests passed, ESLint completed with **0 errors / 15 warnings**, production web build succeeded, Android native Java compilation succeeded, and debug APK package/signature verification succeeded.
- Cloudflare Pages Preview run **53233389874** completed successfully.
- Fresh debug APK artifact **18438864944** (`daily-nova-debug-apk`, about 18.6 MB ZIP) was generated from the verified commit and expires **16 January 2027**. It contains the installable APK inside the ZIP, not a direct `.apk` download.
- The earlier browser-test failure was caused by stale assertions for the speech disclosure and Notes placeholder; the assertions were updated and the rerun passed.

Still requires separate evidence or a user/device step:
- Test the start/stop recording sounds and stable microphone placement on the Samsung S20 Ultra; the sound code is committed and CI-built but audible playback needs physical-device confirmation. Recognition accuracy for distant/public-address speech cannot be guaranteed by software alone.
- AdMob test-device registration requires the actual test-device ID from the Samsung device; do not invent or hardcode one. Do not treat live-ad behaviour as safe testing until the device is registered.
- Reproduce the intermittent navigation/panel disappearance before claiming a root-cause fix.
- Verify calendar selection and rich-text formatting through save/reopen, especially on Android.
- Confirm rewarded-ad delivery and reward callback on a registered test device.
- Keep TDD/CDD/BDD practices. Do not merge to `main`, publish, release, or deploy to production without explicit permission.

## Resume instruction
When the user says **“continue”**, do not ask them to explain Daily Nova again. Read this file, then `DEVELOPMENT_STATUS.md` and `docs/NDD_IMPLEMENTATION_PLAN.md`. Inspect the live GitHub branch head and its workflow runs, then continue with the first unfinished task in the status file. The repository is the source of truth, not an old chat summary.

## Repository and strict boundaries
- Repository: https://github.com/Samuel2008-lang/daily-nova-glow
- Active branch: `setup/development-workspaces`
- Support email: `dailynovasupport@gmail.com`
- Never merge to `main`, publish, release, deploy to production or build an APK without explicit permission.
- Preview URL must be read from the latest successful Cloudflare Pages workflow output.
- No cloud sync, account or subscription should be introduced.

## Product
Daily Nova is a privacy-first, offline-first personal productivity app. Personal content stays local. Stack: React 18, Vite 5, TypeScript 5, Tailwind CSS 3, Radix UI, Lucide and Capacitor 8. Visual direction: black/cyberpunk with neon pink, cyan and violet, glow and glassmorphism.

Features include Dashboard, separate Notes/Diary/Journal, Tasks/reminders, Habits, Quotes, Timeline, offline voice formatting/learned corrections and local backup/export. The uploaded Daily Nova Blueprint, Strategic Product Roadmap & Feature Evolution, and privacy policy in Project files are authoritative product requirements.

## Current milestone
Product roadmap Phase 5 is Task Reminder System Upgrade. **Engineering Stage 5A voice/speech implementation is IN PROGRESS and NOT VERIFIED.** The latest repair increment adds live/final transcript reconciliation, processing-state UI, and focused-field routing across Notes, Diary, Journal, Habits and task memo/category. Current CI and preview checks are pending. Engineering Stage 5B — Nova Developer Diagnostics (NDD) remains paused until Stage 5A is implemented, verified and reviewed. Do not change or activate the NDD voice catalogue before that review.

Inspect the live `setup/development-workspaces` branch head and Actions runs before continuing; do not rely on the older baseline SHA below.

### Stage & Terminology Reference
- **Original Blueprint Phase 5 (v1.3.0):** Task Reminder System Upgrade (separate roadmap item).
- **Engineering Stage 5A:** Voice and speech engineering.
- **Engineering Stage 5B:** Nova Developer Diagnostics (NDD) development and validation.
- **NDD Stage A:** Detailed first NDD validation scope (Runner, Navigation, Habits, Tasks, Notes, Diary, Journal, Reports, Isolation) — not another name for Stage 5A.
- **Strategic Product Roadmap PDF:** Separate 3-phase execution plan (Foundation & Feel, Security & Intelligence, Scale & Reliability).

Earlier Stage 5A baseline repairs (not sufficient to call the current voice UX complete):
- Production uses the FSIE formatter; the app compatibility formatter delegates to the same implementation.
- Spoken punctuation is context-aware so ordinary words are not blindly converted.
- Correction learning is restricted to the exact inserted dictation range. Surrounding editor text must remain anchored; the conservative word-count, stable-word and local-edit checks remain.
- Native stop waits for final plugin output/stopped state with a bounded fallback and cleans up listeners. Browser auto-end and error paths release the recording state and report useful errors.
- Quick Capture uses cursor/selection-aware insertion.
- The public privacy policy explains that text formatting and personal corrections are local, and that corrections are not sent to Daily Nova or used to train a shared model.

Earlier baseline verification on `683eda0...` only:
- Full CI push run `50487402946`: success; browser smoke tests, unit tests, FSIE build, ESLint and production web build passed.
- Full CI PR run `50487406810`: all job steps passed; run completion was still finalizing at last inspection.
- Web CI PR run `50487406814`: success.
- Cloudflare preview run `50487402969`: success.

Latest repair increment (verification pending):
- Browser transcript finalization reconciles finalized chunks with the latest interim hypothesis; word-boundary tests cover shared and non-overlapping phrases.
- The voice controls display processing feedback and cannot restart capture until processing ends.
- The focused field determines the insertion destination for Diary/Journal entry or tag, Notes topic/tag/content, Habits name/tag, and task memo/category.
- Diary, Journal and Notes microphone controls are positioned beside the “Start writing” heading; Habits and Tasks retain their primary mic controls.
- Task memo focus is reported by the rich-text editor.
- Do not call these changes complete until current-head CI, lint/build, preview inspection and focused browser tests pass. Native capture and Android device acceptance still require the user's device and explicit APK approval if an APK is needed.

Manual Stage 5A acceptance remains outstanding: actual microphone capture, real provider behaviour, Android permissions, Nigerian-English recognition quality, and save/reopen checks on the user's device. Do not claim those are proven by CI.

The existing `VOI-001`–`VOI-049` entries remain unchanged and deferred. Do not edit `src/lib/ndd/extended-checks.ts`, `src/lib/ndd/guided-checks.ts`, or `docs/NDD_COMPLETE_TEST_CATALOG.md` until Stage 5A results have been reviewed with the user. Do not duplicate the existing catalogue.

Preserve current decisions: device/OS recognition on native, browser Web Speech on web, no silent provider fallback, no paid transcription provider, no offline model selection or automatic download, no shared model training, and no personal app content used for training. No merge to `main`, APK, production deployment or release.

Read `DEVELOPMENT_STATUS.md` for the current gate and `docs/VOICE-TRANSCRIPTION-ARCHITECTURE.md` for speech implementation details. The NDD implementation plan remains the reference for NDD once Stage 5A is accepted.

## NDD requirements and privacy invariants
NDD is a visible feature test runner. Five web workflows navigate to actual feature screens, visibly type synthetic data, click real controls, verify NDD-only saved state, clean up fixtures and return to diagnostics.

Dedicated namespaces include:
- `dailynova_ndd_habits`, `dailynova_ndd_habits_trash`
- `dailynova_ndd_tasks`
- `dailynova_ndd_notes`, `dailynova_ndd_diary`, `dailynova_ndd_journal`
- NDD session/report metadata keys in the implementation plan.

Never let NDD read, modify, export or transmit production personal records (Notes, Tasks, Habits, Diary, Journal, location labels or attachments). No personal content in reports. Reports are manually exported, never uploaded automatically. No broad Accessibility Service or automatic notification tapping.

Exclusive Testing Mode locks normal app navigation while active, permits diagnostics and approved sandbox routes, and releases the lock on pause/stop/completion. Preserve recovery.

Android tests are device-only. Browser tests cannot prove native notification delivery, exact alarms, Strong alarm, vibration or background execution. Force-stop, shutdown, revoked permissions and battery restrictions can interrupt Android background work.

## Required methodology
The user explicitly requires **CDD, CDD and BDD**. Preserve this exact wording in project documentation. Follow the project's documented context/contract/component-driven practices and use BDD scenarios and acceptance tests for user-visible behaviour. Do not silently substitute another methodology.

For each meaningful change: inspect source/specs; define acceptance criteria; add/update unit and Playwright tests before or alongside implementation; make the smallest safe change; run focused tests, full CI, lint and builds; inspect preview; update both handoff/status files; commit only to the active branch; verify resulting GitHub Actions. Never weaken meaningful tests just to make CI green.

## Source-of-truth files
- `AI_HANDOFF.md`: this onboarding and continuation guide.
- `DEVELOPMENT_STATUS.md`: current milestone, verification and next steps.
- `docs/NDD_IMPLEMENTATION_PLAN.md`: NDD architecture, test catalog and privacy rules.
- Project files: Daily Nova Blueprint, Strategic Product Roadmap & Feature Evolution, privacy policy.

## First actions after “continue”
1. Inspect branch `setup/development-workspaces` and current head.
2. Read `DEVELOPMENT_STATUS.md`.
3. Fetch workflow runs for the actual head; inspect failed job logs.
4. Continue with the first incomplete verification gate without asking the user to repeat context.
5. Respect no-APK/no-merge/no-release boundaries.



## 2026-12-17 NDD repair continuation
Latest code commit: `d262576685414bfd7b0f1fd92172a2f0024aeeea` on `setup/development-workspaces`.

Recent changes after the failing CI #49934839575:
- Each of the five visible NDD feature workflows returns to `/__developer/diagnostics` in its `finally` cleanup before returning its result to the execution controller. This is a deliberate fallback to the hidden host's route callback, not proof of success until browser tests pass.
- The NDD Tasks test and related browser regression flows explicitly select the visible **In 1 hour** preset before saving a synthetic reminder, so the test exercises a fresh future time rather than depending on the editor's mount-time default.
- Preserve the mode-selection regression test and all privacy assertions.

The latest failed CI logs were retrieved. They show missing Diagnostics progress text after persisted progress reached one result, visible Tasks reminder creation failing, and a separate onboarding overlay blocking a voice test. The code changes above are a repair attempt; **no completed CI verification for commit `d262576...` has been observed yet**. Next: inspect the current branch head, trigger/locate full CI, examine traces and fix remaining causes without weakening coverage. Do not claim NDD complete until all web workflows and runner recovery pass.

Required methodology wording remains **CDD, CDD and BDD**.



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


### Midnight rollover diagnosis and repair pass (2026-12-17)
New code commits on `setup/development-workspaces`:
- `f4d7a776607651d5869696b02bc1f615bd9b371b`: NDD Tasks workflow reads the saved NDD-only fixture after save, then selects Today or Upcoming based on the fixture's local due date before checking the visible card.
- `479b08303c4f56cd7269dfff3d2c829bf05862b1`: NDD Tasks browser regression checks use the same saved-date-aware bucket selection, including after restoring a completed reminder.
- `a9a487410cd5c3d6c606083baeb2529da157c628`: general Tasks UI regression checks select the bucket that contains the reminder after saving.

Root cause: the last runner-backed CI ran close to midnight. The visible **In 1 hour** preset can legitimately schedule for the next calendar day, while tests had assumed the reminder would always appear in Today. The reminder could be saved but be correctly listed under Upcoming. Tests now inspect only their isolated synthetic task record to choose the correct visible tab; production data is not read.

Verification: these changes are **not yet runner-verified**. Push CI run #49948286432 and preview run #49948286448 both completed in 2–3 seconds with `runner_id: 0` and empty steps. Neither job reached a runner; no source/test conclusion can be drawn, and the preview must not be treated as updated. The latest detailed runner-backed test remains #49934839575 (49 passed, 12 failed, 1 flaky), which predates the return-to-runner and midnight-rollover repairs.

Continue from current branch head `a9a487410cd5c3d6c606083baeb2529da157c628`. Obtain a real runner-backed execution before claiming the repairs pass. Preserve **CDD, CDD and BDD**. No APK, merge to main, or production deployment.


### Confirmed GitHub Actions billing block (2026-12-17)
The user opened the GitHub Actions annotation for the latest Daily Nova CI job and supplied its exact message:

> The job was not started because recent account payments have failed or your spending limit needs to be increased. Please check the 'Billing & plans' section in your settings.

This confirms the latest GitHub Actions failures are caused by an **account billing/spending restriction**, not by Daily Nova source code and not by an ordinary runner outage. Latest affected push workflows on head `a81f054cf3a604da60fa8ef10e1684ddb1102dcb`:
- Daily Nova CI run #49948369689, job #153953724321.
- Cloudflare Pages Preview run #49948369696, job #153953719851.
Both jobs had `runner_id: 0`, empty steps, and 0 ms billable runner time. GitHub's annotation is the definitive reason they were not started.

Historical GitHub Actions billing/runner restriction note from an earlier stage; do not treat it as the current status or ask the user to change billing. The full Parts 1–6 catalog has since been committed and fresh CI/preview runs have been triggered. Check the latest workflow results before claiming verification. Stage A remains **BLOCKED / NOT VERIFIED** until CI and preview review are complete.


## Guided NDD workflow update (2026-12-18)

The NDD runner now includes an initial in-app guided-check framework and 20 guided checks. When human action is needed, an overlay appears over the active sandbox screen with numbered steps, the expected result, an optional short feedback field, and It worked / It didn't work / Can't complete controls. The user stays inside the web preview. Existing five visible workflows remain automated; two Android checks remain NEEDS_DEVICE_TEST. Guided self-reports must be labelled user-confirmed rather than independent browser verification.

See `docs/NDD_GUIDED_TESTING_SPEC.md`. Current implementation is pending CI and manual preview verification; do not mark Stage A complete. Continue only on `setup/development-workspaces`; no APK, merge to main or production release without explicit approval. Preserve **CDD, CDD and BDD**.


## 2026-12-19 continuation — Stage A Part 6 word-count coverage

Historical 29-entry checkpoint; superseded by the complete Parts 1–6 catalog documented below. The user subsequently supplied the exact earlier checklist, which has been integrated. Preserve **CDD, CDD and BDD**. No APK, merge to `main`, or production release.


## 2026-12-19 — Complete Parts 1–6 NDD checklist integrated

The user supplied the exact full Parts 1–6 test checklist. It is now integrated into `src/lib/ndd/extended-checks.ts`, wired into `src/pages/DeveloperDiagnostics.tsx`, and fully documented in `docs/NDD_COMPLETE_TEST_CATALOG.md`.

Catalogue count: 231 entries = 7 automated visible web checks + 20 prior guided checks + 193 additional guided checks + 11 Android-only checks. Additional IDs: NDD-001–016, NAV-001–010, HAB-001–012, TASK-001–026, NOTE-001–014, DIA-001–010, JOU-001–009, REP-001–010, ISO-001–009, VOI-001–049, AND-001–011, METHOD-001–011, ACC-001–017. The Stage 5A voice suite remains distinct from Stage A acceptance. Part 3 (Dashboard beyond basic smoke, Timeline, Quotes, App Lock/biometrics, other exports, attachments, location reminders, AdMob, widgets, gestures, backup/restore) remains separate/deferred. All 11 Android checks automatically report NEEDS_DEVICE_TEST in web preview.

The NDD runner Playwright regression now derives expected counts/IDs from the expanded catalog and exercises all guided prompts in CI; timeout allowance was raised for the expanded run. This is a large change and requires CI confirmation. Stage A remains BLOCKED / NOT VERIFIED until CI passes and the latest Cloudflare preview is manually inspected. Guided responses are user-confirmed, not independent browser proof. No APK, merge to `main`, or production release. Preserve **CDD, CDD and BDD**.

## 2026-12-19 — Current continuation: staged NDD execution

The 231-entry catalogue is divided into four sequential phases: 7 automated visible web checks, 20 original guided checks, 193 additional guided checks, and 11 Android-only checks. The approved order is strict: complete and pass all seven Phase 1 checks before beginning the 20 original guided checks; then complete the 193 additional guided checks; Android checks remain device-only.

The current NDD implementation and CI regression are scoped to Phase 1 only. The UI displays all four groups and their counts, but only Phase 1 is active. Do not run later groups early or include them in Phase 1 progress. Phase 1 is accepted only when all seven automated outcomes are PASS. Guided responses in later phases are user-confirmed, not independent browser proof.

Latest pre-change runs on `5fbefb9aef96b4295c60029d80ab8e823c8cba99`:
- Daily Nova Web CI #50434492964 passed.
- Cloudflare Pages Preview #50434486386 passed.
- Daily Nova CI #50434492947 failed in browser smoke tests: stale NDD count assertions expected 29/231 rather than the new seven-test phase; one additional mobile-only Quotes route smoke failure was recorded and still needs separate investigation.
- The staged Phase 1 implementation is pending new CI and preview results. Stage A remains BLOCKED / NOT VERIFIED.

Continue only on `setup/development-workspaces`. Keep `main` untouched. No APK, merge, release, or production deployment without explicit approval. Preserve privacy invariants and the exact methodology phrase **CDD, CDD and BDD**.

## 2026-12-19 — Phase 1 progress rendering repair

Current active branch: `setup/development-workspaces`. The NDD interface groups the full 231-entry catalogue into 7 automated visible web checks, 20 original guided checks, 193 additional guided checks, and 11 Android-only checks. Only Phase 1 may run until its seven checks pass. Do not run later phases early.

Commit `571fa249ec1712cd1355aa61b2d43bb256d4ccb6` added the phase overview and limited the runner to seven tests. On that commit, web-only CI #50435570368 and Cloudflare preview #50435566102 passed, but full CI #50435570335 failed: 54 passed, 8 failed. The failures were repeated progress-display assertions after the first visible Habit workflow. Logs indicate the test result had been persisted, but the diagnostics page did not render the Phase 1 progress count. The current repair derives Phase 1 membership from the persisted Phase 1 test IDs as well as suite metadata and adds a Playwright assertion that the first result is stored before checking the counter.

Next: inspect the new CI run on the repair commit. If browser tests pass, verify unit tests, FSIE build, lint and web build, then inspect the Cloudflare preview URL from its workflow output. Stage A remains BLOCKED / NOT VERIFIED until those checks pass and the latest preview is manually reviewed. Keep `main` untouched. No APK, merge, or release. Preserve privacy invariants and **CDD, CDD and BDD**.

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


## 2026-12-21 — Live speech transcript increment (verification pending)

The development branch has an initial live-transcript implementation. Browser interim text is rebuilt from each recognition event instead of appended repeatedly; final result chunks are retained once; native partial results are exposed as they arrive. Notes, Diary, Journal and Habits render provisional text at the caret/selection captured when recording began, and final text replaces that provisional region. This is not yet the complete requested voice UX. Stop/processing/microphone visual states, tag/topic focused-field routing, repositioned microphone controls and noise suppression remain pending. Automated verification and preview deployment are pending. Keep work on setup/development-workspaces; do not merge, deploy production or build an APK without explicit approval.


## 2026-12-21 — NDD Phase 1 Tasks check stabilization
- Increased `WEB-TASKS-UI-001` from a 20-second to a 45-second overall timeout. Its visible workflow contains several individually bounded waits, so the prior overall limit could expire before the test completed.
- Added early evidence after the synthetic reminder is confirmed in NDD-only storage, so a later UI-stage failure retains useful diagnostic context.
- This is a test-runner robustness change, not a relaxation of pass criteria. Stage 5A remains locked until all seven Phase 1 checks genuinely pass.
- Change committed on `setup/development-workspaces`; production `main` was not modified. CI and preview verification are pending.


## 2026-12-21 — Reminder editor build-error repair

A Vite/esbuild syntax error in `src/components/ReminderEditor.tsx` was traced to a newline accidentally split across a quoted string in the task-title extraction. The source now uses `.split("\\n")`. The repair is on `setup/development-workspaces`; new CI and preview verification are pending. Do not treat Stage 5A as accepted: real microphone/provider behaviour, remaining guided observations, and native Android checks have not been completed. Production `main` remains untouched; no APK or release was made.


## 2026-12-21 — Full CI speech reconciliation failure

The full CI run failed at `npm test` with 161 passing tests and one failure: shared-word overlap duplicated `there`. Root cause: whitespace regexes in `reconcileSpeechTranscript` were over-escaped. Corrected normalization and word splitting in `src/lib/speech-insertion.ts` (commit `c81e3f98f39417e41668114b874deadca16fb1df`). Browser smoke tests had passed; remaining steps were skipped after the unit-test failure. Await fresh CI and preview verification.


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


## Speech duplication follow-up — 2026-12-21

The Web Speech API hook now uses `event.resultIndex` and an indexed segment snapshot. It updates only changed entries, retains stable earlier entries, and rebuilds the complete transcript in provider order. It deliberately does not use overlap-based phrase deletion when joining distinct result segments, because that can erase legitimate repetition. The parent screens already capture the editor value and caret/selection when recording starts; interim callbacks replace the dictated region using that baseline, and finalization inserts once.

Native Android already uses the plugin's partial hypothesis as a replacement snapshot and does not append the `start()` promise result. Listener handles are removed per session; avoid global `removeAllListeners()`, which could remove listeners owned by other plugin consumers. A finalization guard now ignores late callbacks.

New unit tests cover Web Speech changed-index updates, interim-to-final transition, repeated phrases across segments, interim replacement, and stale index cleanup. Latest verification must be checked on the resulting commit; native Android behaviour still requires a real device test.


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
- Android manifest patch matcher was corrected to support multiline `<application>` opening tags, and the source manifest now declares the app's current permission set too. Keep the user-granted `SCHEDULE_EXACT_ALARM`; do not re-add `USE_EXACT_ALARM` without a separate Play policy review. Verify the generated manifest after `npx cap sync`/postinstall.
- README storage wording was corrected: no SQLite implementation is present in the current storage layer; core records use local browser/device storage and reminder images use IndexedDB.
- Do not change cleartext/mixed-content or `allowBackup` settings without a separate impact review. AdMob App Open behavior remains unmodified pending verification of the exact installed plugin API.
- No APK build, release, production deployment, or main/Lovable branch changes were made.

- Fixed the App Open ad flow in `src/hooks/use-admob.ts`: it now uses the plugin's dedicated `loadAppOpen`, `isAppOpenLoaded`, and `showAppOpen` methods rather than routing an App Open unit through the interstitial API. SDK initialization is shared to avoid a startup/action race.

- The checked-in manifest now contains 17 permission declarations from the existing feature list; the script remains idempotent. Validate the generated Android manifest and runtime permission flow on an Android device before release.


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
