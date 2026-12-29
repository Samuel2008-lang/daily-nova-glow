import {
  appendNddEvent,
  appendNddResult,
  saveNddSession,
  type NddSession,
  type NddTestResult,
  type NddOutcome,
} from "./session-store";

export type NddTestContext = {
  sessionId: string;
  testId: string;
  signal: AbortSignal;
  recordEvidence: (message: string) => void;
  /** Waits until the session is resumed. Resolves false if the session is stopped. */
  waitIfResumed: () => Promise<boolean>;
  waitUntil: (expectedAt: string, gracePeriodMs: number) => Promise<"elapsed" | "cancelled">;
};

export type NddTestDefinition = {
  id: string;
  label: string;
  timeoutMs: number;
  run: (context: NddTestContext) => Promise<{
    outcome: NddOutcome;
    evidence?: string[];
    errorCode?: string;
  }>;
};

export type NddExecutionOptions = {
  onSessionChange?: (session: NddSession) => void;
  onTestStart?: (test: NddTestDefinition) => void;
  onTestFinish?: (result: NddTestResult) => void;
};

const isoNow = () => new Date().toISOString();
const MAX_TIMEOUT_MS = 30 * 60 * 1000;
const MAX_GRACE_MS = 10 * 60 * 1000;
const TERMINAL_STATES = new Set(["completed", "failed", "interrupted"]);

const publish = (session: NddSession, options: NddExecutionOptions) => {
  saveNddSession(session);
  options.onSessionChange?.(session);
};

export const waitForNddDeadline = (
  expectedAt: string,
  gracePeriodMs: number,
  signal: AbortSignal,
): Promise<"elapsed" | "cancelled"> => {
  const expectedTime = new Date(expectedAt).getTime();
  if (!Number.isFinite(expectedTime)) return Promise.reject(new Error("Invalid expected time."));
  const boundedGrace = Math.max(0, Math.min(gracePeriodMs, MAX_GRACE_MS));
  const remaining = Math.max(0, expectedTime + boundedGrace - Date.now());

  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve("cancelled");
      return;
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve("elapsed");
    }, remaining);
    const onAbort = () => {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      resolve("cancelled");
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
};

/**
 * Owns one NDD session's execution lifecycle. Pause is cooperative: test
 * definitions must call context.waitIfResumed() before continuing after an
 * awaited external event. Stop aborts the shared signal immediately.
 */
export class NddExecutionController {
  private session: NddSession;
  private readonly tests: NddTestDefinition[];
  private options: NddExecutionOptions;
  private readonly abortController = new AbortController();
  private paused = false;
  private stopped = false;
  private running = false;
  private resumeWaiters: Array<() => void> = [];

  constructor(session: NddSession, tests: NddTestDefinition[], options: NddExecutionOptions = {}) {
    this.session = session;
    this.tests = tests;
    this.options = options;
  }

  getSnapshot(): NddSession {
    return this.session;
  }

  setOptions(options: NddExecutionOptions): void {
    this.options = { ...this.options, ...options };
  }

  isPaused(): boolean {
    return this.paused;
  }

  isStopped(): boolean {
    return this.stopped;
  }

  pause(): NddSession {
    if (this.stopped || TERMINAL_STATES.has(this.session.state) || this.paused) return this.session;
    this.paused = true;
    this.session = appendNddEvent({ ...this.session, state: "paused" }, {
      type: "session-paused",
      testId: this.session.currentTestId,
      detail: "NDD session paused by user. The active test will pause at its next safe checkpoint.",
    });
    publish(this.session, this.options);
    return this.session;
  }

  resume(): NddSession {
    if (this.stopped || !this.paused) return this.session;
    this.paused = false;
    this.session = appendNddEvent({ ...this.session, state: "running" }, {
      type: "session-resumed",
      testId: this.session.currentTestId,
      detail: "NDD session resumed by user.",
    });
    publish(this.session, this.options);
    this.resumeWaiters.splice(0).forEach((resolve) => resolve());
    return this.session;
  }

