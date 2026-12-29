import type { NddTestDefinition } from "./test-controller";
import { nddNavigate } from "./ui-driver";
import { requestNddGuidedCheck } from "./guided-checks";
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";

type Check = {
  id: string;
  title: string;
  screen: string;
  route: string;
  how: string;
  expected: string;
};

const runner = "/__developer/diagnostics";
const habits = "/__developer/habits-sandbox";
const tasks = "/__developer/tasks-sandbox";
const notes = "/__developer/notes-sandbox";
const diary = "/__developer/diary-sandbox";
const journal = "/__developer/journal-sandbox";

const checks: Array<[string, string, string, string, string, string]> = [
  // Part 1.1 — NDD runner and session management
  ["NDD-001","Session start","NDD runner",runner,"Open NDD and press Start.","The session enters Running and records its start time."],
  ["NDD-002","Manual/step-by-step mode","NDD runner",runner,"Select Step-by-step, start, and observe the first test; do not press Next yet.","Exactly one test runs and the runner waits for Next."],
  ["NDD-003","Next button","NDD runner",runner,"Finish one manual test and press Next once.","Only the next catalog test starts."],
  ["NDD-004","Continuous mode","NDD runner",runner,"Select Continuous and start a session.","Tests progress automatically, pausing only for required guided input."],
  ["NDD-005","Mode switching regression","NDD runner",runner,"Select Continuous, then select Step-by-step; inspect the selected control before starting.","Step-by-step remains selected; it never silently reverts to Continuous."],
  ["NDD-006","Pause","NDD runner",runner,"Start Continuous and press Pause while a test is running or between tests.","No subsequent test starts while paused."],
  ["NDD-007","Resume","NDD runner",runner,"Resume the paused session.","Execution continues at the correct next test without duplicating a result."],
  ["NDD-008","Stop","NDD runner",runner,"Stop during execution, including when a guided prompt is open.","Execution stops safely and remaining tests receive accurate statuses."],
  ["NDD-009","Result preservation","NDD runner",runner,"Complete at least two tests, then stop the session.","Completed results remain available after stopping."],
  ["NDD-010","Timeout","NDD runner",runner,"Use the dedicated bounded timeout test when available; do not leave a normal test waiting intentionally.","The test records a timeout and the runner handles it safely."],
  ["NDD-011","Failure isolation","NDD runner",runner,"Use a controlled failing test or report a guided failure, then allow the next test to run.","The failure is recorded and later tests continue without result corruption."],
  ["NDD-012","Session persistence","NDD runner",runner,"Start a session, complete a test, navigate away and return; reload only when the test instructions say it is safe.","Session metadata and completed results are restored or the limitation is reported."],
  ["NDD-013","Interrupted session","NDD runner",runner,"Use the controlled interruption/recovery test; do not force-close the browser during unrelated work.","NDD identifies interruption without inventing a test outcome."],
  ["NDD-014","Progress display","NDD runner",runner,"Complete tests one by one and watch the progress indicator and completed count.","Progress, completed count and current test update visibly."],
  ["NDD-015","Timestamps","NDD runner",runner,"Start and finish a test, then inspect its result details or exported report.","Start and end timestamps are present and chronological."],
  ["NDD-016","Outcome reporting","NDD runner",runner,"Review examples of PASS, FAIL, SKIPPED and interrupted/stopped outcomes in the report.","Each status is displayed accurately and not conflated."],

  // Part 1.2 — exclusive mode and navigation
  ["NAV-001","Enter exclusive mode","NDD runner",runner,"Start an NDD session and try ordinary navigation.","Normal app navigation is restricted while the session is active."],
  ["NAV-002","Block dashboard navigation","NDD runner",runner,"During an active session, attempt to open Dashboard using available navigation.","Dashboard navigation is blocked."],
  ["NAV-003","Block other normal routes","NDD runner",runner,"During an active session, attempt normal Notes, Tasks, Habits, Diary and Journal routes outside approved sandbox navigation.","Normal feature routes are blocked."],
  ["NAV-004","Allow NDD routes","NDD runner",runner,"Use an NDD-approved sandbox route from a test prompt.","Approved NDD sandbox navigation works."],
  ["NAV-005","Return to diagnostics","NDD runner",runner,"Finish a feature workflow and observe the route.","NDD returns to the runner."],
  ["NAV-006","Pause behaviour","NDD runner",runner,"Pause an active session and inspect whether the route guard follows the approved pause policy.","The approved lock behaviour is applied consistently."],
  ["NAV-007","Stop behaviour","NDD runner",runner,"Stop an active session and try normal navigation again.","Exclusive mode is released."],
  ["NAV-008","Completion behaviour","NDD runner",runner,"Complete a short test session and try normal navigation.","Normal navigation is restored."],
  ["NAV-009","Route recovery","NDD runner",runner,"Use a controlled failed feature workflow and observe the recovery route.","NDD returns safely to diagnostics after failure."],
  ["NAV-010","Lazy-loading behaviour","NDD runner",runner,"Open a sandbox feature route that loads lazily and observe the runner/prompt state.","The NDD controller remains mounted and usable while the feature loads."],

  // Part 1.3 — Habits
  ["HAB-001","Open Habits", "Habits",habits,"Open the Habits sandbox from its NDD test prompt.","The Habits screen loads."],
  ["HAB-002","Create habit","Habits",habits,"Create a habit using synthetic NDD-only information and save it.","The test habit appears."],
  ["HAB-003","Habit persistence","Habits",habits,"Reopen or inspect the NDD fixture for the test habit.","Saved fields match the synthetic input."],
  ["HAB-004","Complete habit","Habits",habits,"Mark the synthetic test habit complete for today.","Its completion state changes."],
  ["HAB-005","Habit streak","Habits",habits,"Inspect completion dates and the displayed streak for the synthetic habit.","Streak information agrees with the recorded test dates."],
  ["HAB-006","Edit habit","Habits",habits,"Edit the synthetic habit and save a changed field.","Only the NDD test habit changes."],
  ["HAB-007","Delete habit","Habits",habits,"Delete the synthetic habit using the visible delete action.","It enters the recovery bin."],
  ["HAB-008","Recently Deleted","Habits",habits,"Open Recently Deleted in the Habits sandbox.","The deleted NDD test habit appears."],
  ["HAB-009","Restore habit","Habits",habits,"Restore the synthetic deleted habit.","It returns to the active list."],
  ["HAB-010","Permanent deletion","Habits",habits,"Permanently delete only the NDD synthetic fixture using the recovery-bin control.","The fixture is removed from the NDD store."],
  ["HAB-011","Habit reminder configuration","Habits",habits,"Configure a supported reminder on the synthetic habit, save and reopen it.","Supported reminder settings persist."],
  ["HAB-012","Habit cleanup","Habits",habits,"Finish the Habits test and inspect the NDD fixture area.","All NDD habit fixtures are cleaned up."],

  // Part 1.4 — Tasks and reminders
  ["TASK-001","Open Tasks","Tasks",tasks,"Open the Tasks sandbox from NDD.","The Tasks page loads."],
  ["TASK-002","Today tab","Tasks",tasks,"Select Today and inspect the synthetic test reminders.","Today shows reminders assigned to the current date."],
  ["TASK-003","Upcoming tab","Tasks",tasks,"Select Upcoming and inspect future synthetic reminders.","Upcoming shows future reminders."],
  ["TASK-004","Attention tab","Tasks",tasks,"Select Attention.","The Attention list appears."],
  ["TASK-005","Done tab","Tasks",tasks,"Complete a synthetic reminder and select Done.","Completed reminders appear in Done."],
  ["TASK-006","Create reminder","Tasks",tasks,"Create and save a reminder with a synthetic NDD title and future time.","The reminder becomes visible."],
  ["TASK-007","Saved reminder information","Tasks",tasks,"Reopen the synthetic reminder and compare its saved fields with the form.","Saved values match the entered values."],
  ["TASK-008","Edit reminder","Tasks",tasks,"Change the synthetic reminder title or settings and save.","The updated reminder appears."],
  ["TASK-009","Complete reminder","Tasks",tasks,"Mark the synthetic reminder completed.","It moves to Done."],
  ["TASK-010","Reopen reminder","Tasks",tasks,"Reopen a completed synthetic reminder.","It returns to the appropriate active list."],
  ["TASK-011","Pause reminder","Tasks",tasks,"Pause the synthetic reminder using its supported control.","Its status becomes paused."],
  ["TASK-012","Resume reminder","Tasks",tasks,"Resume the paused synthetic reminder.","Its status becomes active."],
  ["TASK-013","Task search","Tasks",tasks,"Search for the exact synthetic reminder title.","The correct test reminder appears."],
  ["TASK-014","Task filters","Tasks",tasks,"Apply each relevant available task filter to the synthetic fixture set.","Displayed records match the selected filters."],
  ["TASK-015","Reminder deep link","Tasks",tasks,"Open a synthetic reminder through its supported in-app deep link.","The correct reminder opens."],
  ["TASK-016","Alert level settings","Tasks",tasks,"Select Light, Medium and Strong alert levels on a synthetic reminder; save and reopen.","Each supported configuration value persists."],
  ["TASK-017","Reminder sound","Tasks",tasks,"Select a supported sound option, save and reopen the synthetic reminder.","The selected sound value persists."],
  ["TASK-018","Reminder vibration setting","Tasks",tasks,"Change the vibration setting, save and reopen the synthetic reminder.","The selected vibration value persists."],
  ["TASK-019","Snooze configuration","Tasks",tasks,"Configure a supported snooze duration, save and reopen.","The snooze duration persists."],
  ["TASK-020","Early reminder","Tasks",tasks,"Configure an early-reminder value, save and reopen.","The early-reminder value persists."],
  ["TASK-021","Reminder repetition","Tasks",tasks,"Configure repeat unit, interval and duration, save and reopen.","Supported repeat values persist."],
  ["TASK-022","Time picker","Tasks",tasks,"Choose a specific time using the visible time picker and save.","The selected time is saved correctly."],
  ["TASK-023","Midnight rollover","Tasks",tasks,"Use the NDD date-boundary fixture to create a reminder around midnight and inspect its date bucket.","It appears in the correct date bucket; no real reminder is changed."],
  ["TASK-024","Zero-count badges","Tasks",tasks,"Inspect tabs with no matching synthetic reminders.","Zero-count badges are hidden."],
  ["TASK-025","Positive-count badges","Tasks",tasks,"Create a fixture that produces a positive count and inspect the relevant tab badge.","The correct positive count is displayed."],
  ["TASK-026","Task cleanup","Tasks",tasks,"Finish the Tasks tests and inspect the NDD reminder fixtures.","Synthetic reminders are removed."],

  // Part 1.5 — Notes
  ["NOTE-001","Open Notes","Notes",notes,"Open the Notes sandbox from NDD.","The Notes page loads."],
  ["NOTE-002","Create note","Notes",notes,"Create and save a note with synthetic NDD-only title and text.","The note appears."],
  ["NOTE-003","Read saved note","Notes",notes,"Reopen the NDD test note and inspect its content.","Saved content matches the synthetic input."],
  ["NOTE-004","Edit note","Notes",notes,"Change the synthetic note text and save.","Updated content appears."],
  ["NOTE-005","Delete note","Notes",notes,"Delete only the synthetic NDD note.","It is removed from the active list."],
  ["NOTE-006","Rich-text bold","Notes",notes,"Select synthetic text and apply Bold in the visible editor.","Selected text displays bold."],
  ["NOTE-007","Rich-text italic","Notes",notes,"Select synthetic text and apply Italic.","Selected text displays italic."],
  ["NOTE-008","Rich-text underline","Notes",notes,"Select synthetic text and apply Underline.","Selected text displays underlined."],
  ["NOTE-009","Rich-text headings","Notes",notes,"Apply each supported heading level to synthetic note text.","The selected heading formatting renders correctly."],
  ["NOTE-010","Bullet lists","Notes",notes,"Create a bullet list in a synthetic note.","Bullets render correctly."],
  ["NOTE-011","Numbered lists","Notes",notes,"Create a numbered list in a synthetic note.","Numbering renders correctly."],
  ["NOTE-012","Note tags","Notes",notes,"Add one or more synthetic tags to a test note and save.","Tags persist."],
  ["NOTE-013","Note search","Notes",notes,"Search for the exact synthetic note title or phrase.","The correct note appears."],
  ["NOTE-014","Notes cleanup","Notes",notes,"Finish the Notes test and inspect NDD-only fixtures.","NDD note fixtures are removed."],

  // Part 1.6 — Diary
  ["DIA-001","Open Diary","Diary",diary,"Open the Diary sandbox from NDD.","The Diary page loads."],
  ["DIA-002","Create Diary entry","Diary",diary,"Create and save a Diary entry containing synthetic text only.","The entry is saved."],
  ["DIA-003","Read Diary entry","Diary",diary,"Reopen the synthetic Diary entry.","Saved text matches the input."],
  ["DIA-004","Edit Diary entry","Diary",diary,"Change the synthetic Diary content and save.","The updated entry appears."],
  ["DIA-005","Diary date handling","Diary",diary,"Select a test date and save the synthetic entry.","The selected date is saved correctly."],
  ["DIA-006","Diary mood tracking","Diary",diary,"Select a supported mood for the synthetic entry and save.","The selected mood persists."],
  ["DIA-007","Diary word count","Diary",diary,"Enter a known synthetic word sequence and inspect the visible count, including repeated spaces/newlines/tabs.","The displayed word count is accurate."],
  ["DIA-008","Diary search","Diary",diary,"Search for the exact synthetic Diary entry.","The correct entry appears."],
  ["DIA-009","Delete Diary entry","Diary",diary,"Delete only the synthetic NDD Diary entry.","It is removed from the active list."],
  ["DIA-010","Diary cleanup","Diary",diary,"Finish Diary testing and inspect NDD fixtures.","Synthetic Diary data is removed."],

  // Part 1.7 — Journal
  ["JOU-001","Open Journal","Journal",journal,"Open the Journal sandbox from NDD.","The Journal page loads."],
  ["JOU-002","Create Journal entry","Journal",journal,"Create and save a Journal entry with synthetic text only.","The entry is saved."],
  ["JOU-003","Read saved Journal entry","Journal",journal,"Reopen the synthetic Journal entry.","Saved text matches."],
  ["JOU-004","Edit Journal entry","Journal",journal,"Modify the synthetic Journal entry and save.","The updated entry appears."],
  ["JOU-005","Journal tags","Journal",journal,"Add synthetic tags to the test entry and save.","Tags persist."],
  ["JOU-006","Journal word count","Journal",journal,"Enter known synthetic text and inspect the visible word count.","The count is accurate."],
  ["JOU-007","Journal search","Journal",journal,"Search for the synthetic Journal entry.","The correct entry appears."],
  ["JOU-008","Delete Journal entry","Journal",journal,"Delete only the synthetic NDD Journal entry.","It is removed."],
  ["JOU-009","Journal cleanup","Journal",journal,"Finish Journal testing and inspect NDD fixtures.","Synthetic Journal data is removed."],

  // Part 1.8 — Reports and evidence
  ["REP-001","Generate report","NDD report",runner,"Complete at least one test and open Generate/Export report.","A report is generated."],
  ["REP-002","Report test identification","NDD report",runner,"Inspect the generated report's result entries.","Every result includes its test ID."],
  ["REP-003","Report outcomes","NDD report",runner,"Inspect report statuses for the recorded checks.","Outcomes match the runner results."],
  ["REP-004","Report timestamps","NDD report",runner,"Inspect the report's start and finish timestamps.","Start/end timestamps are included."],
  ["REP-005","Technical evidence","NDD report",runner,"Inspect evidence summaries for a completed automated and guided test.","Bounded, useful technical evidence is present."],
  ["REP-006","Report error details","NDD report",runner,"Use a controlled failure/timeout fixture and inspect the report.","Error or timeout details are recorded without personal content."],
  ["REP-007","Partial report","NDD report",runner,"Stop a session after completing some tests and generate its report.","Completed results remain in the partial report."],
  ["REP-008","Report export","NDD report",runner,"Export the report manually and open the downloaded file.","A usable report file is produced."],
  ["REP-009","Report privacy","NDD report",runner,"Inspect the exported report for synthetic-only evidence and absence of personal content.","No personal notes, tasks, Diary or Journal content appears."],
  ["REP-010","No automatic report upload","NDD report",runner,"Inspect the report/export flow and network behaviour during a test session.","Reports are not automatically transmitted."],

  // Part 1.9 — Storage isolation and cleanup
  ["ISO-001","Dedicated NDD namespaces","NDD isolation",runner,"Inspect NDD test storage operations and fixture keys.","Only dedicated dailynova_ndd_* test keys are used."],
  ["ISO-002","No production reads","NDD isolation",runner,"Review adapter/test execution evidence for production-store reads.","Actual user records are never read."],
  ["ISO-003","No production writes","NDD isolation",runner,"Run each sandbox workflow and inspect its storage namespace.","Actual user records are not modified."],
  ["ISO-004","No production deletion","NDD isolation",runner,"Delete synthetic fixtures and inspect the isolation boundary.","Normal user records remain untouched."],
  ["ISO-005","Failure cleanup","NDD isolation",runner,"Run a controlled failing workflow and inspect its NDD fixture store afterward.","Test data is cleaned up after failure."],
  ["ISO-006","Stop cleanup","NDD isolation",runner,"Stop during a sandbox workflow and inspect its fixture store.","Cleanup runs safely after stop."],
  ["ISO-007","Recovery cleanup","NDD isolation",runner,"Use the interrupted-session recovery test and inspect old NDD fixtures.","Stale NDD fixtures are handled safely."],
  ["ISO-008","Repeated sessions","NDD isolation",runner,"Run the same short NDD workflow more than once and inspect the fixture namespace.","Old test data does not accumulate."],
  ["ISO-009","Personal-data protection","NDD isolation",runner,"Inspect reports and diagnostic evidence after the synthetic test run.","Personal content does not appear in diagnostics."],

  // Part 2 — Engineering Stage 5 Part A voice/speech verification.
  ["VOI-001","Microphone control availability","Voice in Notes",notes,"Inspect the Notes voice-input control; repeat in Diary, Journal and supported Habits fields in their dedicated checks.","Microphone control is available wherever voice input is supported."],
  ["VOI-002","User activation required","Voice in Notes",notes,"Open the editor and wait without pressing the microphone control.","Recognition does not start before explicit user activation."],
  ["VOI-003","Start recognition","Voice in Notes",notes,"Press the microphone control and observe the recognition state.","Recognition starts after activation where browser/provider support exists."],
  ["VOI-004","Stop recognition","Voice in Notes",notes,"Start a voice session, then press Stop.","Recognition stops and the interface returns to idle."],
  ["VOI-005","Microphone permission granted","Voice in Notes",notes,"If the browser asks for microphone permission, grant it for this test and dictate a short synthetic sentence.","Voice input works when permission and provider support are available."],
  ["VOI-006","Microphone permission denied","Voice in Notes",notes,"Only if a fresh permission prompt is naturally available, deny it; do not reset unrelated browser permissions.","A clear explanation appears and Notes remains usable."],
  ["VOI-007","Microphone permission revoked","Voice in Notes",notes,"If permission was already revoked or can be tested safely in browser site settings, revisit voice input.","Unavailable permission is handled without crashing."],
  ["VOI-008","Empty voice input","Voice in Notes",notes,"Start and stop recognition without speaking.","No unwanted text is inserted or saved."],
  ["VOI-009","Repeated activation","Voice in Notes",notes,"Start and stop recognition several times with short synthetic phrases.","No duplicate sessions or stuck microphone state occur."],
  ["VOI-010","Voice background behaviour","Voice in Notes",notes,"Start recognition, then stop it or switch away using a supported NDD feature control. Check that listening ends when you leave the voice-input context.","Recognition does not continue unintentionally after leaving the voice-input context."],
  ["VOI-011","Simple sentence recognition","Voice in Notes",notes,"Speak: This is a short Daily Nova test sentence.","Recognized words are captured."],
  ["VOI-012","Long sentence recognition","Voice in Notes",notes,"Speak three connected synthetic sentences at a natural pace.","Text is captured without unexpected loss, subject to provider limitations."],
  ["VOI-013","Question recognition","Voice in Notes",notes,"Speak a synthetic question ending with a clear rising intonation.","Question wording is preserved."],
  ["VOI-014","Number recognition","Voice in Notes",notes,"Speak a short synthetic sentence containing a few numbers.","Numbers are recognized consistently enough for the selected provider."],
  ["VOI-015","Proper-name recognition","Voice in Notes",notes,"Speak a synthetic phrase containing a harmless proper name.","Names are not arbitrarily rewritten."],
  ["VOI-016","Technical-word recognition","Voice in Notes",notes,"Speak a synthetic sentence containing software-development terminology.","Technical terms are handled as well as the provider supports."],
  ["VOI-017","Nigerian English recognition","Voice in Notes",notes,"Speak a normal synthetic sentence using your natural Nigerian English pronunciation.","Recognition quality is recorded honestly without treating provider limits as guaranteed accuracy."],
  ["VOI-018","Natural pauses","Voice in Notes",notes,"Speak two short sentences with a natural pause between them.","Sentence boundaries are handled sensibly."],
  ["VOI-019","Self-correction while speaking","Voice in Notes",notes,"Speak a synthetic phrase, correct one word aloud, and continue.","Discarded words are not unnecessarily duplicated in the final transcript."],
  ["VOI-020","Difficult phrase uncertainty","Voice in Notes",notes,"Use a harmless tongue-twister or unfamiliar synthetic phrase.","Uncertain recognition is not presented as guaranteed accuracy."],
  ["VOI-021","Smart capitalization","Voice formatting",notes,"Dictate a complete synthetic sentence and inspect its first character and proper nouns.","Appropriate capitalization appears."],
  ["VOI-022","Full-stop formatting","Voice formatting",notes,"Dictate one complete sentence and stop.","A suitable sentence-ending full stop appears."],
  ["VOI-023","Comma formatting","Voice formatting",notes,"Dictate a synthetic sentence with a natural introductory pause.","Comma formatting is sensible."],
  ["VOI-024","Question-mark formatting","Voice formatting",notes,"Dictate a clear synthetic question.","A question mark appears where appropriate."],
  ["VOI-025","Paragraph formatting","Voice formatting",notes,"Dictate two separate thoughts with a deliberate pause or paragraph cue supported by the interface.","Paragraph spacing is appropriate where supported."],
  ["VOI-026","No paraphrasing","Voice formatting",notes,"Compare the raw recognition result with the formatted text for a short synthetic phrase.","Original wording is preserved."],
  ["VOI-027","No invented content","Voice formatting",notes,"Dictate one short sentence and compare the saved text with what was spoken.","The formatter does not add new meaning."],
  ["VOI-028","No deleted meaning","Voice formatting",notes,"Dictate a longer synthetic sentence containing several details and compare it with the result.","Important words and meaning are not removed."],
  ["VOI-029","Formatting consistency","Voice formatting",notes,"Repeat the same short synthetic phrase twice under similar conditions.","Formatting is reasonably consistent."],
  ["VOI-030","Learn a local correction","Voice corrections",notes,"Dictate a synthetic phrase containing ForgeX. If the recognizer misspells it, manually correct the inserted word in the editor and save the test entry. Do not enter personal names or private phrases.","The corrected synthetic phrase is eligible for conservative local correction learning; if recognition was already correct, report that learning could not be exercised."],
  ["VOI-031","Reuse a learned correction","Voice corrections",notes,"After VOI-030 has taught a synthetic correction, dictate the same synthetic phrase in a fresh NDD test entry and inspect the spelling.","The locally learned correction is reused without changing unrelated words."],
  ["VOI-032","ForgeX capitalization","Voice corrections",notes,"Dictate the synthetic brand name ForgeX and inspect the final saved spelling.","ForgeX capitalization is retained."],
  ["VOI-033","Number-word ambiguity","Voice corrections",notes,"Test the word three in two different synthetic contexts.","A correction does not blindly replace valid language."],
  ["VOI-034","Correction context sensitivity","Voice corrections",notes,"Use the same ambiguous word in two different synthetic sentences.","Correction does not damage unrelated sentences."],
  ["VOI-035","Invisible correction interface","Voice corrections",notes,"Inspect the normal voice interface without opening developer diagnostics.","The correction engine remains unobtrusive to ordinary users."],
  ["VOI-036","Raw versus saved transcript","Voice corrections",notes,"This is an internal diagnostic comparison; the raw provider transcript is not exposed in the normal user interface. It is reviewed through developer tests, not a user action.","Raw and final text can be compared through developer-only evidence without exposing private content."],
  ["VOI-037","No speech-data model training","Voice privacy",runner,"Read the speech-processing section of the privacy policy. Confirm it says Daily Nova's local formatting and correction logic does not train a shared model, and distinguish that from any processing by the device/browser recognition provider.","Daily Nova does not use personal speech to train a shared model; provider processing is governed separately by the provider's policy."],
  ["VOI-038","Local correction persistence","Voice corrections",notes,"Teach a harmless synthetic correction, restart the preview, and repeat it if the feature supports persistence.","Permitted local corrections persist."],
  ["VOI-039","Online recognition","Voice network behaviour",notes,"With internet available, dictate a synthetic sentence and observe provider availability.","Online recognition works where provider support exists."],
  ["VOI-040","Offline default-provider availability","Voice network behaviour",notes,"Offline recognition is not guaranteed by the approved device/OS or browser provider design. Do not change device-wide connectivity just for this test.","The product does not promise offline recognition; provider-specific offline behaviour is not treated as a Stage 5A acceptance requirement."],
  ["VOI-041","Optional offline model","Voice network behaviour",notes,"No optional offline model has been selected or integrated for Daily Nova. There is no model to install or select in this release.","This check is not applicable by design; no model is installed automatically."],
  ["VOI-042","Optional model removal","Voice network behaviour",notes,"No optional offline model has been selected or integrated for Daily Nova. There is no model to remove or fallback from in this release.","This check is not applicable by design; no model is installed or removed automatically."],
  ["VOI-043","Network interruption","Voice network behaviour",notes,"If safe, interrupt connectivity during a synthetic recognition attempt and observe recovery.","A clear error and recovery path are provided."],
  ["VOI-044","No unexpected voice upload","Voice privacy",runner,"Read the first-use speech disclosure and privacy policy. Confirm that Daily Nova's own formatting/correction work is local, and that audio recognition may be handled by the device/browser provider. Do not assume provider processing is offline.","The disclosure distinguishes local Daily Nova text processing from provider-side audio recognition and does not claim that all audio stays on-device."],
  ["VOI-045","Online provider disclosure","Voice privacy",runner,"Read the first-use speech disclosure before accepting it. Check that it explains that the device/browser recognition provider may process audio and that provider policies apply.","The user is informed about possible external audio processing before recognition starts."],
  ["VOI-046","Voice integration in Notes","Notes voice integration",notes,"Dictate a synthetic phrase in Notes, stop, save, reopen, verify and delete only the NDD fixture.","Voice text reaches the correct editor and persists correctly."],
  ["VOI-047","Voice integration in Diary","Diary voice integration",diary,"Dictate a synthetic phrase in Diary, stop, save, reopen, verify and delete only the NDD fixture.","Voice text reaches the Diary editor and persists correctly."],
  ["VOI-048","Voice integration in Journal","Journal voice integration",journal,"Dictate a synthetic phrase in Journal, stop, save, reopen, verify and delete only the NDD fixture.","Voice text reaches the Journal editor and persists correctly."],
  ["VOI-049","Voice integration in Habits","Habits voice integration",habits,"If a Habits field supports voice, dictate a synthetic phrase, save, reopen and clean up the NDD fixture.","Voice works in supported Habits fields; unsupported fields are recorded accurately."],

  // Part 4 — Android-only tests. These are classified, never simulated as web PASS.
  ["AND-001","Android notification permission","Android device",runner,"Requires an approved Android test build and physical device; inspect actual OS permission state.","Actual Android permission and request outcome are recorded."],
  ["AND-002","Android notification scheduling","Android device",runner,"Requires an approved Android test build; schedule a uniquely identified NDD notification.","Native scheduler acceptance is recorded."],
  ["AND-003","Android notification posting","Android device",runner,"Requires a physical Android device and native instrumentation.","Whether the native notification was posted is observed."],
  ["AND-004","Visible Android notification","Android device",runner,"Requires a physical Android device; inspect the notification shade and confirm what appeared.","Visible presentation is user-confirmed separately from posting."],
  ["AND-005","Timed Android delivery","Android device",runner,"Requires an approved Android build; wait until the scheduled time plus the configured grace period.","Timed delivery is recorded without inferring success from scheduling."],
  ["AND-006","Ongoing NDD notification actions","Android device",runner,"Requires an approved Android build; test Pause, Resume, Stop and Open notification actions.","Each supported action produces the expected NDD state change."],
  ["AND-007","Android exact alarms","Android device",runner,"Requires an approved Android build; inspect exact-alarm permission and actual scheduling.","Native permission and scheduling behaviour are verified."],
  ["AND-008","Android Strong alarm","Android device",runner,"Requires an approved Android build and device; inspect presentation, sound, vibration, snooze and dismissal.","Actual Strong alert behaviour is verified on-device."],
  ["AND-009","Android background operation","Android device",runner,"Requires an approved Android build; test with app backgrounded and screen off.","Background behaviour is verified on-device."],
  ["AND-010","Android process interruption","Android device",runner,"Requires an approved Android build; test restart and distinguish interruption from force-stop.","Recovery and interruption are reported accurately."],
  ["AND-011","Android NDD cleanup","Android device",runner,"Requires an approved Android build; remove only uniquely identified NDD test notifications and fixtures.","NDD test notifications and fixtures are removed without affecting normal reminders."],

  // Part 5 — execution methodology and Part 6 — formal acceptance gates.
  ["METHOD-001","Prepare isolated fixtures","NDD methodology",runner,"Start a sandbox workflow and inspect the synthetic fixture setup.","Test data uses dedicated dailynova_ndd_* keys or isolated stores."],
  ["METHOD-002","Navigate to real feature screen","NDD methodology",runner,"Run a visible feature workflow and observe the destination.","NDD opens the actual feature screen, not a fake status-only screen."],
  ["METHOD-003","Interact through visible controls","NDD methodology",runner,"Observe an automated workflow entering synthetic data and activating controls.","The workflow uses visible feature controls for the tested behaviour."],
  ["METHOD-004","Verify UI and saved state","NDD methodology",runner,"Compare the visible result with the isolated saved fixture after a test.","Both visible outcome and NDD saved state are checked where possible."],
  ["METHOD-005","Record evidence and timestamps","NDD methodology",runner,"Inspect the result after a test finishes.","Test ID, outcome, timestamps and bounded technical evidence are recorded."],
  ["METHOD-006","Cleanup after test","NDD methodology",runner,"Run a test and inspect its fixture namespace after completion.","Synthetic fixtures are removed in success and failure paths."],
  ["METHOD-007","Return and continue","NDD methodology",runner,"Run a feature test in each runner mode.","NDD returns to the runner and advances according to the selected mode."],
  ["METHOD-008","Step-by-step catalog parity","NDD runner",runner,"Run a short sample in Step-by-step and compare the available catalog with Continuous mode.","Both modes use the same test catalog and coverage."],
  ["METHOD-009","Continuous pause/resume/stop","NDD runner",runner,"Run Continuous and exercise Pause, Resume and Stop.","All controls work without corrupting results."],
  ["METHOD-010","Timeout and failure containment","NDD runner",runner,"Use bounded controlled timeout and failure cases.","Timeouts and failures do not corrupt later tests."],
  ["METHOD-011","Outcome semantics","NDD report",runner,"Inspect a PASS, FAIL, NEEDS_DEVICE_TEST, SKIPPED, STOPPED_BY_USER and INTERRUPTED result where available.","Each status is used only for its defined meaning."],
  ["ACC-001","All NDD runner self-tests pass","NDD acceptance",runner,"Review the completed runner self-test results in the NDD report.","All required runner self-tests pass."],
  ["ACC-002","Step-by-step mode acceptance","NDD acceptance",runner,"Review the manual-mode regression results.","Step-by-step runs exactly one test per Start/Next action."],
  ["ACC-003","Continuous mode acceptance","NDD acceptance",runner,"Review the continuous-mode test results.","Continuous mode advances automatically and supports safe controls."],
  ["ACC-004","Pause/resume/stop acceptance","NDD acceptance",runner,"Review pause, resume and stop evidence.","Pause, resume and stop preserve accurate state and results."],
  ["ACC-005","Exclusive mode acceptance","NDD acceptance",runner,"Review route-guard and recovery evidence.","Exclusive Testing Mode blocks and restores navigation correctly."],
  ["ACC-006","Five visible workflows acceptance","NDD acceptance",runner,"Review Habits, Tasks, Notes, Diary and Journal visible workflow results.","All five visible workflows pass with visible and saved-state evidence."],
  ["ACC-007","Cleanup acceptance","NDD acceptance",runner,"Review cleanup results for success, failure, stop and recovery.","Cleanup works in every required exit path."],
  ["ACC-008","Report privacy acceptance","NDD acceptance",runner,"Review the exported report and privacy checks.","Reports contain accurate evidence and no personal content."],
  ["ACC-009","Session recovery acceptance","NDD acceptance",runner,"Review interrupted-session recovery evidence.","Session recovery works and interruptions are reported honestly."],
  ["ACC-010","Desktop Chromium browser suite","NDD acceptance",runner,"Review the latest CI desktop Chromium browser suite result.","Desktop Chromium browser tests pass."],
  ["ACC-011","Mobile Chromium browser suite","NDD acceptance",runner,"Review the latest CI mobile Chromium browser suite result.","Mobile Chromium browser tests pass."],
  ["ACC-012","Unit test suite","NDD acceptance",runner,"Review the latest CI unit-test result.","Unit tests pass."],
  ["ACC-013","FSIE build","NDD acceptance",runner,"Review the latest CI FSIE build result.","FSIE build passes."],
  ["ACC-014","ESLint","NDD acceptance",runner,"Review the latest CI lint result.","ESLint passes."],
  ["ACC-015","Production web build","NDD acceptance",runner,"Review the latest CI production web build result.","Production web build passes."],
  ["ACC-016","Latest preview deployment","NDD acceptance",runner,"Open and manually inspect the latest successful Cloudflare preview deployment.","Latest preview deploys and is manually inspected."],
  ["ACC-017","Android checks remain device-only","NDD acceptance",runner,"Inspect Android result statuses in the NDD diagnostics report.","Android-only checks remain NEEDS_DEVICE_TEST, never browser PASS."],
];

