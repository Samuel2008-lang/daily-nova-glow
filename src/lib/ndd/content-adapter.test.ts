import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { nddContentStore } from "./content-adapter";

const values = new Map<string, string>();
const local = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, value); },
  removeItem: (key: string) => { values.delete(key); },
};

describe("NDD content sandbox adapter", () => {
  beforeEach(() => {
    values.clear();
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: local });
  });
  afterEach(() => { Reflect.deleteProperty(globalThis, "localStorage"); });

  test("Notes fixtures never overwrite or clear production Notes", () => {
    values.set("dailynova_notes", JSON.stringify([{ id: "personal-note" }]));
    nddContentStore.saveNotes([{ id: "fixture", topic: "fixture", content: "fixture", createdAt: "2026-01-01", updatedAt: "2026-01-01" }]);
    expect(nddContentStore.getNotes()[0]?.id).toBe("fixture");
    expect(JSON.parse(values.get("dailynova_notes") || "[]")[0].id).toBe("personal-note");
    nddContentStore.clearNotes();
    expect(values.has("dailynova_ndd_notes")).toBe(false);
    expect(values.has("dailynova_notes")).toBe(true);
  });

  test("Diary and Journal use separate NDD-only namespaces", () => {
    nddContentStore.saveDiaryEntries([{ id: "d", date: "2026-01-01", content: "fixture", createdAt: "2026-01-01", updatedAt: "2026-01-01" }]);
    nddContentStore.saveJournalEntries([{ id: "j", content: "fixture", createdAt: "2026-01-01", updatedAt: "2026-01-01" }]);
    expect(values.has("dailynova_ndd_diary")).toBe(true);
    expect(values.has("dailynova_ndd_journal")).toBe(true);
    expect(values.has("dailynova_diary")).toBe(false);
    expect(values.has("dailynova_journal")).toBe(false);
    nddContentStore.clearDiaryEntries();
    nddContentStore.clearJournalEntries();
    expect(values.size).toBe(0);
  });
});
