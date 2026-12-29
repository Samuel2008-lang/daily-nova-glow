import { afterAll, afterEach, describe, expect, it } from "bun:test";
import { storage } from "./storage";
import { ensureTagExists, getTags } from "./tags";
import { recordCorrection } from "./quick-capture-learning";

const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const values = new Map<string, string>();
let blockWrites = false;
let blockReads = false;

const mockLocalStorage = {
  getItem: (key: string) => {
    if (blockReads) throw new Error("Storage unavailable");
    return values.get(key) ?? null;
  },
  setItem: (key: string, value: string) => {
    if (blockWrites) throw new Error("Storage quota exceeded");
    values.set(key, String(value));
  },
  removeItem: (key: string) => values.delete(key),
  clear: () => values.clear(),
};

Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: mockLocalStorage,
});

afterEach(() => {
  values.clear();
  blockWrites = false;
  blockReads = false;
  for (const key of ["test-items", "broken-json", "wrong-shape", "bad-record", "quota", "dailynova_tasks", "dailynova_habits", "dailynova_daily_reset", "dailynova_tags", "dailynova_quickcapture_corrections", "dailynova_quickcapture_keyword_weights", "dailynova_quickcapture_phrase_rules", "dailynova_speech_corrections", "dailynova_first_launch"]) {
    storage.clearReadIssue(key);
  }
});

afterAll(() => {
  if (originalLocalStorage) Object.defineProperty(globalThis, "localStorage", originalLocalStorage);
  else Reflect.deleteProperty(globalThis, "localStorage");
});

describe("local storage resilience", () => {
  it("returns an empty list for a missing key", () => {
    expect(storage.get("test-items")).toEqual([]);
  });

  it("reads and writes valid records", () => {
    const records = [{ id: "one", title: "First" }];
    expect(storage.set("test-items", records)).toBe(true);
    expect(storage.get("test-items")).toEqual(records);
  });

  it("preserves malformed JSON and blocks accidental overwrites", () => {
    const original = "{not valid json";
    mockLocalStorage.setItem("broken-json", original);

    expect(storage.get("broken-json")).toEqual([]);
    expect(storage.set("broken-json", [{ id: "new" }])).toBe(false);
    expect(mockLocalStorage.getItem("broken-json")).toBe(original);
  });

  it("preserves data with an unexpected top-level shape", () => {
    const original = JSON.stringify({ id: "not-an-array" });
    mockLocalStorage.setItem("wrong-shape", original);

    expect(storage.get("wrong-shape")).toEqual([]);
    expect(storage.set("wrong-shape", [])).toBe(false);
    expect(mockLocalStorage.getItem("wrong-shape")).toBe(original);
  });

  it("isolates malformed records without overwriting the original list", () => {
    const original = JSON.stringify([{ id: "valid" }, null, { title: "missing id" }]);
    mockLocalStorage.setItem("bad-record", original);

    expect(storage.get("bad-record")).toEqual([{ id: "valid" }]);
    expect(storage.set("bad-record", [{ id: "valid", title: "changed" }])).toBe(false);
    expect(mockLocalStorage.getItem("bad-record")).toBe(original);
  });

  it("validates required task fields before exposing saved records", () => {
    const original = JSON.stringify([{ id: "task-1", title: "Incomplete task", createdAt: new Date().toISOString() }]);
    mockLocalStorage.setItem("dailynova_tasks", original);

    expect(storage.get("dailynova_tasks")).toEqual([]);
    expect(storage.set("dailynova_tasks", [])).toBe(false);
    expect(mockLocalStorage.getItem("dailynova_tasks")).toBe(original);
  });

  it("validates habit history before exposing saved records", () => {
    const original = JSON.stringify([{ id: "habit-1", name: "Read", streak: 2, createdAt: new Date().toISOString() }]);
    mockLocalStorage.setItem("dailynova_habits", original);

    expect(storage.get("dailynova_habits")).toEqual([]);
    expect(storage.set("dailynova_habits", [])).toBe(false);
    expect(mockLocalStorage.getItem("dailynova_habits")).toBe(original);
  });

  it("reports failed writes without throwing or claiming they succeeded", () => {
    blockWrites = true;
    expect(storage.set("quota", [{ id: "one" }])).toBe(false);
    expect(mockLocalStorage.getItem("quota")).toBeNull();
  });

  it("handles unavailable first-launch storage without crashing", () => {
    blockReads = true;
    expect(storage.isFirstLaunch()).toBe(true);
    blockWrites = true;
    expect(() => storage.setFirstLaunchComplete()).not.toThrow();
  });

  it("preserves malformed JSON in single-value settings", () => {
    const original = "{broken-reset";
    mockLocalStorage.setItem("dailynova_daily_reset", original);

    const value = storage.getJsonValue(
      "dailynova_daily_reset",
      (item): item is { date: string } => typeof item === "object" && item !== null && "date" in item && typeof item.date === "string",
      null,
    );

    expect(value).toBeNull();
    expect(storage.hasReadIssue("dailynova_daily_reset")).toBe(true);
    expect(storage.setJsonValue("dailynova_daily_reset", { date: "today" }, (item): item is { date: string } => typeof item === "object" && item !== null && "date" in item && typeof item.date === "string")).toBe(false);
    expect(mockLocalStorage.getItem("dailynova_daily_reset")).toBe(original);
  });

  it("rejects invalid single-value shapes without overwriting the original", () => {
    const original = JSON.stringify({ date: 42 });
    mockLocalStorage.setItem("dailynova_daily_reset", original);

    const value = storage.getJsonValue(
      "dailynova_daily_reset",
      (item): item is { date: string } => typeof item === "object" && item !== null && "date" in item && typeof item.date === "string",
      null,
    );

    expect(value).toBeNull();
    expect(storage.setJsonValue("dailynova_daily_reset", { date: "today" }, (item): item is { date: string } => typeof item === "object" && item !== null && "date" in item && typeof item.date === "string")).toBe(false);
    expect(mockLocalStorage.getItem("dailynova_daily_reset")).toBe(original);
  });

  it("normalizes tags and avoids case-insensitive duplicates", () => {
    ensureTagExists("  Study  ");
    ensureTagExists("study");
    expect(getTags()).toEqual(["Study"]);
  });

  it("does not overwrite damaged tag data when a new tag is added", () => {
    const original = "{broken-tags";
    mockLocalStorage.setItem("dailynova_tags", original);

    expect(getTags()).toEqual([]);
    ensureTagExists("Study");

    expect(mockLocalStorage.getItem("dailynova_tags")).toBe(original);
  });

  it("does not overwrite damaged Quick Capture learning data", () => {
    const original = "{broken-learning";
    mockLocalStorage.setItem("dailynova_quickcapture_corrections", original);

    recordCorrection("Review physics", "note", "task");

    expect(mockLocalStorage.getItem("dailynova_quickcapture_corrections")).toBe(original);
  });

  it("allows writes after a validated restore clears the read issue", () => {
    mockLocalStorage.setItem("broken-json", "{broken");
    storage.get("broken-json");
    storage.clearReadIssue("broken-json");

    expect(storage.set("broken-json", [{ id: "restored" }])).toBe(true);
    expect(storage.get("broken-json")).toEqual([{ id: "restored" }]);
  });
});
