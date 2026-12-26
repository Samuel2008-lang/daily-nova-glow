# Daily Nova — Complete NDD Test Catalog

Last updated: 2026-12-19
Branch: `setup/development-workspaces`
Status: expanded catalog implemented; verification pending.

## Scope and status meanings

This catalog keeps NDD acceptance and Engineering Stage 5A voice verification distinct. The dedicated Stage 5A runner phase is a focused subset of the existing voice checks, not a new duplicate catalogue.

- **NDD Phase 1 — Automated web checks:** seven visible browser checks using isolated NDD fixtures.
- **Engineering Stage 5A — Voice/speech:** 49 existing `VOI-001`–`VOI-049` checks, moved into their own runner phase so the user receives a specific prompt for each required manual observation. This is separate from NDD Stage A acceptance.
- **Remaining original guided checks:** 13 non-voice checks. Seven older generic `GUIDE-VOICE-*` prompts are superseded by the detailed VOI suite and are not scheduled separately.
- **Remaining additional guided checks:** 144 non-voice checks from the existing extended catalogue.
- **Android device checks:** 11 checks remain device-only and are never marked PASS by a web preview.

`PASS` means independently observed expected behaviour for automated checks. A guided PASS is explicitly user-confirmed evidence, not independent browser proof. `FAIL` records a failed observation. `SKIPPED` means not performed; `NOT_APPLICABLE_BY_DESIGN` is used only for checks excluded by the approved product scope. `NEEDS_DEVICE_TEST` is reserved for native/device checks. `STOPPED_BY_USER` and `INTERRUPTED` remain distinct lifecycle outcomes.

## Catalog size

- 7 automated visible web checks.
- 49 Stage 5A voice/speech checks (45 user-guided; 4 automatically recorded as not applicable by design).
- 13 remaining original non-voice guided checks.
- 144 remaining additional non-voice guided checks.
- 11 Android-only checks.
- **224 unique scheduled runner entries.** The 49 VOI checks are reclassified from the existing 193 extended guided checks; they are not added a second time. The seven older generic voice prompts are excluded to prevent duplicate testing.

The existing extended catalogue still contains 193 guided checks (including the 49 VOI checks) plus 11 Android-only checks. The exact additional test IDs are:

| Checklist area | IDs | Count |
|---|---|---:|
| NDD runner/session management | `NDD-001`–`NDD-016` | 16 |
| Exclusive mode/navigation | `NAV-001`–`NAV-010` | 10 |
| Habits | `HAB-001`–`HAB-012` | 12 |
| Tasks and reminders | `TASK-001`–`TASK-026` | 26 |
| Notes | `NOTE-001`–`NOTE-014` | 14 |
| Diary | `DIA-001`–`DIA-010` | 10 |
| Journal | `JOU-001`–`JOU-009` | 9 |
| Reports and evidence | `REP-001`–`REP-010` | 10 |
| Storage isolation and cleanup | `ISO-001`–`ISO-009` | 9 |
| Stage 5A voice/speech | `VOI-001`–`VOI-049` | 49 |
| Android Stage B | `AND-001`–`AND-011` | 11 |
| Execution methodology | `METHOD-001`–`METHOD-011` | 11 |
| Stage A acceptance gates | `ACC-001`–`ACC-017` | 17 |

Stage 5A execution order is Phase 1's seven automated checks first, followed by the dedicated 49-check voice suite only after all seven pass. Step-by-step mode waits for the user to press Next after each check. Continuous mode advances automatically but pauses at each guided prompt until the user records an outcome. Phase 1 and Stage 5A results remain in the same NDD session and exported report.

## Part 1 — Stage A web-preview tests

### Runner and session
NDD-001 start; NDD-002 manual/step-by-step; NDD-003 Next; NDD-004 continuous; NDD-005 mode-switch regression; NDD-006 pause; NDD-007 resume; NDD-008 stop; NDD-009 result preservation; NDD-010 bounded timeout; NDD-011 failure isolation; NDD-012 session persistence; NDD-013 interrupted session; NDD-014 progress; NDD-015 timestamps; NDD-016 outcome reporting.

### Exclusive mode/navigation
NAV-001 enter exclusive mode; NAV-002 block Dashboard; NAV-003 block normal feature routes; NAV-004 allow approved NDD routes; NAV-005 return to diagnostics; NAV-006 pause policy; NAV-007 stop releases lock; NAV-008 completion restores navigation; NAV-009 route recovery; NAV-010 lazy-loading/controller continuity.

