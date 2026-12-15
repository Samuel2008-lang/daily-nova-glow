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
    expect(isNddExclusiveModeActive()).toBe(true);

    expect(saveNddSession({ ...session, state: "paused" })).toBe(true);
    expect(isNddExclusiveModeActive()).toBe(false);

    expect(saveNddSession({ ...session, state: "running" })).toBe(true);
    expect(isNddExclusiveModeActive()).toBe(true);

    expect(saveNddSession({ ...session, state: "completed" })).toBe(true);
    expect(isNddExclusiveModeActive()).toBe(false);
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
});
