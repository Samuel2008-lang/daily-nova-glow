import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity, ArrowLeft, CheckCircle2, AlertTriangle, Download, Play, Pause,
  Square, RotateCcw, Smartphone, Database, ClipboardCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  clearNddReminderFixtures,
  createNddReminderFixture,
  listNddReminderFixtures,
  updateNddReminderFixture,
} from "@/lib/ndd/reminder-sandbox";
import {
  clearNddSession,
  createNddSession,
  loadNddSession,
  markNddSessionInterrupted,
  saveNddSession,
  NDD_SESSION_CHANGE_EVENT,
  type NddOutcome,
  type NddSession,
} from "@/lib/ndd/session-store";
import {
  NddExecutionController,
  getCircularNddPhaseOrder,
  isNddSuiteAuthorized,
  assertNddSuiteAuthorized,
  getNddSuiteLockReason,
  getNddResultsForNextSuite,
  type NddTestDefinition,
} from "@/lib/ndd/test-controller";
import { getReminderBucket, getReminderNavigationTarget, shouldShowReminderCount } from "@/lib/reminder-status";
import type { Task } from "@/lib/storage";
import { buildNddReport } from "@/lib/ndd/report";
import { nddHabitsStore } from "@/lib/ndd/habits-adapter";
import { nddContentStore } from "@/lib/ndd/content-adapter";
import { nddNavigate, nddReturnToRunner, nddTypeInto, nddTypeIntoEditable, nddWaitFor, nddClick, nddClickButtonText, nddClickTabText, nddWaitForText } from "@/lib/ndd/ui-driver";
import { clearNddTaskFixtures, readNddTaskFixtures } from "@/lib/ndd/tasks-adapter";
import { getLocalDateString } from "@/lib/habit-streak";
import { guidedNddTests } from "@/lib/ndd/guided-checks";
import { extendedGuidedNddTests, extendedDeviceNddTests } from "@/lib/ndd/extended-checks";
import { clearSpeechRecognitionDiagnostics, getSpeechRecognitionDiagnostics, type SpeechRecognitionDiagnostic } from "@/lib/speech-recognition-diagnostics";