### Feature workflows
- **Habits:** HAB-001 open; HAB-002 create; HAB-003 persistence; HAB-004 complete; HAB-005 streak; HAB-006 edit; HAB-007 delete; HAB-008 Recently Deleted; HAB-009 restore; HAB-010 permanent deletion; HAB-011 reminder configuration; HAB-012 cleanup.
- **Tasks:** TASK-001 open; TASK-002 Today; TASK-003 Upcoming; TASK-004 Attention; TASK-005 Done; TASK-006 create; TASK-007 saved information; TASK-008 edit; TASK-009 complete; TASK-010 reopen; TASK-011 pause; TASK-012 resume; TASK-013 search; TASK-014 filters; TASK-015 deep link; TASK-016 alert level; TASK-017 sound; TASK-018 vibration; TASK-019 snooze; TASK-020 early reminder; TASK-021 repetition; TASK-022 time picker; TASK-023 midnight rollover; TASK-024 hidden zero badges; TASK-025 positive badges; TASK-026 cleanup.
- **Notes:** NOTE-001 open; NOTE-002 create; NOTE-003 read saved note; NOTE-004 edit; NOTE-005 delete; NOTE-006 bold; NOTE-007 italic; NOTE-008 underline; NOTE-009 headings; NOTE-010 bullet lists; NOTE-011 numbered lists; NOTE-012 tags; NOTE-013 search; NOTE-014 cleanup.
- **Diary:** DIA-001 open; DIA-002 create; DIA-003 read; DIA-004 edit; DIA-005 date; DIA-006 mood; DIA-007 word count; DIA-008 search; DIA-009 delete; DIA-010 cleanup.
- **Journal:** JOU-001 open; JOU-002 create; JOU-003 read; JOU-004 edit; JOU-005 tags; JOU-006 word count; JOU-007 search; JOU-008 delete; JOU-009 cleanup.

### Reports and isolation
REP-001 report generation; REP-002 test IDs; REP-003 outcomes; REP-004 timestamps; REP-005 technical evidence; REP-006 errors/timeouts; REP-007 partial report; REP-008 manual export; REP-009 privacy; REP-010 no automatic upload.

ISO-001 dedicated namespaces; ISO-002 no production reads; ISO-003 no production writes; ISO-004 no production deletion; ISO-005 failure cleanup; ISO-006 stop cleanup; ISO-007 recovery cleanup; ISO-008 repeated-session cleanup; ISO-009 personal-data protection.

## Part 2 — Engineering Stage 5 Part A voice/speech verification

The 49 existing voice checks are now a dedicated NDD suite that unlocks after all seven automated Phase 1 web checks pass. Forty-five checks require a user observation; four are automatically recorded as SKIPPED with NOT_APPLICABLE_BY_DESIGN, so the user is not asked to test capabilities that are absent or intentionally unsupported.

- **Activation and permissions:** VOI-001–VOI-010 — control availability, user activation, start/stop, granted/denied/revoked permission handling, empty input, repeated activation and background behaviour.
- **Recognition quality:** VOI-011–VOI-020 — simple/long sentences, questions, numbers, names, technical terms, Nigerian English, pauses, self-correction and uncertain phrases.
- **Smart formatting:** VOI-021–VOI-029 — capitalization, full stops, commas, questions, paragraphs, no paraphrasing, no invented content, no deleted meaning and consistency.
- **Personal corrections:** VOI-030–VOI-038 — local correction learning/reuse, ForgeX capitalization, number-word ambiguity, context sensitivity, unobtrusive interface and local persistence. VOI-036 is automatically not applicable because raw provider transcripts are not exposed in the normal UI.
- **Online/offline and privacy:** VOI-039–VOI-045 — online recognition, network interruption, privacy disclosure and provider processing. VOI-040–VOI-042 are automatically not applicable: offline recognition is not guaranteed, and no optional offline model has been selected or integrated.
- **Feature integration:** VOI-046–VOI-049 — Notes, Diary, Journal and supported Habits voice integration, including save/reopen/cleanup.

Use synthetic phrases only. Do not dictate personal or sensitive speech. The web preview tests the browser recognition path only; it does not prove the native Android SpeechRecognizer path. Native verification requires a separately approved development APK and physical-device testing.

## Part 3 — Features kept outside this Stage A catalog

