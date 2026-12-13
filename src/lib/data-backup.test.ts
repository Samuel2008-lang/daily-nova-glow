import { afterAll, afterEach, describe, expect, it } from "bun:test";
import {
  DAILY_NOVA_BACKUP_FORMAT,
  DAILY_NOVA_BACKUP_VERSION,
  parseFullBackup,
  previewFullBackup,
  restoreFullBackup,
  type DailyNovaBackup,
} from "./data-backup";

const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const values = new Map<string, string>();
const mockLocalStorage = {
  get length() { return values.size; },
  key: (index: number) => Array.from(values.keys())[index] ?? null,
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => values.clear(),
};

Object.defineProperty(globalThis, "localStorage", { configurable: true, value: mockLocalStorage });

const makeBackup = (localStorage: Record<string, string>): DailyNovaBackup => ({
  format: DAILY_NOVA_BACKUP_FORMAT,
  version: DAILY_NOVA_BACKUP_VERSION,
  createdAt: new Date().toISOString(),
  localStorage,
  indexedDB: [],
  notes: [],
});

afterEach(() => values.clear());
afterAll(() => {
  if (originalLocalStorage) Object.defineProperty(globalThis, "localStorage", originalLocalStorage);
  else Reflect.deleteProperty(globalThis, "localStorage");
});

describe("full backup validation and merge", () => {
  it("rejects malformed JSON and unsupported backup formats", () => {
    expect(() => parseFullBackup("{broken")).toThrow("not valid JSON");
    expect(() => parseFullBackup(JSON.stringify({ ...makeBackup({}), format: "other" }))).toThrow("not a Daily Nova full backup");
  });

  it("rejects IndexedDB records without their required key", () => {
    const backup = {
      ...makeBackup({}),
      indexedDB: [{ database: "dailynova_reminder_images", store: "images", records: [{ dataUrl: "data:image/jpeg;base64," }] }],
    };
    expect(() => parseFullBackup(JSON.stringify(backup))).toThrow("contains an invalid record");
  });

  it("adds new records and avoids duplicate records", async () => {
    mockLocalStorage.setItem("dailynova_notes", JSON.stringify([{ id: "existing", content: "A" }]));
    const backup = makeBackup({
      dailynova_notes: JSON.stringify([
        { id: "existing", content: "A" },
        { id: "new", content: "B" },
      ]),
    });

    const preview = await previewFullBackup(backup);
    expect(preview.newRecords).toBe(1);
    expect(preview.duplicates).toBe(1);
    expect(preview.conflicts).toHaveLength(0);

    const result = await restoreFullBackup(backup);
    expect(result.failures).toHaveLength(0);
    expect(JSON.parse(mockLocalStorage.getItem("dailynova_notes") || "[]")).toHaveLength(2);
  });

  it("requires an explicit choice for records with the same ID and different content", async () => {
    mockLocalStorage.setItem("dailynova_notes", JSON.stringify([{ id: "same", content: "Current" }]));
    const backup = makeBackup({
      dailynova_notes: JSON.stringify([{ id: "same", content: "Backup" }]),
    });

    const preview = await previewFullBackup(backup);
    expect(preview.conflicts).toHaveLength(1);
    await expect(restoreFullBackup(backup)).rejects.toThrow("Choose which version to keep");

    const conflictId = preview.conflicts[0].id;
    await restoreFullBackup(backup, { [conflictId]: "backup" });
    expect(JSON.parse(mockLocalStorage.getItem("dailynova_notes") || "[]")[0].content).toBe("Backup");
  });

  it("treats corrupted current content as a conflict instead of overwriting it silently", async () => {
    const original = "{broken-current-data";
    mockLocalStorage.setItem("dailynova_notes", original);
    const backup = makeBackup({ dailynova_notes: JSON.stringify([{ id: "restored" }]) });

    const preview = await previewFullBackup(backup);
    expect(preview.conflicts).toHaveLength(1);
    await expect(restoreFullBackup(backup)).rejects.toThrow("Choose which version to keep");

    await restoreFullBackup(backup, { [preview.conflicts[0].id]: "current" });
    expect(mockLocalStorage.getItem("dailynova_notes")).toBe(original);
  });

  it("restores from the backup when the user explicitly chooses it over corrupted current content", async () => {
    mockLocalStorage.setItem("dailynova_notes", "{broken-current-data");
    const backup = makeBackup({ dailynova_notes: JSON.stringify([{ id: "restored" }]) });
    const preview = await previewFullBackup(backup);

    await restoreFullBackup(backup, { [preview.conflicts[0].id]: "backup" });
    expect(JSON.parse(mockLocalStorage.getItem("dailynova_notes") || "[]")).toEqual([{ id: "restored" }]);
  });
});
