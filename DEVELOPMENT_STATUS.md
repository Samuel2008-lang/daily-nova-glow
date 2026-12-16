# Daily Nova — Development Status

Last updated: 2026-12-16
Repository: Samuel2008-lang/daily-nova-glow
Active branch: `setup/development-workspaces`
Milestone: **Product Phase 5 / Engineering Stage 5 Part B — Nova Developer Diagnostics (NDD)**

## Read first / continuation
The root `AI_HANDOFF.md` is the canonical onboarding document for any new chat, AI or developer. Read it, then this file, then `docs/NDD_IMPLEMENTATION_PLAN.md`.

**If the user says only “continue”, inspect the live branch head and workflow runs, then resume the first unfinished item below. Do not ask the user to repeat project context or decisions.** GitHub is the source of truth; this status may lag the latest commit.

## Current state
NDD contains five visible web feature workflows: Habits, Tasks, Notes, Diary and Journal. Each workflow must navigate through React Router to the actual feature screen, visibly enter synthetic data, interact with controls, verify saved state in a dedicated NDD namespace, clean up and return to diagnostics. Two Android checks remain labelled `NEEDS_DEVICE_TEST`.

The most recent inspected full CI failure was run #771 (`49874019219`) on commit `fdc82ee7bf740ce4e0272c0cc9b46f57a08864b7`: 54 browser tests passed and 8 failed across desktop/mobile Chromium. The failures all involved NDD runner/recovery progress not appearing after a route change. Root cause: the NDD UI driver used raw `history.pushState` / `popstate` calls, which changed the address but did not reliably drive React Router's rendered route.

Fix committed on `setup/development-workspaces`:
- `src/App.tsx`: app-level NDD route event bridge uses React Router `navigate` and allow-lists only the approved diagnostics/sandbox routes.
- `src/lib/ndd/ui-driver.ts`: visible NDD workflows request route changes through that bridge instead of mutating browser history directly.
- `tests/e2e/ndd-runner.pw.ts` and `tests/e2e/ndd-recovery.pw.ts`: wait for the actual Habits sandbox route and rendered screen before checking the return route and persisted progress.
- The existing return-to-runner event also remains routed through React Router.

Current head: `37d592ddc9592de729908bc39ac7b471cbcd3f32`. Full CI runs #779 (`49875762756`) and #780 (`49875785739`) are still running their browser smoke tests; unit tests, FSIE build, ESLint and final CI web build have not yet been confirmed on this head. Separate web-build run #320 (`49875785783`) succeeded, and preview deployment run #290 (`49875762557`) succeeded at https://setup-development-workspaces.daily-nova-glow.pages.dev. Preview deployment success is not a substitute for inspecting the rendered UI.

## Latest changes
- Root `AI_HANDOFF.md` added as the canonical new-chat/AI continuation guide. It says to read project docs and continue when the user says “continue”, without asking them to repeat context.
- User-required methodology wording **CDD, CDD and BDD** is explicitly preserved in project documentation.
- Diagnostics session synchronization now reloads the persisted NDD session across feature-route unmount/remount.
- The Tasks pause E2E asserts the accessible switch state and Paused filter.
- The latest navigation correction replaces raw history manipulation with the app-level React Router event bridge; see the failure analysis above.
- All changes remain unverified until the current full CI run passes.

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
