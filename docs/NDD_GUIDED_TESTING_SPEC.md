# NDD Guided Web Testing Specification

Last updated: 2026-12-19
Branch: `setup/development-workspaces`

## Purpose

NDD combines autonomous checks with in-app, user-guided checks. The runner must not pretend to observe behaviour that the browser cannot observe. Automated results and user-confirmed results are distinguished in evidence.

## User experience

- The user remains inside the Daily Nova web preview.
- When a test needs a human action, a persistent in-app guided panel appears above the current feature screen.
- The panel identifies the current test and feature screen, gives numbered instructions, states the expected result, and offers an optional bounded feedback field.
- The user chooses **It worked**, **It didn't work**, or **Can't complete**.
- The response is correlated to the active test using a request ID. Stale or duplicate responses are ignored.
- Stopping the NDD session aborts the pending prompt.
- The prompt is the primary notification. Browser/OS notifications are optional only; they must never be required for a web test.
- The UI explicitly says the user is still inside the web preview. It must not claim an external notification or background notification was delivered.

## Evidence semantics

- Existing visible UI workflows continue to perform actions and verify isolated NDD storage automatically.
- Guided checks record the user's selection as **user-confirmed** evidence, never as independent browser proof.
- Optional feedback is limited to 180 characters and is included only in the NDD report as feature-test feedback. Users must use synthetic examples, not personal content.
- If a result cannot be independently observed, NDD says so. It must not promote a self-report to an independently verified PASS.
- A user who cannot perform a check records SKIPPED; a reported failure records FAIL.

## Guided Stage A catalog

| ID | Guided check | Feature |
|---|---|---|
| GUIDE-TASKS-TABS-001 | Today, Upcoming, Attention and Done tabs | Tasks |
| GUIDE-TASKS-FILTERS-001 | Attention filters | Tasks |
| GUIDE-TASKS-EDIT-001 | Create, edit, complete and reopen | Tasks |
| GUIDE-TASKS-CONFIG-001 | Alert level, sound, vibration, snooze, early reminder and repeat settings | Tasks |
| GUIDE-TASKS-SEARCH-001 | Search, filters and supported deep links | Tasks |
| GUIDE-HABITS-EDIT-001 | Edit, completion/streak, Recently Deleted and restore | Habits |
| GUIDE-NOTES-FORMAT-001 | Rich-text formatting and persistence | Notes |
| GUIDE-NOTES-TAGS-001 | Tags and search | Notes |
| GUIDE-DIARY-DATE-001 | Date and mood persistence | Diary |
| GUIDE-DIARY-COUNT-001 | Word count and search/date navigation | Diary |
| GUIDE-JOURNAL-TAGS-001 | Tags, editing and persistence | Journal |
| GUIDE-JOURNAL-COUNT-001 | Word count and search/date navigation | Journal |
| GUIDE-VOICE-NOTES-001 | Voice input in Notes | Voice |
| GUIDE-VOICE-DIARY-001 | Voice input in Diary | Voice |
| GUIDE-VOICE-JOURNAL-001 | Voice input in Journal | Voice |
| GUIDE-VOICE-HABITS-001 | Voice input in Habits, where supported | Voice |
| GUIDE-VOICE-PERMISSION-001 | Browser microphone permission behaviour | Voice |
| GUIDE-VOICE-FORMAT-001 | Punctuation, capitalization and wording preservation | Voice |
| GUIDE-VOICE-CORRECTION-001 | ForgeX spelling and correction reuse | Voice |
| GUIDE-APP-SEARCH-001 | Unified search using a synthetic note | Search |

## Current automated coverage

The five original automated visible workflows remain:
- WEB-HABITS-UI-001
- WEB-TASKS-UI-001
- WEB-NOTES-UI-001
- WEB-DIARY-UI-001
- WEB-JOURNAL-UI-001