const notApplicableVoiceChecks: Record<string, string> = {
  "VOI-036": "Raw provider transcripts are not exposed in the normal app interface; this is a developer-only comparison and is not a user action.",
  "VOI-040": "Offline recognition is not guaranteed by the approved device/OS and browser provider design, so offline availability is not an acceptance requirement.",
  "VOI-041": "No optional offline speech model has been selected or integrated; there is no model to install or select.",
  "VOI-042": "No optional offline speech model has been selected or integrated; there is no model to remove or fall back from.",
};

const makeGuided = (check: Check): NddTestDefinition => {
  const notApplicableReason = notApplicableVoiceChecks[check.id];
  if (notApplicableReason) return {
    id: check.id,
    label: check.title,
    timeoutMs: 1000,
    run: async ({ recordEvidence }) => {
      recordEvidence(notApplicableReason);
      return {
        outcome: "SKIPPED",
        errorCode: "NOT_APPLICABLE_BY_DESIGN",
        evidence: [notApplicableReason],
      };
    },
  };
  return ({
  id: check.id,
  label: check.title,
  timeoutMs: 30 * 60 * 1000,
  run: async ({ signal, recordEvidence }) => {
    await nddNavigate(check.route, signal);
    const response = await requestNddGuidedCheck({
      testId: check.id,
      title: check.title,
      screen: check.screen,
      instructions: [
        check.how,
        "Use synthetic test information only. Do not open, edit, delete or dictate personal content.",
        "If the feature or capability is unavailable in the current test environment, choose Can't complete and explain the limitation in brief feature-only feedback.",
      ],
      expected: check.expected,
    }, signal);
    if (response.feedback?.trim()) recordEvidence(`User feedback: ${response.feedback.trim().slice(0, 180)}`);
    recordEvidence(response.outcome === "PASS"
      ? "User-confirmed result; this is not independent instrumentation proof."
      : response.outcome === "FAIL"
        ? "User reported that the expected behaviour was not met."
        : "User could not complete this check in the current environment.");
    await nddNavigate(runner, signal);
    return {
      outcome: response.outcome,
      evidence: [`Guided check on ${check.screen}; expected: ${check.expected}`],
      errorCode: response.outcome === "FAIL" ? "USER_REPORTED_FAILURE" : undefined,
    };
  },
  });
};