const automatedVisibleAppTests: NddTestDefinition[] = [
  {
    id: "WEB-HABITS-UI-001",
    label: "Create and complete a habit through the visible Habits screen",
    timeoutMs: 20000,
    run: async ({ signal, recordEvidence }) => {
      nddHabitsStore.clear();
      nddHabitsStore.clearTrash();
      try {
        await nddNavigate("/__developer/habits-sandbox", signal);
        await nddWaitFor('input[aria-label="New habit"]', signal);
        await nddTypeInto('input[aria-label="New habit"]', "NDD visible habit", signal);
        await nddClick('button[aria-label="Add habit"]', signal);
        await nddWaitForText("NDD visible habit", signal);
        const card = document.querySelector<HTMLElement>("[data-habit-id]");
        if (!card) return { outcome: "FAIL", errorCode: "HABIT_CARD_NOT_RENDERED" };
        const habitId = card.dataset.habitId;
        if (!habitId) return { outcome: "FAIL", errorCode: "HABIT_ID_MISSING" };
        await nddClick(`[data-habit-id="${habitId}"] button[aria-label="Mark as done today"]`, signal);
        await nddWaitForText("Done today", signal);
        const saved = nddHabitsStore.get().find((habit) =>
          habit.id === habitId && habit.name === "NDD visible habit"
          && habit.completedDates.includes(getLocalDateString()));
        const passed = Boolean(saved);
        recordEvidence(passed
          ? "The NDD runner navigated to Habits, typed into the real form, clicked Add habit, marked it done, and verified the saved sandbox record."
          : "The habit appeared in the UI, but its completed state was not verified in NDD-only storage.");
        return { outcome: passed ? "PASS" : "FAIL", errorCode: passed ? undefined : "HABIT_SAVE_NOT_VERIFIED" };
      } catch (error) {
        return { outcome: "FAIL", errorCode: error instanceof Error ? error.message.slice(0, 80) : "HABIT_UI_TEST_ERROR" };
      } finally {
        nddHabitsStore.clear();
        nddHabitsStore.clearTrash();
        // Return from the visible feature route before the controller publishes
        // the result. This avoids relying on a callback owned by a hidden host.
        await nddReturnToRunner();
      }
    },
  },
  {
    id: "WEB-TASKS-UI-001",
    label: "Create and complete a reminder through the visible Tasks screen",
    // This workflow includes navigation, character-by-character editor input,
    // save, tab navigation and a visible completion check. Keep the overall
    // limit comfortably above the individual bounded UI waits below.
    timeoutMs: 45000,
    run: async ({ signal, recordEvidence }) => {
      clearNddTaskFixtures();
      try {
        await nddNavigate("/__developer/tasks-sandbox", signal);
        await nddClickButtonText("New", signal);
        await nddWaitFor('[contenteditable="true"][role="textbox"]', signal);
        await nddTypeIntoEditable('[contenteditable="true"][role="textbox"]', "NDD visible reminder", signal);
        // Choose a fresh, explicit future time through the visible editor control.
        await nddClickButtonText("In 1 hour", signal);
        await nddClickButtonText("Save", signal);
        const created = readNddTaskFixtures().find((task) => task.title === "NDD visible reminder" && !task.completed);
        if (!created) {
          recordEvidence("The reminder editor was opened and Save was activated, but no matching active reminder appeared in NDD-only storage.");
          return { outcome: "FAIL", errorCode: "TASK_CREATE_NOT_VERIFIED" };
        }
        recordEvidence("The visible reminder editor saved the synthetic reminder into isolated NDD task storage.");
        // Use the same bucket calculation as the Tasks screen. A reminder may
        // be Today, Upcoming, or Attention depending on the local clock and the
        // minute precision of the editor's saved due time.
        const target = getReminderNavigationTarget(created);
        const targetLabel = target.tab === "upcoming" ? "Upcoming"
          : target.tab === "attention" ? "Attention"
          : target.tab === "done" ? "Done" : "Today";
        await nddClickTabText(targetLabel, signal);

        // Verify the actual rendered NDD task card rather than matching stale
        // editor text or a toast elsewhere in the document.
        const cardStarted = Date.now();
        let taskCard: HTMLElement | null = null;
        while (Date.now() - cardStarted < 5000 && !signal.aborted) {
          taskCard = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="ndd-task-card"]'))
            .find((item) => item.innerText.includes("NDD visible reminder")) ?? null;
          if (taskCard) break;
          await new Promise<void>((resolve) => window.setTimeout(resolve, 80));
        }
        if (!taskCard) return { outcome: "FAIL", errorCode: "TASK_CARD_NOT_VISIBLE" };
        const checkbox = taskCard.querySelector<HTMLElement>('[role="checkbox"]');
        if (!checkbox) return { outcome: "FAIL", errorCode: "TASK_CARD_CHECKBOX_NOT_FOUND" };
        // Activate the real visible checkbox through the shared UI driver.
        // Verify the resulting saved NDD fixture rather than depending on a
        // particular checkbox library's transient DOM attributes.
        await nddClick('[data-testid="ndd-task-card"] [role="checkbox"]', signal);
        const started = Date.now();
        let completed = false;
        while (Date.now() - started < 5000 && !signal.aborted) {
          completed = readNddTaskFixtures().some((task) => task.id === created.id && task.completed);
          if (completed) break;
          await new Promise<void>((resolve) => window.setTimeout(resolve, 80));
        }
        recordEvidence(completed
          ? "The NDD runner opened Tasks, typed into the visible reminder editor, saved the reminder, completed it from the task card, and verified NDD-only storage."
          : "The reminder was created, but completing it through the visible task card was not verified.");
        return { outcome: completed ? "PASS" : "FAIL", errorCode: completed ? undefined : "TASK_COMPLETE_NOT_VERIFIED" };
      } catch (error) {
        const errorCode = error instanceof Error ? error.message.slice(0, 80) : "TASK_UI_TEST_ERROR";
        recordEvidence("The visible Tasks workflow did not complete: " + errorCode + ".");
        return { outcome: "FAIL", errorCode };
      } finally {
        clearNddTaskFixtures();
        await nddReturnToRunner();
      }
    },
  },
  {
    id: "WEB-NOTES-UI-001",
    label: "Create a note through the visible Notes screen",
    timeoutMs: 20000,
    run: async ({ signal, recordEvidence }) => {
      nddContentStore.clearNotes();
      try {
        await nddNavigate("/__developer/notes-sandbox", signal);
        await nddClickButtonText("New Note", signal);
        await nddTypeInto('input[aria-label="Note topic"]', "NDD preview note", signal);
        await nddTypeInto('textarea[aria-label="Note content"]', "Isolated note editor workflow.", signal);
        await nddClickButtonText("Save Note", signal);
        await nddWaitForText("NDD preview note", signal);
        const saved = nddContentStore.getNotes().some((note) =>
          note.topic === "NDD preview note" && note.content === "Isolated note editor workflow.");
        recordEvidence(saved
          ? "NDD navigated to Notes, typed into the visible topic and content fields, saved the note, and verified the isolated NDD record."
          : "The note editor was used, but the saved NDD record did not match the expected state.");
        return { outcome: saved ? "PASS" : "FAIL", errorCode: saved ? undefined : "NOTE_SAVE_NOT_VERIFIED" };
      } catch (error) {
        return { outcome: "FAIL", errorCode: error instanceof Error ? error.message.slice(0, 80) : "NOTE_UI_TEST_ERROR" };
      } finally {
        nddContentStore.clearNotes();
        await nddReturnToRunner();
      }
    },
  },
  {
    id: "WEB-DIARY-UI-001",
    label: "Create a diary entry through the visible Diary screen",
    timeoutMs: 20000,
    run: async ({ signal, recordEvidence }) => {
      nddContentStore.clearDiaryEntries();
      try {
        await nddNavigate("/__developer/diary-sandbox", signal);
        await nddClickButtonText("Open today", signal);
        await nddTypeInto('textarea[aria-label="Diary entry"]', "Isolated diary editor workflow.", signal);
        await nddClickButtonText("Save Entry", signal);
        const saved = nddContentStore.getDiaryEntries().some((entry) => entry.content === "Isolated diary editor workflow.");
        recordEvidence(saved
          ? "NDD navigated to Diary, typed into the visible entry editor, saved it, and verified the isolated NDD record."
          : "The diary editor was used, but the saved NDD record was not verified.");
        return { outcome: saved ? "PASS" : "FAIL", errorCode: saved ? undefined : "DIARY_SAVE_NOT_VERIFIED" };
      } catch (error) {
        return { outcome: "FAIL", errorCode: error instanceof Error ? error.message.slice(0, 80) : "DIARY_UI_TEST_ERROR" };
      } finally {
        nddContentStore.clearDiaryEntries();
        await nddReturnToRunner();
      }
    },
  },
  {
    id: "WEB-JOURNAL-UI-001",
    label: "Create a journal entry through the visible Journal screen",
    timeoutMs: 20000,
    run: async ({ signal, recordEvidence }) => {
      nddContentStore.clearJournalEntries();
      try {
        await nddNavigate("/__developer/journal-sandbox", signal);
        await nddClickButtonText("Open today", signal);
        await nddTypeInto('textarea[aria-label="Journal entry"]', "Isolated journal editor workflow.", signal);
        await nddClickButtonText("Save Entry", signal);
        const saved = nddContentStore.getJournalEntries().some((entry) => entry.content === "Isolated journal editor workflow.");
        recordEvidence(saved
          ? "NDD navigated to Journal, typed into the visible entry editor, saved it, and verified the isolated NDD record."
          : "The journal editor was used, but the saved NDD record was not verified.");
        return { outcome: saved ? "PASS" : "FAIL", errorCode: saved ? undefined : "JOURNAL_SAVE_NOT_VERIFIED" };
      } catch (error) {
        return { outcome: "FAIL", errorCode: error instanceof Error ? error.message.slice(0, 80) : "JOURNAL_UI_TEST_ERROR" };
      } finally {
        nddContentStore.clearJournalEntries();
        await nddReturnToRunner();
      }
    },
  },
  {
    id: "WEB-DIARY-WORDCOUNT-001",
    label: "Verify Diary word count, whitespace handling and persistence",
    timeoutMs: 20000,
    run: async ({ signal, recordEvidence }) => {
      nddContentStore.clearDiaryEntries();
      try {
        await nddNavigate("/__developer/diary-sandbox", signal);
        await nddWaitFor('[data-testid="diary-word-count"]', signal);
        const initialCount = document.querySelector('[data-testid="diary-word-count"]')?.textContent?.trim();
        await nddClickButtonText("Open today", signal);
        const content = "  alpha   beta\n\ngamma\tdelta!  ";
        await nddTypeInto('textarea[aria-label="Diary entry"]', content, signal);
        await nddClickButtonText("Save Entry", signal);
        await nddWaitFor('[data-testid="diary-word-count"]', signal);
        const savedCount = document.querySelector('[data-testid="diary-word-count"]')?.textContent?.trim();
        const savedEntry = nddContentStore.getDiaryEntries().find((entry) => entry.content === content);
        const passed = initialCount === "0" && savedCount === "4" && Boolean(savedEntry);
        recordEvidence(passed
          ? "Diary word count started at zero, counted four whitespace-separated words despite repeated spaces/newlines/tabs, and matched the isolated saved entry."
          : `Diary word-count mismatch: initial=${initialCount ?? "missing"}, after-save=${savedCount ?? "missing"}, saved=${Boolean(savedEntry)}.`);
        return { outcome: passed ? "PASS" : "FAIL", errorCode: passed ? undefined : "DIARY_WORDCOUNT_MISMATCH" };
      } catch (error) {
        return { outcome: "FAIL", errorCode: error instanceof Error ? error.message.slice(0, 80) : "DIARY_WORDCOUNT_TEST_ERROR" };
      } finally {
        nddContentStore.clearDiaryEntries();
        await nddReturnToRunner();
      }
    },
  },
  {
    id: "WEB-JOURNAL-WORDCOUNT-001",
    label: "Verify Journal word count, whitespace handling and persistence",
    timeoutMs: 20000,
    run: async ({ signal, recordEvidence }) => {
      nddContentStore.clearJournalEntries();
      try {
        await nddNavigate("/__developer/journal-sandbox", signal);
        await nddWaitFor('[data-testid="journal-word-count"]', signal);
        const initialCount = document.querySelector('[data-testid="journal-word-count"]')?.textContent?.trim();
        await nddClickButtonText("Open today", signal);
        const content = "  alpha   beta\n\ngamma\tdelta!  ";
        await nddTypeInto('textarea[aria-label="Journal entry"]', content, signal);
        await nddClickButtonText("Save Entry", signal);
        await nddWaitFor('[data-testid="journal-word-count"]', signal);
        const savedCount = document.querySelector('[data-testid="journal-word-count"]')?.textContent?.trim();
        const savedEntry = nddContentStore.getJournalEntries().find((entry) => entry.content === content);
        const passed = initialCount === "0" && savedCount === "4" && Boolean(savedEntry);
        recordEvidence(passed
          ? "Journal word count started at zero, counted four whitespace-separated words despite repeated spaces/newlines/tabs, and matched the isolated saved entry."
          : `Journal word-count mismatch: initial=${initialCount ?? "missing"}, after-save=${savedCount ?? "missing"}, saved=${Boolean(savedEntry)}.`);
        return { outcome: passed ? "PASS" : "FAIL", errorCode: passed ? undefined : "JOURNAL_WORDCOUNT_MISMATCH" };
      } catch (error) {
        return { outcome: "FAIL", errorCode: error instanceof Error ? error.message.slice(0, 80) : "JOURNAL_WORDCOUNT_TEST_ERROR" };
      } finally {
        nddContentStore.clearJournalEntries();
        await nddReturnToRunner();
      }
    },
  },
];

