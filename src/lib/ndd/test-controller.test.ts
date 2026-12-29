import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createNddSession } from "./session-store";
import {
  NddExecutionController,
  getCircularNddPhaseOrder,
  isNddSuiteAuthorized,
  assertNddSuiteAuthorized,
  getNddSuiteLockReason,
  getNddResultsForNextSuite,
  type NddTestDefinition,
} from "./test-controller";

const makeTest = (id: string, run?: NddTestDefinition["run"]): NddTestDefinition => ({
  id,
  label: `Test ${id}`,
  timeoutMs: 2_000,
  run: run ?? (async () => ({ outcome: "PASS", evidence: [`${id} completed`] })),
});

const deferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
};

describe("NDD execution controller", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        setTimeout,
        clearTimeout,
        localStorage: {
          getItem: () => null,
          setItem: () => undefined,
          removeItem: () => undefined,
        },
      },
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, "window");
  });

  test("manual execution runs exactly one test per runNext call", async () => {
    const controller = new NddExecutionController(
      createNddSession("manual"),
      [makeTest("one"), makeTest("two")],
    );

    const afterOne = await controller.runNext();
    expect(afterOne.results).toHaveLength(1);
    expect(afterOne.nextTestIndex).toBe(1);
    expect(afterOne.state).toBe("running");

    const afterTwo = await controller.runNext();
    expect(afterTwo.results).toHaveLength(2);
    expect(afterTwo.nextTestIndex).toBe(2);
    expect(afterTwo.state).toBe("completed");
  });

  test("continuous execution advances through the full catalog", async () => {
    const controller = new NddExecutionController(
      createNddSession("continuous"),
      [makeTest("one"), makeTest("two"), makeTest("three")],
    );

    const finished = await controller.runContinuous();
    expect(finished.results.map((result) => result.testId)).toEqual(["one", "two", "three"]);
    expect(finished.state).toBe("completed");
    expect(finished.nextTestIndex).toBe(3);
  });

  test("pause holds an active test at its next cooperative checkpoint", async () => {
    const entered = deferred();
    const releaseCheckpoint = deferred();
    const controller = new NddExecutionController(createNddSession("continuous"), [
      makeTest("pause-checkpoint", async (context) => {
        entered.resolve();
        await releaseCheckpoint.promise;
        const resumed = await context.waitIfResumed();
        return { outcome: resumed ? "PASS" : "STOPPED_BY_USER" };
      }),
    ]);

    const run = controller.runNext();
    await entered.promise;
    controller.pause();
    await Promise.resolve();
    expect(controller.getSnapshot().state).toBe("paused");

    releaseCheckpoint.resolve();
    await Promise.resolve();
    controller.resume();
    const finished = await run;
    expect(finished.results[0]?.outcome).toBe("PASS");
    expect(finished.state).toBe("completed");
  });

  test("guided interaction waiting does not consume the test execution timeout", async () => {
    const eventTarget = Object.assign(new EventTarget(), {
      setTimeout,
      clearTimeout,
      localStorage: {
        getItem: () => null,
        setItem: () => undefined,
        removeItem: () => undefined,
      },
    });
    Object.defineProperty(globalThis, "window", { configurable: true, value: eventTarget });

    const guided: NddTestDefinition = {
      ...makeTest("guided-wait"),
      timeoutMs: 20,
      run: async () => new Promise((resolve) => {
        const required = new Event("dailynova:ndd-interaction-required");
        Object.defineProperty(required, "detail", { value: { testId: "guided-wait", title: "Please interact" } });
        window.dispatchEvent(required);
        setTimeout(() => {
          const completed = new Event("dailynova:ndd-interaction-completed");
          Object.defineProperty(completed, "detail", { value: { testId: "guided-wait" } });
          window.dispatchEvent(completed);
          resolve({ outcome: "PASS" });
        }, 60);
      }),
    };
    const controller = new NddExecutionController(createNddSession("continuous"), [guided]);
    const finished = await controller.runContinuous();
    expect(finished.results[0]?.outcome).toBe("PASS");
    expect(finished.state).toBe("completed");
  });

  test("stop aborts the active test and marks unstarted tests skipped", async () => {
    const entered = deferred();
    const controller = new NddExecutionController(createNddSession("continuous"), [
      makeTest("active", (context) => new Promise((_, reject) => {
        entered.resolve();
        context.signal.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
      })),
      makeTest("not-started"),
    ]);

    const run = controller.runNext();
    await entered.promise;
    controller.stop();
    const finished = await run;

    expect(finished.state).toBe("completed");
    expect(finished.results.map((result) => result.outcome)).toEqual(["STOPPED_BY_USER", "SKIPPED"]);
    expect(finished.nextTestIndex).toBe(2);
    expect(finished.stopReason).toBe("user");
  });

  test("stopping between manual steps preserves completed work and skips the rest", async () => {
    const controller = new NddExecutionController(createNddSession("manual"), [
      makeTest("already-ran"),
      makeTest("not-run"),
    ]);

    await controller.runNext();
    const stopped = controller.stop();

    expect(stopped.state).toBe("completed");
    expect(stopped.results.map((result) => result.outcome)).toEqual(["PASS", "SKIPPED"]);
    expect(stopped.nextTestIndex).toBe(2);
    expect(stopped.stopReason).toBe("user");
  });

  test("a timed-out test does not poison the rest of the session", async () => {
    const slowTest: NddTestDefinition = {
      ...makeTest("slow"),
      timeoutMs: 10,
      run: async () => new Promise((resolve) => {
        setTimeout(() => resolve({ outcome: "PASS" }), 50);
      }),
    };
    const controller = new NddExecutionController(createNddSession("manual"), [
      slowTest,
      makeTest("after-timeout"),
    ]);

    const first = await controller.runNext();
    expect(first.results[0]?.outcome).toBe("FAIL");
    expect(first.results[0]?.errorCode).toBe("NDD_TEST_TIMEOUT");

    const second = await controller.runNext();
    expect(second.results[1]?.outcome).toBe("PASS");
    expect(second.state).toBe("completed");
  });

  test("reattached page callbacks receive updates from the existing session controller", async () => {
    const originalUpdates: string[] = [];
    const reattachedUpdates: string[] = [];
    const controller = new NddExecutionController(createNddSession("manual"), [
      makeTest("before-navigation"),
      makeTest("after-navigation"),
    ], {
      onSessionChange: (session) => originalUpdates.push(session.state),
    });

    await controller.runNext();
    controller.setOptions({
      onSessionChange: (session) => reattachedUpdates.push(session.state),
    });
    await controller.runNext();

    expect(originalUpdates.length).toBeGreaterThan(0);
    expect(reattachedUpdates).toContain("running");
    expect(reattachedUpdates).toContain("completed");
    expect(controller.getSnapshot().results).toHaveLength(2);
  });

  test("a failing test is recorded without preventing the next manual test", async () => {
    const controller = new NddExecutionController(createNddSession("manual"), [
      makeTest("failure", async () => { throw new Error("expected test failure"); }),
      makeTest("after-failure"),
    ]);

    const first = await controller.runNext();
    expect(first.results[0]?.outcome).toBe("FAIL");
    const second = await controller.runNext();
    expect(second.results[1]?.outcome).toBe("PASS");
    expect(second.state).toBe("completed");
  });
  test("Run All executes unique tests in one consolidated session and marks Android checks NEEDS_DEVICE_TEST", async () => {
    const controller = new NddExecutionController(
      createNddSession("continuous"),
      [
        makeTest("WEB-001"),
        { ...makeTest("GUIDE-001"), run: async () => ({ outcome: "PASS", summary: "Guided confirmed" }) },
        { ...makeTest("AND-001"), run: async () => ({ outcome: "NEEDS_DEVICE_TEST", summary: "Requires physical Android device" }) },
      ],
    );

    const final = await controller.runContinuous();
    expect(final.state).toBe("completed");
    expect(final.results.map((r) => [r.testId, r.outcome])).toEqual([
      ["WEB-001", "PASS"],
      ["GUIDE-001", "PASS"],
      ["AND-001", "NEEDS_DEVICE_TEST"],
    ]);
  });

  test("all five NDD phases are independently selectable", () => {
    for (const suite of [
      "phase-1-automated-web",
      "stage-5a-voice",
      "phase-2-original-guided",
      "phase-3-additional-guided",
      "phase-4-android-device",
      "run-all",
    ]) {
      expect(isNddSuiteAuthorized(suite, { phaseOnePassed: false, stage5aPassed: false })).toBe(true);
      expect(getNddSuiteLockReason(suite, { phaseOnePassed: false, stage5aPassed: false })).toBeNull();
      expect(() => assertNddSuiteAuthorized(suite, { phaseOnePassed: false, stage5aPassed: false })).not.toThrow();
    }
  });

  test("continuous NDD phase order wraps once from every selected start phase", () => {
    const phases = ["phase-1", "phase-2", "phase-3", "phase-4", "phase-5"] as const;
    expect(getCircularNddPhaseOrder(phases, "phase-1")).toEqual(["phase-1", "phase-2", "phase-3", "phase-4", "phase-5"]);
    expect(getCircularNddPhaseOrder(phases, "phase-2")).toEqual(["phase-2", "phase-3", "phase-4", "phase-5", "phase-1"]);
    expect(getCircularNddPhaseOrder(phases, "phase-3")).toEqual(["phase-3", "phase-4", "phase-5", "phase-1", "phase-2"]);
    expect(getCircularNddPhaseOrder(phases, "phase-4")).toEqual(["phase-4", "phase-5", "phase-1", "phase-2", "phase-3"]);
    expect(getCircularNddPhaseOrder(phases, "phase-5")).toEqual(["phase-5", "phase-1", "phase-2", "phase-3", "phase-4"]);
  });

  test("carries completed prerequisite results into later suites but starts Run All fresh", () => {
    const previousResults = [
      { testId: "WEB-001", outcome: "PASS" },
      { testId: "VOI-001", outcome: "PASS" },
      { testId: "GUIDE-001", outcome: "PASS" },
    ];
    expect(getNddResultsForNextSuite(
      "phase-2-original-guided",
      "completed",
      previousResults,
      new Set(["GUIDE-001"]),
    )).toEqual([
      { testId: "WEB-001", outcome: "PASS" },
      { testId: "VOI-001", outcome: "PASS" },
    ]);
    expect(getNddResultsForNextSuite(
      "phase-3-additional-guided",
      "running",
      previousResults,
      new Set(),
    )).toEqual([]);
    expect(getNddResultsForNextSuite(
      "run-all",
      "completed",
      previousResults,
      new Set(),
    )).toEqual([]);
    expect(getNddResultsForNextSuite(
      "phase-1-automated-web",
      "completed",
      previousResults,
      new Set(),
    )).toEqual([]);
  });

});
