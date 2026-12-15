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

export const executeNddTest = async (
  initialSession: NddSession,
  test: NddTestDefinition,
  options: NddExecutionOptions = {},
): Promise<{ session: NddSession; result: NddTestResult }> => {
  const controller = new AbortController();
  const startedAt = isoNow();
  const evidence: string[] = [];
  let session: NddSession = {
    ...appendNddEvent(initialSession, {
      type: "test-started",
      testId: test.id,
      detail: "NDD test execution started.",
      at: startedAt,
    }),
    state: "running",
    startedAt: initialSession.startedAt ?? startedAt,
    currentTestId: test.id,
  };
  publish(session, options);
  options.onTestStart?.(test);

  const timeoutMs = Math.max(1, Math.min(test.timeoutMs, MAX_TIMEOUT_MS));
  let timeoutId: number | undefined;
  let outcome: NddOutcome = "FAIL";
  let errorCode: string | undefined;

  try {
    const timeout = new Promise<never>((_, reject) => {
      timeoutId = window.setTimeout(() => {
        controller.abort();
        reject(new Error("NDD_TEST_TIMEOUT"));
      }, timeoutMs);
    });

    const testResult = await Promise.race([
      test.run({
        sessionId: session.sessionId,
        testId: test.id,
        signal: controller.signal,
        recordEvidence: (message) => {
          if (typeof message === "string" && message.trim()) evidence.push(message.trim().slice(0, 240));
        },
        waitUntil: (expectedAt, gracePeriodMs) =>
          waitForNddDeadline(expectedAt, gracePeriodMs, controller.signal),
      }),
      timeout,
    ]);

    outcome = testResult.outcome;
    for (const item of testResult.evidence ?? []) {
      if (typeof item === "string" && item.trim()) evidence.push(item.trim().slice(0, 240));
    }
    errorCode = testResult.errorCode;
  } catch (error) {
    errorCode = error instanceof Error ? error.message.slice(0, 80) : "UNKNOWN_TEST_ERROR";
    outcome = errorCode === "NDD_TEST_TIMEOUT" ? "FAIL" : "FAIL";
    evidence.push(errorCode === "NDD_TEST_TIMEOUT" ? "Test exceeded its configured timeout." : "Test execution threw an error.");
  } finally {
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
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

  session = appendNddResult(session, result);
  session = appendNddEvent(session, {
    type: "test-finished",
    testId: test.id,
    detail: `Test finished with outcome: ${outcome}.`,
    at: finishedAt,
  });
  publish(session, options);
  options.onTestFinish?.(result);
  return { session, result };
};

export const pauseNddSession = (
  session: NddSession,
  options: NddExecutionOptions = {},
): NddSession => {
  if (session.state !== "running" && session.state !== "waiting") return session;
  const next = appendNddEvent({ ...session, state: "paused" }, {
    type: "session-paused",
    detail: "NDD session paused by user.",
  });
  publish(next, options);
  return next;
};

export const resumeNddSession = (
  session: NddSession,
  options: NddExecutionOptions = {},
): NddSession => {
  if (session.state !== "paused") return session;
  const next = appendNddEvent({ ...session, state: "running" }, {
    type: "session-resumed",
    detail: "NDD session resumed by user.",
  });
  publish(next, options);
  return next;
};

export const stopNddSession = (
  session: NddSession,
  options: NddExecutionOptions = {},
): NddSession => {
  if (["completed", "failed", "interrupted"].includes(session.state)) return session;
  const timestamp = isoNow();
  const next = appendNddEvent({
    ...session,
    state: "completed",
    finishedAt: timestamp,
    currentTestId: undefined,
    stopReason: "user",
  }, {
    type: "session-stopped",
    detail: "Session stopped by user. Previously recorded results were preserved.",
    at: timestamp,
  });
  publish(next, options);
  return next;
};