const stage5aVoiceTests = extendedGuidedNddTests.filter((test) => test.id.startsWith("VOI-"));
const originalGuidedTests = guidedNddTests;
const additionalNonVoiceGuidedTests = extendedGuidedNddTests.filter((test) => !test.id.startsWith("VOI-"));
type NddSuiteId =
  | "phase-1-automated-web"
  | "stage-5a-voice"
  | "phase-2-original-guided"
  | "phase-3-additional-guided"
  | "phase-4-android-device"
  | "run-all";

const VALID_NDD_SUITE_IDS = new Set<NddSuiteId>([
  "phase-1-automated-web",
  "stage-5a-voice",
  "phase-2-original-guided",
  "phase-3-additional-guided",
  "phase-4-android-device",
  "run-all",
]);

const resolveNddSuiteId = (value?: string | null): NddSuiteId =>
  value && VALID_NDD_SUITE_IDS.has(value as NddSuiteId)
    ? (value as NddSuiteId)
    : "phase-1-automated-web";

const getAllUniqueNddTests = (): NddTestDefinition[] => {
  const seen = new Set<string>();
  const combined: NddTestDefinition[] = [];
  for (const test of [
    ...automatedVisibleAppTests,
    ...stage5aVoiceTests,
    ...originalGuidedTests,
    ...additionalNonVoiceGuidedTests,
    ...extendedDeviceNddTests,
  ]) {
    if (!seen.has(test.id)) {
      seen.add(test.id);
      combined.push(test);
    }
  }
  return combined;
};

const getCircularNddTests = (startSuiteId: NddSuiteId): { tests: NddTestDefinition[]; phaseOrder: NddSuiteId[] } => {
  const phaseOrder = nddPhaseGroups.map((group) => group.id as NddSuiteId);
  const requestedStart = startSuiteId === "run-all" ? phaseOrder[0] : startSuiteId;
  const orderedPhaseIds = getCircularNddPhaseOrder(phaseOrder, requestedStart);
  return {
    phaseOrder: orderedPhaseIds,
    tests: orderedPhaseIds.flatMap((phaseId) => getNddSuiteTests(phaseId)),
  };
};

const getNddSuiteTests = (suiteId: NddSuiteId): NddTestDefinition[] => {
  switch (suiteId) {
    case "stage-5a-voice":
      return stage5aVoiceTests;
    case "phase-2-original-guided":
      return originalGuidedTests;
    case "phase-3-additional-guided":
      return additionalNonVoiceGuidedTests;
    case "phase-4-android-device":
      return extendedDeviceNddTests;
    case "run-all":
      return getAllUniqueNddTests();
    default:
      return automatedVisibleAppTests;
  }
};

const getNddSuiteLabel = (suiteId: NddSuiteId): string => {
  switch (suiteId) {
    case "stage-5a-voice":
      return "Engineering Stage 5A — Voice and speech verification";
    case "phase-2-original-guided":
      return "Phase 2 — Remaining original guided checks";
    case "phase-3-additional-guided":
      return "Phase 3 — Additional guided checks";
    case "phase-4-android-device":
      return "Phase 4 — Android device checks";
    case "run-all":
      return "All five NDD phases — 231 checks";
    default:
      return "Phase 1 — Automated visible app checks";
  }
};

const nddPhaseGroups = [
  { id: "phase-1-automated-web", title: "Phase 1 — Automated visible app checks", count: automatedVisibleAppTests.length, detail: "Seven automated checks run first." },
  { id: "stage-5a-voice", title: "Engineering Stage 5A — Voice and speech", count: stage5aVoiceTests.length, detail: "Available immediately; each guided check provides its own instructions." },
  { id: "phase-2-original-guided", title: "Phase 2 — Remaining original guided checks", count: originalGuidedTests.length, detail: "All 20 original guided checks, including the original cross-feature voice observations; separate from Stage 5A sign-off." },
  { id: "phase-3-additional-guided", title: "Phase 3 — Additional guided checks", count: additionalNonVoiceGuidedTests.length, detail: "Separate extended NDD coverage, not required for Stage 5A sign-off." },
  { id: "phase-4-android-device", title: "Phase 4 — Android device checks", count: extendedDeviceNddTests.length, detail: "Requires a separately approved Android test build and physical device." },
] as const;
const totalCatalogTests = nddPhaseGroups.reduce((total, group) => total + group.count, 0);

