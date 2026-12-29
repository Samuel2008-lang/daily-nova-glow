import { nddNavigate } from "./ui-driver";

export type NddGuidedPrompt = {
  requestId: string;
  testId: string;
  title: string;
  screen: string;
  instructions: string[];
  expected: string;
};

export type NddGuidedResponse = {
  requestId: string;
  outcome: "PASS" | "FAIL" | "SKIPPED";
  feedback?: string;
};

const REQUEST_EVENT = "dailynova:ndd-guided-request";
const RESPONSE_EVENT = "dailynova:ndd-guided-response";

export const requestNddGuidedCheck = (
  prompt: Omit<NddGuidedPrompt, "requestId">,
  signal: AbortSignal,
): Promise<NddGuidedResponse> => new Promise((resolve, reject) => {
  if (signal.aborted) {
    reject(new Error("NDD_TEST_STOPPED"));
    return;
  }
  const requestId = `ndd-guide-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const onResponse = (event: Event) => {
    const response = (event as CustomEvent<NddGuidedResponse>).detail;
    if (!response || response.requestId !== requestId) return;
    cleanup();
    window.dispatchEvent(new CustomEvent("dailynova:ndd-interaction-completed", {
      detail: { testId: prompt.testId },
    }));
    resolve(response);
  };
  const onAbort = () => {
    cleanup();
    reject(new Error("NDD_TEST_STOPPED"));
  };
  const cleanup = () => {
    window.removeEventListener(RESPONSE_EVENT, onResponse);
    signal.removeEventListener("abort", onAbort);
  };
  window.addEventListener(RESPONSE_EVENT, onResponse);
  signal.addEventListener("abort", onAbort, { once: true });
  window.dispatchEvent(new CustomEvent("dailynova:ndd-interaction-required", {
    detail: { testId: prompt.testId, title: prompt.title, screen: prompt.screen },
  }));
  window.dispatchEvent(new CustomEvent<NddGuidedPrompt>(REQUEST_EVENT, {
    detail: { ...prompt, requestId },
  }));
});

type GuidedDefinition = {
  id: string;
  label: string;
  route: string;
  screen: string;
  instructions: string[];
  expected: string;
};

const guidedChecks: GuidedDefinition[] = [
  { id: "GUIDE-TASKS-TABS-001", label: "Guided Tasks tab and list review", route: "/__developer/tasks-sandbox", screen: "Tasks", instructions: ["Open Today, Upcoming, Attention and Done one at a time.", "Check that each tab opens and shows the appropriate list.", "Use only NDD-created test reminders; do not edit personal reminders."], expected: "All four tabs open and display the correct category without errors." },
  { id: "GUIDE-TASKS-FILTERS-001", label: "Guided Tasks Attention filters", route: "/__developer/tasks-sandbox", screen: "Tasks → Attention", instructions: ["Open Attention.", "Try All, Missed, Paused and Unscheduled filters where available.", "Check that the list changes to match the selected filter."], expected: "Each available filter selects the corresponding reminder category." },
  { id: "GUIDE-TASKS-EDIT-001", label: "Guided reminder editing and completion", route: "/__developer/tasks-sandbox", screen: "Tasks", instructions: ["Create a reminder using the visible New control and synthetic text: NDD guided reminder.", "Save it, edit it, then complete and reopen it.", "Confirm it appears in the correct list after each action."], expected: "Create, edit, complete and reopen work and the reminder moves to the correct list." },
  { id: "GUIDE-TASKS-CONFIG-001", label: "Guided reminder configuration review", route: "/__developer/tasks-sandbox", screen: "Tasks reminder editor", instructions: ["Open the NDD test reminder editor.", "Review alert level, sound, vibration, snooze, early reminder and repeat settings.", "Change supported values, save, reopen and confirm they persist."], expected: "Every supported configuration value persists after reopening the test reminder." },
  { id: "GUIDE-TASKS-SEARCH-001", label: "Guided Tasks search and filters", route: "/__developer/tasks-sandbox", screen: "Tasks", instructions: ["Create or use the synthetic NDD guided reminder.", "Search for its exact synthetic title.", "Try the available task filters and any reminder deep link."], expected: "Search, filters and supported reminder navigation return the intended synthetic reminder." },
  { id: "GUIDE-HABITS-EDIT-001", label: "Guided habit edit, streak and recovery", route: "/__developer/habits-sandbox", screen: "Habits", instructions: ["Create a habit named NDD guided habit.", "Edit it, mark it complete, and inspect its completion/streak display.", "Delete it, inspect Recently Deleted, and restore it."], expected: "Habit editing, completion display, deletion and restoration work." },
  { id: "GUIDE-NOTES-FORMAT-001", label: "Guided Notes formatting", route: "/__developer/notes-sandbox", screen: "Notes", instructions: ["Create a note with synthetic text only.", "Try bold, italic, underline, headings, bullet lists and numbered lists where available.", "Save and reopen the note."], expected: "Supported formatting remains visible after saving and reopening." },
  { id: "GUIDE-NOTES-TAGS-001", label: "Guided Notes tags and search", route: "/__developer/notes-sandbox", screen: "Notes", instructions: ["Create a note titled NDD guided tags.", "Add two test tags and save.", "Search for the synthetic title and reopen the note."], expected: "Tags persist and search finds the correct synthetic note." },
  { id: "GUIDE-DIARY-DATE-001", label: "Guided Diary date and mood", route: "/__developer/diary-sandbox", screen: "Diary", instructions: ["Open a diary entry using a test date.", "Enter synthetic text only and select a mood if available.", "Save, reopen and verify the date and mood."], expected: "The selected date, entry and mood persist correctly." },
  { id: "GUIDE-DIARY-COUNT-001", label: "Guided Diary word count and search", route: "/__developer/diary-sandbox", screen: "Diary", instructions: ["Enter this synthetic text: one two three four.", "Check the displayed word count.", "Save and use available search or date navigation to find it."], expected: "Word count is four and the saved synthetic entry can be found." },
  { id: "GUIDE-JOURNAL-TAGS-001", label: "Guided Journal tags and editing", route: "/__developer/journal-sandbox", screen: "Journal", instructions: ["Open today's journal entry.", "Enter synthetic text: NDD guided journal entry.", "Add a test tag, save, reopen and edit the entry."], expected: "Journal entry, tags and edits persist correctly." },
  { id: "GUIDE-JOURNAL-COUNT-001", label: "Guided Journal word count and search", route: "/__developer/journal-sandbox", screen: "Journal", instructions: ["Enter synthetic text: one two three four.", "Check the displayed word count.", "Save and use available search/date navigation to find it."], expected: "Word count is four and the saved synthetic entry can be found." },
  { id: "GUIDE-VOICE-NOTES-001", label: "Guided voice input in Notes", route: "/__developer/notes-sandbox", screen: "Notes", instructions: ["Create a new test note titled NDD voice test.", "On the Android test build, activate the microphone and speak: This is a Daily Nova voice test.", "Stop recognition and check whether the words appear in the editor. If microphone access is unavailable, report that rather than changing device settings."], expected: "Speech text appears in the Notes editor, or the unavailable Android microphone capability is accurately identified." },
  { id: "GUIDE-VOICE-DIARY-001", label: "Guided voice input in Diary", route: "/__developer/diary-sandbox", screen: "Diary", instructions: ["Open a test diary entry.", "If voice input is available, speak: This is a Daily Nova diary voice test.", "Stop recognition and check the inserted text."], expected: "Speech text appears in the Diary editor, or the limitation is accurately reported." },
  { id: "GUIDE-VOICE-JOURNAL-001", label: "Guided voice input in Journal", route: "/__developer/journal-sandbox", screen: "Journal", instructions: ["Open a test journal entry.", "If voice input is available, speak: This is a Daily Nova journal voice test.", "Stop recognition and check the inserted text."], expected: "Speech text appears in the Journal editor, or the limitation is accurately reported." },
  { id: "GUIDE-VOICE-HABITS-001", label: "Guided voice input in Habits", route: "/__developer/habits-sandbox", screen: "Habits", instructions: ["Open the habit editor or any supported voice-input field.", "If voice input is available, speak: Daily Nova habit voice test.", "Check whether the recognized words appear in the intended field."], expected: "Voice input works in the supported Habits field, or its absence is recorded accurately." },
  { id: "GUIDE-VOICE-PERMISSION-001", label: "Guided microphone permission behaviour", route: "/__developer/notes-sandbox", screen: "Notes voice input", instructions: ["Only if a microphone control is available, activate it and observe the browser permission prompt.", "If permission is already granted, do not revoke it just for this test.", "Report whether permission is requested clearly and whether denial is handled without breaking Notes."], expected: "Microphone permission is handled clearly and Notes remains usable when voice is unavailable." },
  { id: "GUIDE-VOICE-FORMAT-001", label: "Guided speech punctuation and formatting", route: "/__developer/notes-sandbox", screen: "Notes voice input", instructions: ["If voice input is available, speak: Hello there. How are you today? I am testing punctuation.", "Inspect capitalization, full stops, commas and question marks.", "Check that the words were not paraphrased or given extra meaning."], expected: "Punctuation is sensible and the spoken wording is preserved." },
  { id: "GUIDE-VOICE-CORRECTION-001", label: "Guided speech correction behaviour", route: "/__developer/notes-sandbox", screen: "Notes voice input", instructions: ["If voice input is available, dictate a synthetic phrase containing the name ForgeX.", "Check the saved spelling and capitalization.", "If recognition mishears it, correct the word and repeat the test phrase to see whether the correction is reused."], expected: "The correction is accurate and does not incorrectly change unrelated words." },
  { id: "GUIDE-APP-SEARCH-001", label: "Guided unified search review", route: "/__developer/notes-sandbox", screen: "Notes and app search", instructions: ["Create a synthetic note titled NDD unified search test.", "Use the app's supported search entry point to find it.", "Check whether the correct result opens."], expected: "Unified search finds the synthetic test item and opens the correct result." },
];

export const guidedNddTests = guidedChecks.map((check) => ({
  id: check.id,
  label: check.label,
  timeoutMs: 30 * 60 * 1000,
  run: async ({ signal, recordEvidence }: { signal: AbortSignal; recordEvidence: (message: string) => void }) => {
    await nddNavigate(check.route, signal);
    const response = await requestNddGuidedCheck({
      testId: check.id,
      title: check.label,
      screen: check.screen,
      instructions: check.instructions,
      expected: check.expected,
    }, signal);
    const feedback = response.feedback?.trim().slice(0, 180);
    recordEvidence(response.outcome === "PASS"
      ? "User confirmed the guided check passed; this is user-confirmed evidence, not independent instrumentation proof."
      : response.outcome === "FAIL"
        ? "User reported that the guided check did not meet the expected result."
        : "User could not complete the guided check in the current test environment.");
    if (feedback) recordEvidence(`User feedback: ${feedback}`);
    await nddNavigate("/__developer/diagnostics", signal);
    return {
      outcome: response.outcome,
      evidence: [`Guided instructions were shown on the ${check.screen} screen.`],
      errorCode: response.outcome === "FAIL" ? "USER_REPORTED_FAILURE" : undefined,
    };
  },
}));
