import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  clearNddSession,
  createNddSession,
  loadNddSession,
  markNddSessionInterrupted,
  saveNddSession,
  isNddExclusiveModeActive,
} from "./session-store";
import {
  clearNddReminderFixtures,
  createNddReminderFixture,
  deleteNddReminderFixture,
  listNddReminderFixtures,
  updateNddReminderFixture,
} from "./reminder-sandbox";

class MemoryStorage implements Storage {
  private values = new Map<string, string>();
  get length() { return this.values.size; }
  clear() { this.values.clear(); }
  key(index: number) { return Array.from(this.values.keys())[index] ?? null; }
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, String(value)); }
  removeItem(key: string) { this.values.delete(key); }
}

let memory: MemoryStorage;

describe("NDD isolated persistence", () => {
  beforeEach(() => {
    memory = new MemoryStorage();
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        localStorage: memory,
        setTimeout,
        clearTimeout,
        dispatchEvent: () => true,
      },
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, "window");
  });

  test("session metadata survives a read/write round trip", () => {
    const session = createNddSession("manual");
    expect(saveNddSession(session)).toBe(true);
    const restored = loadNddSession();
    expect(restored?.sessionId).toBe(session.sessionId);
    expect(restored?.mode).toBe("manual");
    expect(restored?.results).toEqual([]);
  });

  test("exclusive mode is active only while a session is executing", () => {
    const session = createNddSession("manual");

    // A draft exists only in memory and must not lock navigation.
    expect(isNddExclusiveModeActive()).toBe(false);

    // Persisting the preparing session activates the exclusive route guard.
    expect(saveNddSession(session)).toBe(true);
    expect(isNddExclusiveModeActive()).toBe(true);

    expect(saveNddSession({ ...session, state: "paused" })).toBe(true);
    expect(isNddExclusiveModeActive()).toBe(false);

    expect(saveNddSession({ ...session, state: "running" })).toBe(true);
    expect(isNddExclusiveModeActive()).toBe(true);

    expect(saveNddSession({ ...session, state: "completed" })).toBe(true);
    expect(isNddExclusiveModeActive()).toBe(false);
  });

  test("continuous phase order and completed progress survive process interruption", () => {
    const session = createNddSession("continuous");
    const resumable = {
      ...session,
      suiteId: "run-all",
      suiteTestCount: 231,
      cyclePhaseOrder: ["phase-3-additional-guided", "phase-4-android-device", "phase-1-automated-web", "stage-5a-voice", "phase-2-original-guided"],
      nextTestIndex: 17,
      results: [{
        testId: "completed-check",
        label: "Completed check",
        outcome: "PASS" as const,
        startedAt: new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        durationMs: 1,
        evidence: ["Saved result"],
      }],
    };
    expect(saveNddSession(resumable)).toBe(true);
    const interrupted = markNddSessionInterrupted(loadNddSession()!);
    expect(saveNddSession(interrupted)).toBe(true);
    const restored = loadNddSession();
    expect(restored?.cyclePhaseOrder).toEqual(resumable.cyclePhaseOrder);
    expect(restored?.nextTestIndex).toBe(17);
    expect(restored?.results).toHaveLength(1);
    expect(restored?.state).toBe("interrupted");
  });

  test("interrupted recovery does not invent a result", () => {
    const session = createNddSession("continuous");
    const interrupted = markNddSessionInterrupted(session);
    expect(interrupted.state).toBe("interrupted");
    expect(interrupted.results).toEqual([]);
    expect(interrupted.events[interrupted.events.length - 1]?.type).toBe("session-interrupted");
  });

  test("clearing NDD session does not clear the reminder sandbox or production tasks", () => {
    memory.setItem("dailynova_ndd_reminder_fixtures_v1", '[{"id":"fixture"}]');
    memory.setItem("dailynova_tasks", '[{"id":"personal-task"}]');
    saveNddSession(createNddSession("manual"));

    expect(clearNddSession()).toBe(true);
    expect(loadNddSession()).toBeNull();
    expect(memory.getItem("dailynova_ndd_reminder_fixtures_v1")).not.toBeNull();
    expect(memory.getItem("dailynova_tasks")).toBe('[{"id":"personal-task"}]');
  });

  test("sandbox supports create, update, list and delete without touching production tasks", () => {
    expect(clearNddReminderFixtures()).toBe(true);
    const created = createNddReminderFixture({ alertLevel: "light", snoozeMinutes: 5 });
    expect(created).not.toBeNull();
    expect(listNddReminderFixtures()).toHaveLength(1);

    const updated = updateNddReminderFixture(created!.id, {
      alertLevel: "strong",
      repeatEvery: 3,
      repeatUnit: "week",
    });
    expect(updated?.alertLevel).toBe("strong");
    expect(listNddReminderFixtures()[0]?.repeatEvery).toBe(3);
    expect(deleteNddReminderFixture(created!.id)).toBe(true);
    expect(listNddReminderFixtures()).toHaveLength(0);
    expect(memory.getItem("dailynova_tasks")).toBeNull();
  });
  test("NDD session and reminder sandbox operations leave production feature storage unchanged", () => {
    const productionFixtures = {
      dailynova_habits: '[{"id":"personal-habit","title":"Private habit"}]',
      dailynova_tasks: '[{"id":"personal-task","title":"Private task"}]',
      dailynova_notes: '[{"id":"personal-note","body":"SECRET_USER_NOTE"}]',
      dailynova_diary: '[{"id":"personal-diary","body":"SECRET_USER_DIARY_TEXT"}]',
      dailynova_journal: '[{"id":"personal-journal","body":"SECRET_USER_JOURNAL_TEXT"}]',
    };
    for (const [key, value] of Object.entries(productionFixtures)) memory.setItem(key, value);
    const before = Object.fromEntries(
      Object.keys(productionFixtures).map((key) => [key, memory.getItem(key)]),
    );

    const session = createNddSession("manual");
    expect(saveNddSession(session)).toBe(true);
    const fixture = createNddReminderFixture({ alertLevel: "light", snoozeMinutes: 5 });
    expect(fixture).not.toBeNull();
    expect(updateNddReminderFixture(fixture!.id, { alertLevel: "strong" })).not.toBeNull();
    expect(deleteNddReminderFixture(fixture!.id)).toBe(true);
    expect(clearNddReminderFixtures()).toBe(true);
    expect(clearNddSession()).toBe(true);

    const after = Object.fromEntries(
      Object.keys(productionFixtures).map((key) => [key, memory.getItem(key)]),
    );
    expect(after).toEqual(before);
  });

});