const normalizedChecks: Check[] = checks.map(([id, title, screen, route, how, expected]) => ({ id, title, screen, route, how, expected }));
const guidedChecks = normalizedChecks.filter((check) => !check.id.startsWith("AND-"));
const deviceChecks = normalizedChecks.filter((check) => check.id.startsWith("AND-"));

const createNddNotificationId = () => 1_870_000_000 + Math.floor(Math.random() * 900_000);

const nativeAndroidCheck = (check: Check): NddTestDefinition => ({
  id: check.id,
  label: check.title,
  timeoutMs: 15_000,
  run: async ({ signal, recordEvidence }) => {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") {
      return { outcome: "NEEDS_DEVICE_TEST", evidence: ["Android-only diagnostic; browser execution cannot prove native behavior."] };
    }
    const id = createNddNotificationId();
    const cleanup = async () => {
      try { await LocalNotifications.cancel({ notifications: [{ id }] }); } catch { /* Safe cleanup. */ }
      try { await LocalNotifications.removeDeliveredNotifications?.({ notifications: [{ id }] }); } catch { /* Safe cleanup. */ }
    };
    try {
      if (signal.aborted) return { outcome: "STOPPED_BY_USER" };
      if (check.id === "AND-001") {
        const permission = await LocalNotifications.checkPermissions();
        recordEvidence("Android notification permission: " + permission.display);
        return { outcome: permission.display === "granted" ? "PASS" : "FAIL", errorCode: permission.display === "granted" ? undefined : "NOTIFICATION_PERMISSION_DENIED" };
      }
      if (check.id === "AND-002") {
        await LocalNotifications.schedule({ notifications: [{ id, title: "Daily Nova diagnostic", body: "Temporary NDD scheduling check.", schedule: { at: new Date(Date.now() + 120_000), allowWhileIdle: true }, extra: { ndd: true } }] });
        const pending = await LocalNotifications.getPending();
        const found = pending.notifications.some((item) => item.id === id);
        recordEvidence(found ? "Native scheduler accepted and retained the isolated pending notification." : "Scheduled notification was absent from the native pending list.");
        return { outcome: found ? "PASS" : "FAIL", errorCode: found ? undefined : "NOTIFICATION_NOT_PENDING" };
      }
      if (check.id === "AND-003") {
        await LocalNotifications.schedule({ notifications: [{ id, title: "Daily Nova diagnostic", body: "Temporary NDD posting check.", schedule: { at: new Date(Date.now() + 1000), allowWhileIdle: true }, extra: { ndd: true } }] });
        const end = Date.now() + 7000;
        while (Date.now() < end && !signal.aborted) {
          const delivered = await LocalNotifications.getDeliveredNotifications();
          if (delivered.notifications.some((item) => item.id === id)) { recordEvidence("Android reports the isolated notification as delivered."); return { outcome: "PASS" }; }
          await new Promise((resolve) => window.setTimeout(resolve, 400));
        }
        if (signal.aborted) return { outcome: "STOPPED_BY_USER" };
        recordEvidence("Android did not report delivery within the bounded observation period.");
        return { outcome: "FAIL", errorCode: "NOTIFICATION_NOT_DELIVERED" };
      }
      if (check.id === "AND-005") {
        const scheduledAt = Date.now() + 3000;
        await LocalNotifications.schedule({ notifications: [{ id, title: "Daily Nova diagnostic", body: "Temporary NDD timed-delivery check.", schedule: { at: new Date(scheduledAt), allowWhileIdle: true }, extra: { ndd: true } }] });
        recordEvidence("Native notification scheduled for " + new Date(scheduledAt).toISOString());
        const deadline = scheduledAt + 6000;
        while (Date.now() < deadline && !signal.aborted) {
          const delivered = await LocalNotifications.getDeliveredNotifications();
          if (delivered.notifications.some((item) => item.id === id)) {
            recordEvidence("Android reports delivery of the timed NDD notification.");
            return { outcome: "PASS" };
          }
          await new Promise((resolve) => window.setTimeout(resolve, 300));
        }
        if (signal.aborted) return { outcome: "STOPPED_BY_USER" };
        recordEvidence("The notification was not reported as delivered within the timed-delivery grace period.");
        return { outcome: "FAIL", errorCode: "TIMED_NOTIFICATION_NOT_DELIVERED" };
      }
      if (check.id === "AND-007") {
        const api = LocalNotifications as typeof LocalNotifications & { checkExactNotificationSetting?: () => Promise<{ exact_alarm?: string }> };
        if (!api.checkExactNotificationSetting) return { outcome: "NEEDS_DEVICE_TEST", evidence: ["Installed plugin does not expose exact-alarm permission inspection."] };
        const setting = await api.checkExactNotificationSetting();
        const state = setting.exact_alarm ?? "unknown";
        recordEvidence("Android exact-alarm permission: " + state);
        return { outcome: state === "denied" ? "FAIL" : "NEEDS_DEVICE_TEST", evidence: [state === "granted" ? "Exact-alarm access is granted, but this API reports permission only; it does not prove AlarmManager exact delivery on the device." : "Exact-alarm permission state is unknown; native exact scheduling remains unverified."] };
      }
      if (check.id === "AND-011") {
        await LocalNotifications.schedule({ notifications: [{ id, title: "Daily Nova diagnostic", body: "Temporary NDD cleanup check.", schedule: { at: new Date(Date.now() + 120_000), allowWhileIdle: true }, extra: { ndd: true } }] });
        await cleanup();
        const pending = await LocalNotifications.getPending();
        const delivered = await LocalNotifications.getDeliveredNotifications();
        const clean = !pending.notifications.some((item) => item.id === id) && !delivered.notifications.some((item) => item.id === id);
        recordEvidence("NDD notification cleanup: " + (clean ? "verified" : "not verified"));
        return { outcome: clean ? "PASS" : "FAIL", errorCode: clean ? undefined : "NDD_CLEANUP_FAILED" };
      }
      return { outcome: "NEEDS_DEVICE_TEST", evidence: ["This OS behavior requires physical Android observation: " + check.expected] };
    } catch (error) {
      if (signal.aborted) return { outcome: "STOPPED_BY_USER" };
      recordEvidence("Native diagnostic error: " + (error instanceof Error ? error.message.slice(0, 160) : "unknown error"));
      return { outcome: "FAIL", errorCode: "NATIVE_ANDROID_DIAGNOSTIC_ERROR" };
    } finally { await cleanup(); }
  },
});

export const extendedGuidedNddTests: NddTestDefinition[] = guidedChecks.map(makeGuided);
export const extendedDeviceNddTests: NddTestDefinition[] = deviceChecks.map(nativeAndroidCheck);
export const extendedGuidedNddCount = guidedChecks.length;
export const extendedDeviceNddCount = deviceChecks.length;
export const extendedNddChecklistCount = normalizedChecks.length;
export const extendedNddChecklistIds = normalizedChecks.map(({ id }) => id);