Stage A Part 6 — Word count is now independently checked by two additional visible workflows:
- WEB-DIARY-WORDCOUNT-001: confirms an empty Diary starts at zero and a synthetic entry with repeated spaces, line breaks and tabs counts as four words; verifies the matching NDD-only saved entry.
- WEB-JOURNAL-WORDCOUNT-001: performs the same checks for Journal.

Both tests use dedicated NDD storage, clear their fixtures in `finally`, and never inspect production entries. The existing guided Diary/Journal count-and-navigation checks remain as a separate user-visible review.

Two Android-only checks remain NEEDS_DEVICE_TEST in web preview.

Historical 29-entry count superseded by the complete 231-entry Parts 1–6 catalog. See docs/NDD_COMPLETE_TEST_CATALOG.md for current test IDs and counts.

## Acceptance criteria

1. Guided prompt appears while the actual feature sandbox remains visible.
2. Prompt names the feature screen, provides actionable steps and expected outcome.
3. User can submit PASS, FAIL or SKIPPED and optional feedback.
4. The response resolves only the matching active request.
5. Stop/abort cancels a pending guided prompt without hanging the controller.
6. Reports distinguish user-confirmed evidence from independently observed evidence.
7. Continuous mode waits for each required human response and then continues.
8. Step-by-step mode completes the guided check and waits for the user's Next action.
9. No browser notification permission is requested automatically.
10. No personal production records are accessed; test examples use synthetic data and NDD sandbox routes.

## Limitations and future work

The current guided checks ask the user to report what they observed. Additional DOM assertions and NDD-store assertions should be added when the relevant feature controls and stable selectors are confirmed. Native notifications, exact alarms, vibration, background/closed-app behaviour and biometric authentication remain Android Stage B tests and cannot pass in browser preview.


## Complete checklist integration (2026-12-19)

The complete Parts 1–6 checklist is now wired into the runner. See [NDD_COMPLETE_TEST_CATALOG.md](./NDD_COMPLETE_TEST_CATALOG.md) for the full ID ranges, expected outcomes, Stage boundaries and Part 3 exclusions.

The runner now contains 231 entries:
- 7 automated visible web checks.
- 20 original guided feature checks.
- 193 additional guided checks covering NDD/session/navigation, Habits, Tasks, Notes, Diary, Journal, reports, isolation, 49 Stage 5A voice checks, execution methodology and Stage A acceptance gates.
- 11 Android-only checks, which return NEEDS_DEVICE_TEST in web preview.

The NDD runner regression test now derives the expected catalogue size and IDs from the extended test catalog and exercises all 213 guided prompts in CI. The test timeout has been increased to accommodate the full run. This expanded test suite still requires CI verification. Stage A remains BLOCKED / NOT VERIFIED until all required CI checks pass and the latest preview is manually inspected. Part 3 features remain outside this Stage A catalog. Preserve **CDD, CDD and BDD**.

## Sequential testing phases — 2026-12-19

Guided checks are deliberately deferred until the seven automated visible web checks pass. The agreed sequence is:

- Phase 1: 7 automated visible web checks.
- Phase 2: 20 original guided checks.
- Phase 3: 193 additional guided checks.
- Phase 4: 11 Android-only checks.

The NDD screen must show the group names and counts, but only the current phase may be executed. Phase 2 remains locked until all seven Phase 1 outcomes are PASS. Phase 3 remains locked until Phase 2 is complete. Android checks are not browser-preview passes. Guided responses must continue to be labelled user-confirmed rather than independently observed.

### 2026-12-19 — Phase 1 progress rendering follow-up
- The NDD Phase 1 progress indicator now uses the persisted Phase 1 session cursor as a lower bound alongside the count of Phase 1 result records, capped at the seven-test suite size. Result rows remain filtered by the Phase 1 test IDs.
- The progress element exposes the stable `ndd-progress` test hook and polite live-region announcement. Playwright runner and recovery assertions now target that hook instead of relying on an unscoped text locator.
- This is a regression repair, not a verification pass. Phase 1 remains blocked until the latest full CI run passes and the matching Cloudflare preview is inspected. No user testing is requested yet.