These remain separate suites or later feature-specific work and are not claimed as covered by Stage A: Dashboard beyond basic shell smoke testing; Timeline; Quotes; App Lock web UI and native biometric authentication; Export formats beyond NDD report export; attachments; location reminders; AdMob; home-screen widgets; native gestures; backup and restore. Native-only behaviours require device testing. Older roadmap proposals do not override current decisions: no cloud sync, account, subscription or automatic diagnostics upload is introduced by this checklist.

## Part 4 — Android Stage B checks

AND-001 notification permission; AND-002 notification scheduling; AND-003 notification posting; AND-004 visible notification; AND-005 timed delivery; AND-006 ongoing NDD notification actions; AND-007 exact alarms; AND-008 Strong alarm presentation/sound/vibration/snooze/dismissal; AND-009 background and screen-off operation; AND-010 process interruption/restart recovery; AND-011 cleanup.

These checks are not simulated in a browser. They must remain `NEEDS_DEVICE_TEST` until an approved Android build and physical-device test. No APK is built by this change.

## Part 5 — Execution methodology

METHOD-001 prepare isolated synthetic fixtures; METHOD-002 navigate to the actual feature screen; METHOD-003 interact through visible controls; METHOD-004 verify visible UI and saved NDD state; METHOD-005 record test ID/outcome/timestamps/bounded evidence; METHOD-006 cleanup after test; METHOD-007 return to runner and continue; METHOD-008 prove Step-by-step and Continuous use the same catalog; METHOD-009 verify Continuous pause/resume/stop; METHOD-010 contain timeout/failure; METHOD-011 preserve distinct outcome semantics.

Guided prompts are not autonomous assertions. Their responses are labelled user-confirmed. Automated checks must independently inspect visible UI and isolated saved state wherever stable selectors/adapters exist. A click or permission grant alone is never a PASS.

## Part 6 — Stage A acceptance gates

ACC-001 all NDD runner self-tests; ACC-002 Step-by-step; ACC-003 Continuous; ACC-004 pause/resume/stop; ACC-005 exclusive mode; ACC-006 all five visible workflows; ACC-007 cleanup after success/failure/stop/recovery; ACC-008 report privacy; ACC-009 session recovery; ACC-010 desktop Chromium; ACC-011 mobile Chromium; ACC-012 unit tests; ACC-013 FSIE build; ACC-014 ESLint; ACC-015 production web build; ACC-016 latest preview deployment and manual inspection; ACC-017 Android checks remain device-only.

Stage A remains **BLOCKED / NOT VERIFIED** until the full CI suite passes and the latest preview is manually inspected. The presence of checklist entries or user confirmations is not evidence that every gate has passed.

## Privacy and release boundaries

- Use only synthetic test content and dedicated `dailynova_ndd_*` namespaces / isolated adapters.
- Never read, edit, export or delete personal productivity content.
- Clean up fixtures on success, failure, stop and recovery.
- Reports must not contain personal notes, reminders, Diary or Journal content.
- No automatic upload of NDD reports.
- Keep development on `setup/development-workspaces`; do not change `main`.
- No APK build, merge, production release or publication without explicit approval.
- Preserve the required methodology phrase **CDD, CDD and BDD**.

## Phased execution rollout — current active scope

The source catalogue retains 231 historical definitions. The active unique schedule contains 224 entries after seven older generic voice prompts are superseded by the detailed VOI suite. NDD must not execute all groups in one session.

1. **Phase 1 — Automated visible web checks (7):** run all seven first. Stage 5A remains locked until every result is PASS.
2. **Engineering Stage 5A — Voice/speech checks (49):** unlocks only after Phase 1 passes. Forty-five checks pause for user observation; four are automatically recorded as NOT APPLICABLE BY DESIGN. Phase 1 results are preserved in the same session and exported report.
3. **Remaining original guided checks (13):** separate non-voice checks; not required for Stage 5A sign-off and not enabled by this focused setup.
4. **Remaining additional guided checks (144):** separate non-voice checks; not required for Stage 5A sign-off and not enabled by this focused setup.
5. **Android device checks (11):** device-only; never executable as browser passes and require separate explicit approval before an Android test build.

The current runner implements Phase 1 and the dedicated Stage 5A suite. The phase overview displays the remaining catalogue groups as later/locked or device-only; their definitions are not evidence that those phases have run. The Phase 1 session is accepted only when all seven outcomes are PASS. Stage 5A requires the user's actual results for all prompted checks; a guided PASS is user-confirmed evidence, not independent browser proof.