let sharedNddController: NddExecutionController | null = null;
let sharedContinuousRun: Promise<NddSession> | null = null;

const NDD_NATIVE_NOTIFICATION_ID = 1_860_000_000;
const NDD_NATIVE_ACTION_TYPE = "dailynova_ndd_session_actions";
let nddNativeNotificationSetup: Promise<void> | null = null;

const syncNddNativeNotification = async (session: NddSession): Promise<void> => {
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.getPlatform() !== "android") return;
    const { LocalNotifications } = await import("@capacitor/local-notifications");

    if (!nddNativeNotificationSetup) {
      const setup = (async () => {
        await LocalNotifications.registerActionTypes({
          types: [{
            id: NDD_NATIVE_ACTION_TYPE,
            actions: [
              { id: "pause", title: "Pause" },
              { id: "resume", title: "Resume" },
              { id: "stop", title: "Stop" },
              { id: "open", title: "Open diagnostics" },
            ],
          }],
        });
        await LocalNotifications.createChannel({
          id: "dailynova-ndd-session",
          name: "Daily Nova diagnostics",
          description: "Ongoing status and controls for a developer diagnostics session.",
          importance: 2,
          visibility: 1,
          vibration: false,
          lights: false,
        });
      })();
      nddNativeNotificationSetup = setup.catch((error) => {
        // A transient native setup failure must not poison every later sync.
        nddNativeNotificationSetup = null;
        throw error;
      });
    }
    await nddNativeNotificationSetup;

    const active = ["preparing", "running", "waiting", "paused", "stopping"].includes(session.state);
    if (!active) {
      await LocalNotifications.cancel({ notifications: [{ id: NDD_NATIVE_NOTIFICATION_ID }] });
      await LocalNotifications.removeDeliveredNotifications?.({ notifications: [{ id: NDD_NATIVE_NOTIFICATION_ID }] });
      return;
    }

    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== "granted") return;
    const current = session.nextTestIndex + (session.currentTestId ? 1 : 0);
    const total = session.suiteTestCount ?? 0;
    const status = session.state === "waiting" ? "Waiting for your input" : session.state === "paused" ? "Paused" : session.state === "stopping" ? "Stopping" : "Running";
    const suite = session.suiteLabel || "Developer diagnostics";
    await LocalNotifications.schedule({
      notifications: [{
        id: NDD_NATIVE_NOTIFICATION_ID,
        title: "Daily Nova diagnostics " + status,
        body: suite + " · " + current + "/" + total + " checks",
        channelId: "dailynova-ndd-session",
        actionTypeId: NDD_NATIVE_ACTION_TYPE,
        autoCancel: false,
        smallIcon: "ic_stat_icon_config_sample",
        iconColor: "#ff69b4",
        extra: {
          nddSession: true,
          ongoing: true,
          route: "/__developer/diagnostics",
          sessionId: session.sessionId,
        },
      }],
    });
  } catch (error) {
    console.warn("Could not synchronize the native NDD session notification.", error);
  }
};

const notifyNddMilestone = async (title: string, body: string): Promise<void> => {
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.getPlatform() !== "android") return;
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== "granted") return;
    const id = 1_860_100_000 + (Date.now() % 80_000_000);
    await LocalNotifications.schedule({ notifications: [{
      id,
      title,
      body,
      channelId: "dailynova-ndd-session",
      smallIcon: "ic_stat_icon_config_sample",
      iconColor: "#ff69b4",
      autoCancel: true,
      extra: { nddSession: true, route: "/__developer/diagnostics" },
    }] });
  } catch (error) {
    console.warn("Could not send an NDD milestone notification.", error);
  }
};

if (typeof window !== "undefined") {
  window.addEventListener("dailynova:ndd-notification-action", (event) => {
    const actionId = (event as CustomEvent<{ actionId?: string }>).detail?.actionId;
    const runner = sharedNddController;
    if (!runner) return;
    if (actionId === "pause") runner.pause();
    else if (actionId === "resume") runner.resume();
    else if (actionId === "stop") runner.stop();
  });
}

const outcomeLabel: Record<NddOutcome, string> = {
  PASS: "Passed",
  FAIL: "Failed",
  NEEDS_DEVICE_TEST: "Needs device test",
  SKIPPED: "Skipped",
  STOPPED_BY_USER: "Stopped by user",
  INTERRUPTED: "Interrupted",
};

const outcomeClass: Record<NddOutcome, string> = {
  PASS: "text-green-400",
  FAIL: "text-destructive",
  NEEDS_DEVICE_TEST: "text-yellow-400",
  SKIPPED: "text-muted-foreground",
  STOPPED_BY_USER: "text-muted-foreground",
  INTERRUPTED: "text-yellow-400",
};

