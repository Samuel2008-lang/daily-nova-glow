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
  type NddOutcome,
  type NddSession,
} from "@/lib/ndd/session-store";
import {
  NddExecutionController,
  type NddTestDefinition,
} from "@/lib/ndd/test-controller";
import { getReminderBucket, getReminderNavigationTarget, shouldShowReminderCount } from "@/lib/reminder-status";
import type { Task } from "@/lib/storage";
import { buildNddReport } from "@/lib/ndd/report";
import { nddHabitsStore } from "@/lib/ndd/habits-adapter";
import { nddNavigate, nddTypeInto, nddWaitFor, nddClick, nddWaitForText } from "@/lib/ndd/ui-driver";
import { getLocalDateString } from "@/lib/habit-streak";

const tests: NddTestDefinition[] = [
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
        await nddNavigate("/__developer/diagnostics");
      }
    },
  },
  {
    id: "WEB-SBX-001",
    label: "Create and read an isolated reminder fixture",
    timeoutMs: 5000,
    run: async ({ recordEvidence }) => {
      if (!clearNddReminderFixtures()) return { outcome: "FAIL", errorCode: "SANDBOX_CLEAR_FAILED" };
      const created = createNddReminderFixture({ alertLevel: "medium", snoozeMinutes: 10 });
      const found = listNddReminderFixtures().find((item) => item.id === created?.id);
      const passed = Boolean(created && found && found.id === created.id);
      recordEvidence(passed
        ? "A temporary NDD reminder fixture was written and read back from the dedicated NDD namespace."
        : "The temporary NDD reminder fixture could not be read back.");
      return { outcome: passed ? "PASS" : "FAIL", evidence: passed ? ["No production task data was accessed."] : [] };
    },
  },
  {
    id: "WEB-SBX-002",
    label: "Edit reminder settings in the isolated sandbox",
    timeoutMs: 5000,
    run: async ({ recordEvidence }) => {
      const fixture = listNddReminderFixtures()[0];
      if (!fixture) return { outcome: "FAIL", errorCode: "FIXTURE_MISSING" };
      const updated = updateNddReminderFixture(fixture.id, {
        alertLevel: "strong",
        snoozeMinutes: 15,
        reminderBeforeMinutes: 5,
        vibrationEnabled: false,
        repeatEvery: 2,
        repeatUnit: "day",
      });
      const verified = listNddReminderFixtures().find((item) => item.id === fixture.id);
      const passed = Boolean(updated && verified?.alertLevel === "strong"
        && verified.snoozeMinutes === 15 && verified.reminderBeforeMinutes === 5
        && verified.vibrationEnabled === false && verified.repeatEvery === 2
        && verified.repeatUnit === "day");
      recordEvidence(passed
        ? "Alert level, snooze, early reminder, vibration and repeat values persisted in the NDD sandbox."
        : "One or more reminder configuration values did not persist.");
      return { outcome: passed ? "PASS" : "FAIL" };
    },
  },
  {
    id: "WEB-SBX-003",
    label: "Verify pause, complete and reopen fixture states",
    timeoutMs: 5000,
    run: async ({ recordEvidence }) => {
      const fixture = listNddReminderFixtures()[0];
      if (!fixture) return { outcome: "FAIL", errorCode: "FIXTURE_MISSING" };
      const paused = updateNddReminderFixture(fixture.id, { status: "paused" });
      const completed = updateNddReminderFixture(fixture.id, { status: "completed" });
      const reopened = updateNddReminderFixture(fixture.id, { status: "active" });
      const final = listNddReminderFixtures().find((item) => item.id === fixture.id);
      const passed = Boolean(paused && completed && reopened && final?.status === "active");
      recordEvidence(passed
        ? "The isolated fixture transitioned through paused, completed and active states."
        : "The isolated fixture state transition failed.");
      return { outcome: passed ? "PASS" : "FAIL" };
    },
  },
  {
    id: "WEB-SBX-004",
    label: "Clean up temporary NDD reminder data",
    timeoutMs: 5000,
    run: async ({ recordEvidence }) => {
      const cleared = clearNddReminderFixtures();
      const remaining = listNddReminderFixtures().length;
      const passed = cleared && remaining === 0;
      recordEvidence(passed
        ? "The dedicated NDD reminder sandbox is empty after cleanup."
        : "NDD sandbox cleanup did not leave the namespace empty.");
      return { outcome: passed ? "PASS" : "FAIL" };
    },
  },

  {
    id: "WEB-TASKS-001",
    label: "Verify reminder dashboard bucket classification",
    timeoutMs: 5000,
    run: async ({ recordEvidence }) => {
      const now = new Date(2026, 11, 15, 12, 0, 0);
      const fixture = (overrides: Partial<Task> = {}): Task => ({
        id: "ndd-task-fixture",
        title: "NDD test reminder",
        completed: false,
        createdAt: "2026-12-15T00:00:00.000Z",
        ...overrides,
      });
      const actual = [
        getReminderBucket(fixture({ dueDate: "2026-12-15", dueTime: "18:00" }), now),
        getReminderBucket(fixture({ dueDate: "2026-12-16", dueTime: "09:00" }), now),
        getReminderBucket(fixture({ dueDate: "2026-12-14", dueTime: "12:00" }), now),
        getReminderBucket(fixture({ enabled: false, dueDate: "2026-12-16" }), now),
        getReminderBucket(fixture({ completed: true }), now),
        getReminderBucket(fixture(), now),
      ];
      const expected = ["today", "upcoming", "missed", "disabled", "completed", "nodate"];
      const passedBuckets = actual.every((bucket, index) => bucket === expected[index]);
      const navigation = [
        getReminderNavigationTarget(fixture({ dueDate: "2026-12-15", dueTime: "18:00" }), now),
        getReminderNavigationTarget(fixture({ dueDate: "2026-12-16", dueTime: "09:00" }), now),
        getReminderNavigationTarget(fixture({ dueDate: "2026-12-14", dueTime: "12:00" }), now),
        getReminderNavigationTarget(fixture({ enabled: false, dueDate: "2026-12-16" }), now),
        getReminderNavigationTarget(fixture({ completed: true }), now),
        getReminderNavigationTarget(fixture(), now),
      ];
      const expectedNavigation = [
        "today:all", "upcoming:all", "attention:missed",
        "attention:paused", "done:all", "attention:unscheduled",
      ];
      const actualNavigation = navigation.map((item) => `${item.tab}:${item.attentionFilter}`);
      const passed = passedBuckets && actualNavigation.every((item, index) => item === expectedNavigation[index]);
      recordEvidence(passed
        ? "Production reminder grouping and deep-link destination logic correctly mapped synthetic Today, Upcoming, Missed, Paused, Done and Unscheduled fixtures."
        : `Bucket results: ${actual.join(", ")}. Navigation results: ${actualNavigation.join(", ")}.`);
      return { outcome: passed ? "PASS" : "FAIL" };
    },
  },
  {
    id: "WEB-TASKS-002",
    label: "Verify zero-count badges stay hidden",
    timeoutMs: 3000,
    run: async ({ recordEvidence }) => {
      const passed = shouldShowReminderCount(0) === false
        && shouldShowReminderCount(1) === true
        && shouldShowReminderCount(12) === true;
      recordEvidence(passed
        ? "The same positive-count rule used by the Tasks screen hides zero badges and displays positive counts."
        : "The Tasks count badge visibility rule returned an unexpected value.");
      return { outcome: passed ? "PASS" : "FAIL" };
    },
  },
  {
    id: "ANDROID-001",
    label: "Native Android notification delivery",
    timeoutMs: 1000,
    run: async () => ({
      outcome: "NEEDS_DEVICE_TEST",
      evidence: ["A web preview cannot prove Android notification posting or visible delivery."],
    }),
  },
  {
    id: "ANDROID-002",
    label: "Strong alarm, native vibration and background delivery",
    timeoutMs: 1000,
    run: async () => ({
      outcome: "NEEDS_DEVICE_TEST",
      evidence: ["Requires an approved Android build and physical-device verification."],
    }),
  },
];

