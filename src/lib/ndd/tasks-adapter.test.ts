import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  clearNddTaskFixtures,
  NDD_TASK_FIXTURE_KEY,
  readNddTaskFixtures,
  writeNddTaskFixtures,
} from "./tasks-adapter";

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

describe("NDD Tasks fixture adapter", () => {
  beforeEach(() => {
    memory = new MemoryStorage();
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { localStorage: memory },
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, "window");
  });

  test("reads and writes only the dedicated NDD task key", () => {
    const fixture = {
      id: "ndd-task-1",
      title: "Synthetic reminder",
      completed: false,
      createdAt: "2026-12-15T00:00:00.000Z",
    };
    memory.setItem("dailynova_tasks", '[{"id":"personal-task","title":"untouched"}]');
    expect(writeNddTaskFixtures([fixture])).toBe(true);
    expect(readNddTaskFixtures()).toEqual([fixture]);
    expect(memory.getItem("dailynova_tasks")).toBe('[{"id":"personal-task","title":"untouched"}]');
  });

  test("clears only NDD fixtures", () => {
    memory.setItem(NDD_TASK_FIXTURE_KEY, "[]");
    memory.setItem("dailynova_tasks", '[{"id":"personal-task"}]');
    expect(clearNddTaskFixtures()).toBe(true);
    expect(memory.getItem(NDD_TASK_FIXTURE_KEY)).toBeNull();
    expect(memory.getItem("dailynova_tasks")).toBe('[{"id":"personal-task"}]');
  });

  test("rejects malformed fixture records", () => {
    memory.setItem(NDD_TASK_FIXTURE_KEY, JSON.stringify([
      { id: "good", title: "Fixture", completed: false, createdAt: "2026-12-15T00:00:00.000Z" },
      { id: "bad", title: "Missing completion state" },
    ]));
    expect(readNddTaskFixtures().map((task) => task.id)).toEqual(["good"]);
  });
});