  stop(): NddSession {
    if (this.stopped || TERMINAL_STATES.has(this.session.state)) return this.session;
    this.stopped = true;
    this.paused = false;
    this.abortController.abort();
    this.resumeWaiters.splice(0).forEach((resolve) => resolve());
    this.session = appendNddEvent({
      ...this.session,
      state: "stopping",
      stopReason: "user",
    }, {
      type: "session-stop-requested",
      testId: this.session.currentTestId,
      detail: "Stop requested. Active test cancellation is being finalized.",
    });
    publish(this.session, this.options);
    if (!this.running) return this.finalizeStoppedSession();
    return this.session;
  }

  private async waitIfResumed(): Promise<boolean> {
    while (this.paused && !this.stopped) {
      await new Promise<void>((resolve) => this.resumeWaiters.push(resolve));
    }
    return !this.stopped && !this.abortController.signal.aborted;
  }

  private finalizeStoppedSession(): NddSession {
    const timestamp = isoNow();
    const completedIds = new Set(this.session.results.map((result) => result.testId));
    const remaining = this.tests.slice(this.session.nextTestIndex);
    const skipped: NddTestResult[] = remaining
      .filter((test) => !completedIds.has(test.id))
      .map((test) => ({
        testId: test.id,
        label: test.label,
        outcome: "SKIPPED",
        startedAt: timestamp,
        finishedAt: timestamp,
        durationMs: 0,
        evidence: ["Not run because the user stopped the NDD session."],
        errorCode: "SESSION_STOPPED",
      }));

    this.session = {
      ...this.session,
      state: "completed",
      finishedAt: timestamp,
      currentTestId: undefined,
      stopReason: "user",
      nextTestIndex: this.tests.length,
      results: [...this.session.results, ...skipped],
    };
    this.session = appendNddEvent(this.session, {
      type: "session-stopped",
      at: timestamp,
      detail: "Session stopped by user. Completed results were preserved; unstarted tests were marked skipped.",
    });
    publish(this.session, this.options);
    return this.session;
  }