const DeveloperDiagnostics = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState<NddSession | null>(() => loadNddSession());
  const [mode, setMode] = useState<"manual" | "continuous">("manual");
  const [isExecuting, setIsExecuting] = useState(false);
  const [runtimeEvents, setRuntimeEvents] = useState<Array<{ type: string; at: string }>>([]);
  const [speechDiagnostics, setSpeechDiagnostics] = useState<readonly SpeechRecognitionDiagnostic[]>(() => getSpeechRecognitionDiagnostics());
  const controllerRef = useRef<NddExecutionController | null>(null);

  useEffect(() => {
    const refreshSpeechDiagnostics = () => setSpeechDiagnostics(getSpeechRecognitionDiagnostics());
    refreshSpeechDiagnostics();
    window.addEventListener("dailynova:speech-diagnostics-change", refreshSpeechDiagnostics);
    return () => window.removeEventListener("dailynova:speech-diagnostics-change", refreshSpeechDiagnostics);
  }, []);

  // Keep visible progress synchronized with the persisted NDD session after
  // feature-route navigation temporarily unmounts this diagnostics page.
  useEffect(() => {
    // The in-memory controller is authoritative while a visible feature workflow
    // temporarily unmounts this page. Fall back to persisted state after reload.
    const syncSession = () => {
      // The persisted snapshot is the cross-route source of truth. The controller
      // can outlive this page and its snapshot may lag during navigation/remount.
      const persisted = loadNddSession();
      setSession(persisted ?? sharedNddController?.getSnapshot() ?? null);
      // A prior session's saved mode must not override a new idle selection.
      setIsExecuting(Boolean(sharedContinuousRun && persisted?.state !== "paused") || Boolean(persisted && ["preparing", "running", "stopping"].includes(persisted.state) && persisted.currentTestId));
    };
    syncSession();
    window.addEventListener(NDD_SESSION_CHANGE_EVENT, syncSession);
    window.addEventListener("storage", syncSession);
    window.addEventListener("pageshow", syncSession);
    window.addEventListener("focus", syncSession);

    // NDD workflows navigate away from this route while the controller keeps
    // running. A route remount can miss a same-document event during that
    // transition, so reconcile against the dedicated persisted session while
    // the diagnostics screen is visible. This reads only the NDD namespace.
    const reconciliationId = window.setInterval(syncSession, 150);
    return () => {
      window.clearInterval(reconciliationId);
      window.removeEventListener(NDD_SESSION_CHANGE_EVENT, syncSession);
      window.removeEventListener("storage", syncSession);
      window.removeEventListener("pageshow", syncSession);
      window.removeEventListener("focus", syncSession);
    };
  }, []);

  useEffect(() => {
    const pauseForNavigation = () => {
      const runner = controllerRef.current ?? sharedNddController;
      const next = runner?.pause();
      if (next) setSession(next);
    };
    const resumePendingCheck = () => {
      const runner = controllerRef.current ?? sharedNddController;
      const next = runner?.resume();
      if (next) setSession(next);
      setIsExecuting(Boolean(sharedContinuousRun));
    };
    window.addEventListener("dailynova:ndd-pause-session", pauseForNavigation);
    window.addEventListener("dailynova:ndd-resume-session", resumePendingCheck);
    return () => {
      window.removeEventListener("dailynova:ndd-pause-session", pauseForNavigation);
      window.removeEventListener("dailynova:ndd-resume-session", resumePendingCheck);
    };
  }, []);

  useEffect(() => {
    const publishToCurrentPage = (next: NddSession) => {
      // Read the just-persisted snapshot so remounted pages never display an
      // older in-memory value after a visible feature workflow returns.
      const current = loadNddSession() ?? next;
      setSession(current);
      void syncNddNativeNotification(current);
      if (["completed", "failed", "interrupted", "paused"].includes(current.state)) setIsExecuting(false);
    };
    const onTestStart = (test: NddTestDefinition) => setRuntimeEvents((items) => [
      ...items.slice(-29), { type: `test-started:${test.id}`, at: new Date().toISOString() },
    ]);
    const onTestFinish = (result: NddSession["results"][number]) => {
      setRuntimeEvents((items) => [
        ...items.slice(-29), { type: `test-finished:${result.testId}:${result.outcome}`, at: result.finishedAt },
      ]);
      if (window.location.pathname !== "/__developer/diagnostics") {
        navigate("/__developer/diagnostics", { replace: true });
      }
    };

    if (sharedNddController) {
      sharedNddController.setOptions({ onSessionChange: publishToCurrentPage, onTestStart, onTestFinish });
      setMode(sharedNddController.getSnapshot().mode);
      controllerRef.current = sharedNddController;
      setSession(loadNddSession() ?? sharedNddController.getSnapshot());
      const persisted = loadNddSession();
      setIsExecuting(Boolean(sharedContinuousRun && persisted?.state !== "paused") || Boolean(persisted && ["preparing", "running", "stopping"].includes(persisted.state) && persisted.currentTestId));
      return;
    }

    if (session) setMode(session.mode);
    if (session && ["preparing", "running", "waiting", "paused", "stopping"].includes(session.state)) {
      const interrupted = markNddSessionInterrupted(session);
      saveNddSession(interrupted);
      setSession(interrupted);
      void syncNddNativeNotification(interrupted);
      setRuntimeEvents((items) => [...items, { type: "previous-session-interrupted", at: new Date().toISOString() }]);
    }
  // A paused in-memory runner is deliberately reattached when returning to NDD.
  }, [navigate]);

  const createRunner = (selectedMode: "manual" | "continuous", suiteId: NddSuiteId = "phase-1-automated-web", testsOverride?: NddTestDefinition[], cyclePhaseOrder?: NddSuiteId[]) => {
    assertNddSuiteAuthorized(suiteId, { phaseOnePassed, stage5aPassed });
    const selectedTests = testsOverride ?? getNddSuiteTests(suiteId);
    const previousSession = loadNddSession();
    const resumeExistingCycle = selectedMode === "continuous"
      && previousSession?.mode === "continuous"
      && previousSession.state === "interrupted"
      && previousSession.suiteId === "run-all"
      && previousSession.cyclePhaseOrder?.length === 5
      && cyclePhaseOrder?.length === 5
      && previousSession.cyclePhaseOrder.every((phaseId, index) => phaseId === cyclePhaseOrder[index]);
    const resumedAt = new Date().toISOString();
    const baseSession: NddSession = resumeExistingCycle && previousSession
      ? {
          ...previousSession,
          state: "preparing",
          finishedAt: undefined,
          currentTestId: undefined,
          stopReason: undefined,
          events: [...previousSession.events, {
            type: "session-resumed-after-process-restart",
            at: resumedAt,
            detail: "Continuous NDD resumed from its persisted next test. Completed results were preserved.",
          }],
        }
      : createNddSession(selectedMode);
    const selectedTestIds = new Set(selectedTests.map((test) => test.id));
    const carriedResults = getNddResultsForNextSuite(
      suiteId,
      previousSession?.state,
      previousSession?.results ?? [],
      selectedTestIds,
    );
    const carryForwardPrerequisites = carriedResults.length > 0;
    const nextSession: NddSession = {
      ...baseSession,
      ...(carryForwardPrerequisites && previousSession ? {
        sessionId: previousSession.sessionId,
        createdAt: previousSession.createdAt,
        results: carriedResults,
        events: [...previousSession.events, {
          type: "suite-started",
          at: baseSession.createdAt,
          detail: `NDD suite "${suiteId}" started while preserving completed prerequisite results.`,
        }],
      } : {}),
      suiteId,
      suiteLabel: cyclePhaseOrder?.length
        ? `Continuous NDD cycle · starts at ${getNddSuiteLabel(cyclePhaseOrder[0])}`
        : getNddSuiteLabel(suiteId),
      suiteTestCount: selectedTests.length,
      cyclePhaseOrder: cyclePhaseOrder ?? (resumeExistingCycle ? previousSession?.cyclePhaseOrder : undefined),
    };
    saveNddSession(nextSession);
    let lastPublishedState = nextSession.state;
    const runner = new NddExecutionController(nextSession, selectedTests, {
      onSessionChange: (next) => {
        if (next.state === "waiting" && lastPublishedState !== "waiting") {
          void notifyNddMilestone(
            "Daily Nova NDD needs your input",
            `${next.currentTestId || "The current check"} is waiting for you. Open Diagnostics to complete it and resume the cycle.`,
          );
        }
        lastPublishedState = next.state;
        setSession(next);
        setIsExecuting(Boolean(sharedContinuousRun) || Boolean(next.currentTestId) || ["preparing", "stopping"].includes(next.state));
        void syncNddNativeNotification(next);
      },
      onTestStart: (test) => setRuntimeEvents((items) => [
        ...items.slice(-29), { type: `test-started:${test.id}`, at: new Date().toISOString() },
      ]),
      onTestFinish: (result) => {
        setRuntimeEvents((items) => [
          ...items.slice(-29), { type: `test-finished:${result.testId}:${result.outcome}`, at: result.finishedAt },
        ]);
        if (cyclePhaseOrder?.length) {
          const phaseIndex = cyclePhaseOrder.findIndex((phaseId) => getNddSuiteTests(phaseId).some((test) => test.id === result.testId));
          if (phaseIndex >= 0) {
            const phaseId = cyclePhaseOrder[phaseIndex];
            const phaseTestIds = new Set(getNddSuiteTests(phaseId).map((test) => test.id));
            const latest = loadNddSession();
            const completedIds = new Set((latest?.results ?? []).map((item) => item.testId));
            if ([...phaseTestIds].every((id) => completedIds.has(id))) {
              const nextPhaseId = cyclePhaseOrder[phaseIndex + 1];
              if (nextPhaseId) {
                void notifyNddMilestone(
                  `${getNddSuiteLabel(phaseId)} completed`,
                  `Starting next: ${getNddSuiteLabel(nextPhaseId)}.`,
                );
              } else {
                void notifyNddMilestone("All five NDD phases completed", "All 231 checks in this continuous cycle have finished. Your report is ready to export.");
              }
            }
          }
        }
        if (window.location.pathname !== "/__developer/diagnostics") {
          navigate("/__developer/diagnostics", { replace: true });
        }
      },
    });
    sharedNddController = runner;
    controllerRef.current = runner;
    setSession(nextSession);
    return runner;
  };

  const startManual = async () => {
    if (isExecuting) return;
    const suiteId: NddSuiteId = resolveNddSuiteId(session?.suiteId);
    const runner = controllerRef.current ?? createRunner("manual", suiteId);
    setIsExecuting(true);
    try {
      const next = await runner.runNext();
      setSession(next);
    } finally {
      setIsExecuting(false);
    }
  };

  const startContinuous = async () => {
    if (isExecuting) return;
    const suiteId: NddSuiteId = resolveNddSuiteId(session?.suiteId);
    const allowedPhaseIds = nddPhaseGroups.map((group) => group.id as NddSuiteId);
    const savedOrder = session?.state === "interrupted" && session.mode === "continuous"
      ? session.cyclePhaseOrder?.filter((phaseId): phaseId is NddSuiteId => allowedPhaseIds.includes(phaseId as NddSuiteId))
      : undefined;
    const resumableCycle = savedOrder?.length === 5
      ? { phaseOrder: savedOrder, tests: savedOrder.flatMap((phaseId) => getNddSuiteTests(phaseId)) }
      : null;
    const runner = controllerRef.current ?? (resumableCycle
      ? createRunner("continuous", "run-all", resumableCycle.tests, resumableCycle.phaseOrder)
      : createRunner("continuous", suiteId));
    setIsExecuting(true);
    try {
      const activeRun = sharedContinuousRun ?? (sharedContinuousRun = runner.runContinuous().finally(() => {
        sharedContinuousRun = null;
      }));
      const next = await activeRun;
      setSession(next);
    } finally {
      if (!sharedContinuousRun) setIsExecuting(false);
    }
  };

  const startSuite = async (suiteId: NddSuiteId) => {
    if (isExecuting) return;
    controllerRef.current = null;
    const cycle = mode === "continuous" ? getCircularNddTests(suiteId) : null;
    const runner = cycle
      ? createRunner("continuous", "run-all", cycle.tests, cycle.phaseOrder)
      : createRunner(mode, suiteId);
    controllerRef.current = runner;
    setIsExecuting(true);
    try {
      if (mode === "manual") {
        setSession(await runner.runNext());
      } else {
        const activeRun = runner.runContinuous().finally(() => {
          sharedContinuousRun = null;
        });
        sharedContinuousRun = activeRun;
        setSession(await activeRun);
      }
    } finally {
      if (!sharedContinuousRun) setIsExecuting(false);
    }
  };
  const pause = () => {
    const next = controllerRef.current?.pause();
    if (next) setSession(next);
  };

  const resume = () => {
    const next = controllerRef.current?.resume();
    if (next) setSession(next);
    setIsExecuting(Boolean(sharedContinuousRun));
  };

  const stop = () => {
    const next = controllerRef.current?.stop();
    if (next) setSession(next);
  };

  const reset = () => {
    if (isExecuting) return;
    controllerRef.current = null;
    sharedNddController = null;
    sharedContinuousRun = null;
    setSession(null);
    clearNddSession();
    clearNddReminderFixtures();
  };

  const exportReport = () => {
    if (!session) return;
    const report = buildNddReport(session, runtimeEvents, {
      generatedAt: new Date().toISOString(),
      appVersion: "1.2.1",
      buildMode: import.meta.env.MODE,
      platform: navigator.platform,
    });
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `daily-nova-ndd-report-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const phaseOneTestIds = new Set(automatedVisibleAppTests.map((test) => test.id));
  const stage5aTestIds = new Set(stage5aVoiceTests.map((test) => test.id));
  const phaseOneResults = (session?.results ?? []).filter((result) => phaseOneTestIds.has(result.testId));
  const stage5aResults = (session?.results ?? []).filter((result) => stage5aTestIds.has(result.testId));
  const phaseOnePassed = phaseOneResults.length === automatedVisibleAppTests.length
    && phaseOneResults.every((result) => result.outcome === "PASS");
  const stage5aPassed = stage5aResults.length === stage5aVoiceTests.length
    && stage5aResults.every((result) => result.outcome === "PASS"
      || (result.outcome === "SKIPPED" && result.errorCode === "NOT_APPLICABLE_BY_DESIGN"));
  const activeSuiteId: NddSuiteId = resolveNddSuiteId(session?.suiteId);
  const activeTests = getNddSuiteTests(activeSuiteId);
  const activeTestIds = new Set(activeTests.map((test) => test.id));
  const results = (session?.results ?? []).filter((result) => activeTestIds.has(result.testId));
  const passed = results.filter((item) => item.outcome === "PASS").length;
  const failed = results.filter((item) => item.outcome === "FAIL").length;
  const deviceTests = results.filter((item) => item.outcome === "NEEDS_DEVICE_TEST").length;
  const skipped = results.filter((item) => ["SKIPPED", "STOPPED_BY_USER", "INTERRUPTED"].includes(item.outcome)).length;
  const isPaused = session?.state === "paused";
  const isTerminal = session && ["completed", "failed", "interrupted"].includes(session.state);
  const progress = Math.min(Math.max(results.length, session?.nextTestIndex ?? 0), activeTests.length);
  const stage5aReady = phaseOnePassed && stage5aResults.length === 0 && activeSuiteId !== "stage-5a-voice";
  const phaseGroups = nddPhaseGroups.map((group) => {
    const testIds = new Set(getNddSuiteTests(group.id as NddSuiteId).map((test) => test.id));
    const groupResults = (session?.results ?? []).filter((result) => testIds.has(result.testId));
    const status = groupResults.length >= group.count
      ? groupResults.some((result) => result.outcome === "FAIL") ? "REVIEW" : "COMPLETE"
      : groupResults.length > 0 ? "IN PROGRESS" : "AVAILABLE";
    return { ...group, status };
  });

  return (
    <main className="container mx-auto max-w-3xl px-4 py-8 pb-24 md:pt-24">
      <div className="mb-6 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => {
          const historyIndex = window.history.state?.idx;
          if (typeof historyIndex === "number" && historyIndex > 0) navigate(-1);
          else navigate("/");
        }} aria-label="Go back"><ArrowLeft className="h-5 w-5" /></Button>
        <div>
          <div className="flex items-center gap-2 text-primary"><Activity className="h-5 w-5" /><span className="text-xs font-semibold uppercase tracking-wider">Developer tools</span></div>
          <h1 className="text-2xl font-bold">Nova Developer Diagnostics</h1>
          <p className="text-sm text-muted-foreground">Phased verification with isolated test data and evidence.</p>
        </div>
      </div>

      <Card className="glass mb-4 p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-semibold">NDD testing phases</h2>
          <span className="text-xs text-muted-foreground">{totalCatalogTests} catalogued tests</span>
        </div>
        <p className="mb-3 text-sm text-muted-foreground">
          Complete the seven automated app checks first. When all seven pass, Stage 5A unlocks with 49 voice checks. NDD will take you to the relevant feature screen and show the exact action it needs you to perform.
        </p>
        <div className="space-y-3">
          {phaseGroups.map((group) => (
            <div key={group.id} className="flex items-start justify-between gap-3 rounded-lg border border-border/40 p-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">{group.title}</p>
                <p className="text-xs text-muted-foreground">{group.count} tests · {group.detail}</p>
              </div>
              <span className={`shrink-0 text-[10px] font-semibold uppercase tracking-wide ${group.status === "ACTIVE" || group.status === "READY" || group.status === "COMPLETE" ? "text-green-400" : group.status === "REVIEW" ? "text-yellow-400" : "text-muted-foreground"}`}>{group.status}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="glass mb-4 p-4">
        <div className="mb-3 flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-primary" />
          <p className="font-semibold">NDD test runner</p>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          {activeSuiteId === "stage-5a-voice"
            ? "Stage 5A is a guided voice/speech test suite. Each test takes you to the correct feature and pauses for your observation. Use synthetic phrases only; never dictate personal or sensitive content."
            : "Phase 1 runs seven automated visible app checks using isolated NDD test data. Your personal notes, tasks, habits, Diary and Journal records are not used."}
        </p>
        <div className="mb-4 flex flex-wrap gap-2">
          <Button size="sm" aria-pressed={mode === "manual"} variant={mode === "manual" ? "default" : "outline"} disabled={isExecuting || Boolean(session && !isTerminal)} onClick={() => setMode("manual")}>Step-by-step</Button>
          <Button size="sm" aria-pressed={mode === "continuous"} variant={mode === "continuous" ? "default" : "outline"} disabled={isExecuting || Boolean(session && !isTerminal)} onClick={() => setMode("continuous")}>Continuous</Button>
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {nddPhaseGroups.map((group) => {
            const prereqs = { phaseOnePassed, stage5aPassed };
            const lockReason = getNddSuiteLockReason(group.id, prereqs);
            const authorized = lockReason === null;
            return (
              <Button
                key={group.id}
                size="sm"
                variant={activeSuiteId === group.id ? "secondary" : "outline"}
                disabled={!authorized || isExecuting || Boolean(session && !isTerminal)}
                title={lockReason ?? undefined}
                onClick={() => void startSuite(group.id)}
              >
                {group.title.split(" — ")[0]} ({group.count}){!authorized ? " 🔒" : ""}
              </Button>
            );
          })}
          {(() => {
            const lockReason = getNddSuiteLockReason("run-all", { phaseOnePassed, stage5aPassed });
            const authorized = lockReason === null;
            return (
              <Button
                size="sm"
                variant={activeSuiteId === "run-all" ? "secondary" : "outline"}
                disabled={!authorized || isExecuting || Boolean(session && !isTerminal)}
                title={lockReason ?? undefined}
                onClick={() => void startSuite("run-all")}
              >
                Run All App Checks ({getAllUniqueNddTests().length}){!authorized ? " 🔒" : ""}
              </Button>
            );
          })()}
        </div>
        <div className="flex flex-wrap gap-2">
          {!session || (isTerminal && activeSuiteId === "phase-1-automated-web" && !phaseOnePassed) ? (
            <Button onClick={() => void startSuite("phase-1-automated-web")} disabled={isExecuting} className="gap-2"><Play className="h-4 w-4" />Start Phase 1 checks</Button>
          ) : stage5aReady ? (
            <Button onClick={() => void startSuite("stage-5a-voice")} disabled={isExecuting} className="gap-2"><Play className="h-4 w-4" />Start Stage 5A voice checks</Button>
          ) : session && !isTerminal ? mode === "manual" ? (
            <>
              {isPaused ? (
                <Button onClick={resume} className="gap-2"><Play className="h-4 w-4" />Resume session</Button>
              ) : (
                <>
                  <Button onClick={() => void startManual()} disabled={isExecuting || session.state === "completed" || session.state === "interrupted"} className="gap-2"><Play className="h-4 w-4" />{progress === 0 ? "Start test" : "Next test"}</Button>
                  <Button variant="outline" onClick={pause} disabled={isExecuting} className="gap-2"><Pause className="h-4 w-4" />Pause</Button>
                </>
              )}
              <Button variant="outline" onClick={stop} disabled={["completed", "failed", "interrupted"].includes(session.state)} className="gap-2"><Square className="h-4 w-4" />Stop</Button>
            </>
          ) : (
            <>
              {isPaused ? (
                <Button onClick={resume} className="gap-2"><Play className="h-4 w-4" />Resume</Button>
              ) : !isExecuting ? (
                <Button onClick={() => void startContinuous()} disabled={session.state === "completed" || session.state === "interrupted"} className="gap-2"><Play className="h-4 w-4" />Continue testing</Button>
              ) : (
                <Button onClick={pause} className="gap-2"><Pause className="h-4 w-4" />Pause</Button>
              )}
              <Button variant="outline" onClick={stop} disabled={["completed", "failed", "interrupted"].includes(session.state)} className="gap-2"><Square className="h-4 w-4" />Stop</Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{stage5aPassed ? "Stage 5A checks are recorded. Export the report to preserve the results." : "This suite has ended. Review the report; reset the session if you need to run it again."}</p>
          )}
          {session && <Button variant="ghost" onClick={reset} disabled={isExecuting} className="gap-2"><RotateCcw className="h-4 w-4" />Reset session</Button>}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div><p className="text-green-400 font-semibold">{passed}</p><p className="text-xs text-muted-foreground">Passed</p></div>
          <div><p className="text-destructive font-semibold">{failed}</p><p className="text-xs text-muted-foreground">Failed</p></div>
          <div><p className="text-yellow-400 font-semibold">{deviceTests}</p><p className="text-xs text-muted-foreground">Needs device test</p></div>
          <div><p className="font-semibold">{skipped}</p><p className="text-xs text-muted-foreground">Skipped / stopped</p></div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-background/70">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(progress / activeTests.length) * 100}%` }} />
        </div>
        <p data-testid="ndd-progress" aria-live="polite" className="mt-2 text-xs text-muted-foreground">{progress}/{activeTests.length} tests recorded{session ? ` · ${session.suiteLabel ?? getNddSuiteLabel(activeSuiteId)} · ${session.state}` : ""}</p>
      </Card>

      <Card className="glass mb-4 p-4">
        <div className="mb-3 flex items-center gap-2"><Database className="h-5 w-5 text-primary" /><h2 className="font-semibold">{getNddSuiteLabel(activeSuiteId)}</h2></div>
        <div className="space-y-3">
          {activeTests.map((test) => {
            const result = results.find((item) => item.testId === test.id);
            const current = session?.currentTestId === test.id && isExecuting;
            return (
              <div key={test.id} className="flex items-start gap-3 border-b border-border/30 pb-3 last:border-0 last:pb-0">
                {result?.outcome === "PASS" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-400" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-yellow-400" />}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{test.id} · {test.label}</p>
                  <p className="text-xs text-muted-foreground">{result?.evidence.join(" ") || (current ? "Executing test…" : "Waiting to run.")}</p>
                </div>
                <span className={`shrink-0 text-xs ${result ? outcomeClass[result.outcome] : "text-muted-foreground"}`}>
                  {result ? outcomeLabel[result.outcome] : current ? "Running" : "Pending"}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="glass mb-4 p-4">
        <div className="mb-2 flex items-center gap-2"><Smartphone className="h-5 w-5 text-yellow-400" /><h2 className="font-semibold">Android verification boundary</h2></div>
        <p className="text-sm text-muted-foreground">
          Native notification delivery, exact alarms, Strong alarm presentation, vibration and background behaviour cannot be passed by a browser preview. They are explicitly recorded as needing a device test.
        </p>
      </Card>

      <Card className="glass mb-4 p-4">
        <h2 className="mb-2 font-semibold">Session activity</h2>
        <p className="mb-3 text-xs text-muted-foreground">Only test IDs, event types and timestamps are included. Personal app content is not collected.</p>
        {runtimeEvents.length === 0 ? <p className="text-sm text-muted-foreground">No activity recorded yet.</p> : runtimeEvents.slice(-8).map((event, index) => (
          <p key={`${event.at}-${index}`} className="mt-1 text-xs text-muted-foreground">{event.type} · {new Date(event.at).toLocaleTimeString()}</p>
        ))}
      </Card>

      <Card className="glass mb-4 p-4" data-testid="speech-diagnostics-panel">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Speech repetition diagnostics</h2>
          <span className="text-xs text-muted-foreground">{speechDiagnostics.length}/100 events · memory only</span>
        </div>
        <p className="mb-3 text-xs text-muted-foreground">
          Speak a short synthetic phrase, stop, and compare Provider → Formatted → Insertion. Only lengths and repetition counts are shown; transcript text, audio and personal content are never saved or exported.
        </p>
        <div className="mb-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => clearSpeechRecognitionDiagnostics()} disabled={speechDiagnostics.length === 0}>Clear diagnostics</Button>
          <Button size="sm" variant="outline" onClick={() => {
            const blob = new Blob([JSON.stringify({ generatedAt: new Date().toISOString(), events: speechDiagnostics }, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `daily-nova-speech-diagnostics-${new Date().toISOString().slice(0, 10)}.json`;
            link.click();
            URL.revokeObjectURL(url);
          }} disabled={speechDiagnostics.length === 0}>Export metadata</Button>
        </div>
        {speechDiagnostics.length === 0 ? (
          <p className="text-sm text-muted-foreground">No speech events yet. Run a short voice test to populate this panel.</p>
        ) : (
          <div className="max-h-72 space-y-2 overflow-y-auto" aria-live="polite">
            {speechDiagnostics.slice(-30).map((event, index) => (
              <div key={`${index}-${event.source}-${event.stage}`} className="rounded-md border border-border/40 p-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{event.source} · {event.phase} · {event.stage}</span>
                  <span className={event.repeatedPhrasePatternCount > 0 ? "text-yellow-400" : "text-muted-foreground"}>
                    {event.repeatedPhrasePatternCount} repeated pattern(s)
                  </span>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {event.candidateCount} candidate(s) · {event.selectedLength} characters · {event.changedFromPrevious ? "changed" : "unchanged"} from previous same-stage event
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Button className="w-full gap-2" onClick={exportReport} disabled={!session?.results.length}><Download className="h-4 w-4" />Export NDD report</Button>
      <p className="mt-3 text-center text-xs text-muted-foreground">Developer diagnostics. Reports are exported only when you press the button.</p>
    </main>
  );
};

export default DeveloperDiagnostics;