let sharedNddController: NddExecutionController | null = null;
let sharedContinuousRun: Promise<NddSession> | null = null;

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
  const controllerRef = useRef<NddExecutionController | null>(null);

  useEffect(() => {
    const publishToCurrentPage = (next: NddSession) => {
      setSession(next);
      if (["completed", "failed", "interrupted"].includes(next.state)) setIsExecuting(false);
    };
    const onTestStart = (test: NddTestDefinition) => setRuntimeEvents((items) => [
      ...items.slice(-29), { type: `test-started:${test.id}`, at: new Date().toISOString() },
    ]);
    const onTestFinish = (result: NddSession["results"][number]) => setRuntimeEvents((items) => [
      ...items.slice(-29), { type: `test-finished:${result.testId}:${result.outcome}`, at: result.finishedAt },
    ]);

    if (sharedNddController && session?.sessionId === sharedNddController.getSnapshot().sessionId) {
      sharedNddController.setOptions({ onSessionChange: publishToCurrentPage, onTestStart, onTestFinish });
      setMode(sharedNddController.getSnapshot().mode);
      controllerRef.current = sharedNddController;
      setSession(sharedNddController.getSnapshot());
      setIsExecuting(Boolean(sharedContinuousRun));
      return;
    }

    if (session) setMode(session.mode);
    if (session && ["preparing", "running", "waiting", "paused", "stopping"].includes(session.state)) {
      const interrupted = markNddSessionInterrupted(session);
      saveNddSession(interrupted);
      setSession(interrupted);
      setRuntimeEvents((items) => [...items, { type: "previous-session-interrupted", at: new Date().toISOString() }]);
    }
  // A paused in-memory runner is deliberately reattached when returning to NDD.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createRunner = (selectedMode: "manual" | "continuous") => {
    const nextSession = createNddSession(selectedMode);
    saveNddSession(nextSession);
    const runner = new NddExecutionController(nextSession, tests, {
      onSessionChange: (next) => {
        setSession(next);
        if (["completed", "failed", "interrupted"].includes(next.state)) setIsExecuting(false);
      },
      onTestStart: (test) => setRuntimeEvents((items) => [
        ...items.slice(-29), { type: `test-started:${test.id}`, at: new Date().toISOString() },
      ]),
      onTestFinish: (result) => setRuntimeEvents((items) => [
        ...items.slice(-29), { type: `test-finished:${result.testId}:${result.outcome}`, at: result.finishedAt },
      ]),
    });
    sharedNddController = runner;
    controllerRef.current = runner;
    setSession(nextSession);
    return runner;
  };

  const startManual = async () => {
    if (isExecuting) return;
    const runner = controllerRef.current ?? createRunner("manual");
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
    const runner = controllerRef.current ?? createRunner("continuous");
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
      appVersion: "1.2.0",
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

  if (import.meta.env.MODE !== "development") return null;

  const results = session?.results ?? [];
  const passed = results.filter((item) => item.outcome === "PASS").length;
  const failed = results.filter((item) => item.outcome === "FAIL").length;
  const deviceTests = results.filter((item) => item.outcome === "NEEDS_DEVICE_TEST").length;
  const skipped = results.filter((item) => ["SKIPPED", "STOPPED_BY_USER", "INTERRUPTED"].includes(item.outcome)).length;
  const isPaused = session?.state === "paused";
  const isTerminal = session && ["completed", "failed", "interrupted"].includes(session.state);
  const progress = Math.min(session?.nextTestIndex ?? 0, tests.length);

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
          <p className="text-sm text-muted-foreground">Visible tests with isolated test data and evidence.</p>
        </div>
      </div>

      <Card className="glass mb-4 p-4">
        <div className="mb-3 flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-primary" />
          <p className="font-semibold">NDD test runner</p>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          The runner opens the real feature screen and interacts with visible controls using isolated NDD test data. Your personal records are not used.
        </p>
        <div className="mb-4 flex flex-wrap gap-2">
          <Button size="sm" variant={mode === "manual" ? "default" : "outline"} disabled={isExecuting || Boolean(session && !isTerminal)} onClick={() => setMode("manual")}>Step-by-step</Button>
          <Button size="sm" variant={mode === "continuous" ? "default" : "outline"} disabled={isExecuting || Boolean(session && !isTerminal)} onClick={() => setMode("continuous")}>Continuous</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {!session || isTerminal ? (
            <Button onClick={() => {
              controllerRef.current = null;
              const runner = createRunner(mode);
              if (mode === "manual") void startManual();
              else void startContinuous();
              // Keep the newly created runner for subsequent controls.
              controllerRef.current = runner;
            }} disabled={isExecuting} className="gap-2"><Play className="h-4 w-4" />Start {mode === "manual" ? "tests" : "continuous tests"}</Button>
          ) : mode === "manual" ? (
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
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(progress / tests.length) * 100}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{progress}/{tests.length} tests recorded{session ? ` · Session ${session.state}` : ""}</p>
      </Card>

      <Card className="glass mb-4 p-4">
        <div className="mb-3 flex items-center gap-2"><Database className="h-5 w-5 text-primary" /><h2 className="font-semibold">Web preview feature and logic test suite</h2></div>
        <div className="space-y-3">
          {tests.map((test) => {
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

      <Button className="w-full gap-2" onClick={exportReport} disabled={!session?.results.length}><Download className="h-4 w-4" />Export NDD report</Button>
      <p className="mt-3 text-center text-xs text-muted-foreground">Developer-only preview. Reports are exported only when you press the button.</p>
    </main>
  );
};

export default DeveloperDiagnostics;