  async runNext(): Promise<NddSession> {
    if (this.running || this.stopped || TERMINAL_STATES.has(this.session.state)) return this.session;
    if (!(await this.waitIfResumed())) return this.finalizeStoppedSession();
    const test = this.tests[this.session.nextTestIndex];
    if (!test) {
      this.session = {
        ...this.session,
        state: "completed",
        finishedAt: isoNow(),
        currentTestId: undefined,
        stopReason: "completed",
      };
      this.session = appendNddEvent(this.session, {
        type: "session-completed",
        detail: "All tests in this NDD catalog have finished.",
      });
      publish(this.session, this.options);
      return this.session;
    }

    this.running = true;
    this.session = {
      ...this.session,
      state: "running",
      startedAt: this.session.startedAt ?? isoNow(),
      currentTestId: test.id,
    };
    publish(this.session, this.options);
    this.options.onTestStart?.(test);

    const startedAt = isoNow();
    const evidence: string[] = [];
    let outcome: NddOutcome = "FAIL";
    let errorCode: string | undefined;
    const timeoutMs = Math.max(1, Math.min(test.timeoutMs, MAX_TIMEOUT_MS));
    const testAbortController = new AbortController();
    const abortActiveTest = () => testAbortController.abort();
    let timeoutId: number | undefined;
    let timeoutTriggered = false;
    let timeoutStartedAt = Date.now();
    let timeoutRemainingMs = timeoutMs;
    let sessionAbortListener: (() => void) | undefined;
    let stopListener: (() => void) | undefined;
    let waitingForInteraction = false;
    const startTestTimeout = () => {
      if (timeoutId !== undefined || timeoutTriggered || waitingForInteraction) return;
      timeoutStartedAt = Date.now();
      timeoutId = window.setTimeout(() => {
        timeoutTriggered = true;
        testAbortController.abort();
      }, timeoutRemainingMs);
    };
    const pauseTestTimeout = () => {
      if (timeoutId === undefined) return;
      window.clearTimeout(timeoutId);
      timeoutId = undefined;
      timeoutRemainingMs = Math.max(0, timeoutRemainingMs - (Date.now() - timeoutStartedAt));
    };
    const onInteractionRequired = (event: Event) => {
      const detail = (event as CustomEvent<{ testId?: string; title?: string; screen?: string }>).detail;
      if (detail?.testId && detail.testId !== test.id) return;
      if (waitingForInteraction) return;
      waitingForInteraction = true;
      // A guided check can remain here until the user returns to the app.
      // Time spent waiting for that interaction must not consume its execution timeout.
      pauseTestTimeout();
      this.session = appendNddEvent({ ...this.session, state: "waiting" }, {
        type: "interaction-required",
        testId: test.id,
        detail: [detail?.title, detail?.screen].filter(Boolean).join(" · ") || "The current NDD check needs your input.",
      });
      publish(this.session, this.options);
    };
    const onInteractionCompleted = (event: Event) => {
      const detail = (event as CustomEvent<{ testId?: string }>).detail;
      if (detail?.testId && detail.testId !== test.id) return;
      if (!waitingForInteraction) return;
      waitingForInteraction = false;
      if (!this.paused && !this.stopped) startTestTimeout();
      this.session = appendNddEvent({ ...this.session, state: this.paused ? "paused" : "running" }, {
        type: "interaction-completed",
        testId: test.id,
        detail: "The required guided interaction was submitted.",
      });
      publish(this.session, this.options);
    };
    const interactionEventTarget = typeof window !== "undefined" && typeof window.addEventListener === "function"
      ? window
      : null;
    interactionEventTarget?.addEventListener("dailynova:ndd-interaction-required", onInteractionRequired);
    interactionEventTarget?.addEventListener("dailynova:ndd-interaction-completed", onInteractionCompleted);

    try {
      if (this.abortController.signal.aborted) {
        testAbortController.abort();
      } else {
        sessionAbortListener = abortActiveTest;
        this.abortController.signal.addEventListener("abort", sessionAbortListener, { once: true });
      }

      const timeout = new Promise<never>((_, reject) => {
        const onTimeout = () => reject(new Error("NDD_TEST_TIMEOUT"));
        testAbortController.signal.addEventListener("abort", () => {
          if (timeoutTriggered) onTimeout();
        }, { once: true });
        startTestTimeout();
      });
      const stopped = new Promise<never>((_, reject) => {
        stopListener = () => reject(new Error("NDD_TEST_STOPPED"));
        if (this.abortController.signal.aborted) stopListener();
        else this.abortController.signal.addEventListener("abort", stopListener, { once: true });
      });
      const result = await Promise.race([
        test.run({
          sessionId: this.session.sessionId,
          testId: test.id,
          signal: testAbortController.signal,
          recordEvidence: (message) => {
            if (typeof message === "string" && message.trim()) evidence.push(message.trim().slice(0, 240));
          },
          waitIfResumed: () => this.waitIfResumed(),
          waitUntil: (expectedAt, gracePeriodMs) =>
            waitForNddDeadline(expectedAt, gracePeriodMs, testAbortController.signal),
        }),
        timeout,
        stopped,
      ]);
      outcome = this.stopped ? "STOPPED_BY_USER" : result.outcome;
      for (const item of result.evidence ?? []) {
        if (typeof item === "string" && item.trim()) evidence.push(item.trim().slice(0, 240));
      }
      errorCode = result.errorCode;
    } catch (error) {
      if (this.stopped || error instanceof Error && error.message === "NDD_TEST_STOPPED") {
        outcome = "STOPPED_BY_USER";
        errorCode = "SESSION_STOPPED";
        evidence.push("Test was cancelled because the user stopped the session.");
      } else if (timeoutTriggered || error instanceof Error && error.message === "NDD_TEST_TIMEOUT") {
        outcome = "FAIL";
        errorCode = "NDD_TEST_TIMEOUT";
        evidence.push("Test exceeded its configured timeout.");
      } else {
        errorCode = error instanceof Error ? error.message.slice(0, 80) : "UNKNOWN_TEST_ERROR";
        outcome = "FAIL";
        evidence.push("Test execution threw an error.");
      }
    } finally {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      if (sessionAbortListener) this.abortController.signal.removeEventListener("abort", sessionAbortListener);
      if (stopListener) this.abortController.signal.removeEventListener("abort", stopListener);
      interactionEventTarget?.removeEventListener("dailynova:ndd-interaction-required", onInteractionRequired);
      interactionEventTarget?.removeEventListener("dailynova:ndd-interaction-completed", onInteractionCompleted);
      this.running = false;
    }

    const finishedAt = isoNow();
    const result: NddTestResult = {
      testId: test.id,
      label: test.label,
      outcome,
      startedAt,
      finishedAt,
      durationMs: Math.max(0, new Date(finishedAt).getTime() - new Date(startedAt).getTime()),
      evidence: evidence.slice(0, 20),
      ...(errorCode ? { errorCode } : {}),
    };
    this.session = appendNddResult(this.session, result);
    this.session = appendNddEvent(this.session, {
      type: "test-finished",
      testId: test.id,
      detail: `Test finished with outcome: ${outcome}.`,
    });
    // Persist the completed result before notifying the UI. NDD can then
    // return from a feature sandbox to Diagnostics with the new progress
    // already available to the remounted page.
    publish(this.session, this.options);
    this.options.onTestFinish?.(result);

    if (this.stopped) return this.finalizeStoppedSession();
    if (this.session.nextTestIndex >= this.tests.length) {
      this.session = {
        ...this.session,
        state: "completed",
        finishedAt: isoNow(),
        currentTestId: undefined,
        stopReason: "completed",
      };
      this.session = appendNddEvent(this.session, {
        type: "session-completed",
        detail: "All tests in this NDD catalog have finished.",
      });
      publish(this.session, this.options);
    }
    return this.session;
  }

  async runContinuous(onStep?: (session: NddSession) => void): Promise<NddSession> {
    while (!this.stopped && !TERMINAL_STATES.has(this.session.state)
      && this.session.nextTestIndex < this.tests.length) {
      const next = await this.runNext();
      onStep?.(next);
      if (this.stopped) break;
      if (this.paused) await this.waitIfResumed();
    }
    if (this.stopped && this.session.state !== "completed") return this.finalizeStoppedSession();
    if (this.session.nextTestIndex >= this.tests.length && this.session.state !== "completed") {
      return this.runNext();
    }
    return this.session;
  }
}

export function getCircularNddPhaseOrder<T extends string>(phaseIds: readonly T[], startPhase: T): T[] {
  const startIndex = phaseIds.indexOf(startPhase);
  if (startIndex < 0) return [...phaseIds];
  return [...phaseIds.slice(startIndex), ...phaseIds.slice(0, startIndex)];
}

export interface NddSuitePrerequisites {
  phaseOnePassed: boolean;
  stage5aPassed?: boolean;
}

export function getNddSuiteLockReason(
  _suiteId: string,
  _prereqs: NddSuitePrerequisites,
): string | null {
  // All NDD phases are independently selectable. Prerequisite ordering belongs
  // to the continuous runner, not to phase accessibility.
  return null;
}

export function isNddSuiteAuthorized(
  suiteId: string,
  prereqs: NddSuitePrerequisites | boolean,
): boolean {
  const normalized: NddSuitePrerequisites =
    typeof prereqs === "boolean"
      ? { phaseOnePassed: prereqs, stage5aPassed: false }
      : prereqs;
  return getNddSuiteLockReason(suiteId, normalized) === null;
}

export function assertNddSuiteAuthorized(
  suiteId: string,
  prereqs: NddSuitePrerequisites | boolean,
): void {
  const normalized: NddSuitePrerequisites =
    typeof prereqs === "boolean"
      ? { phaseOnePassed: prereqs, stage5aPassed: false }
      : prereqs;
  const reason = getNddSuiteLockReason(suiteId, normalized);
  if (reason) {
    throw new Error(`Suite "${suiteId}" is not authorized: ${reason}`);
  }
}

export function getNddResultsForNextSuite<T extends { testId: string }>(
  suiteId: string,
  previousSessionState: string | null | undefined,
  previousResults: readonly T[],
  selectedTestIds: ReadonlySet<string>,
): T[] {
  if (
    suiteId === "phase-1-automated-web"
    || suiteId === "run-all"
    || previousSessionState !== "completed"
  ) {
    return [];
  }
  return previousResults.filter((result) => !selectedTestIds.has(result.testId));
}
