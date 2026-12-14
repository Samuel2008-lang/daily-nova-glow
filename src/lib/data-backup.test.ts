import { afterAll, afterEach, describe, expect, it } from "bun:test";
import {
  DAILY_NOVA_BACKUP_FORMAT,
  DAILY_NOVA_BACKUP_VERSION,
  createFullBackup,
  parseFullBackup,
  previewFullBackup,
  restoreFullBackup,
  type DailyNovaBackup,
} from "./data-backup";

const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const originalIndexedDB = Object.getOwnPropertyDescriptor(globalThis, "indexedDB");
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



type FakeStoreState = { keyPath: string; records: Map<string, unknown> };
type FakeDatabaseState = { version: number; stores: Map<string, FakeStoreState> };
type FakeEventTarget = Record<string, unknown>;

const trigger = (target: FakeEventTarget, event: string, ...args: unknown[]) => {
  const handler = target[event];
  if (typeof handler === "function") handler(...args);
};

class FakeIndexedDB {
  private databasesByName = new Map<string, FakeDatabaseState>();
  failNextReadTransaction = false;

  seed(database: string, store: string, keyPath: string, records: unknown[]) {
    let state = this.databasesByName.get(database);
    if (!state) {
      state = { version: 1, stores: new Map() };
      this.databasesByName.set(database, state);
    }
    state.stores.set(store, {
      keyPath,
      records: new Map(records.map((record) => [
        String((record as Record<string, unknown>)[keyPath]),
        record,
      ])),
    });
  }

  clearStore(database: string, store: string) {
    this.databasesByName.get(database)?.stores.get(store)?.records.clear();
  }

  readStore(database: string, store: string): unknown[] {
    return [...(this.databasesByName.get(database)?.stores.get(store)?.records.values() ?? [])];
  }

  databases = async () => [...this.databasesByName.keys()].map((name) => ({ name }));

  open = (name: string, requestedVersion?: number) => {
    const request: FakeEventTarget = {};
    queueMicrotask(() => {
      let state = this.databasesByName.get(name);
      const oldVersion = state?.version ?? 0;
      if (!state) {
        state = { version: 0, stores: new Map() };
        this.databasesByName.set(name, state);
      }
      const version = requestedVersion ?? Math.max(1, state.version);
      const dbState = state;
      const db: FakeEventTarget = {
        name,
        get version() { return dbState.version; },
        objectStoreNames: {
          contains: (storeName: string) => dbState.stores.has(storeName),
        },
        createObjectStore: (storeName: string, options: { keyPath: string }) => {
          dbState.stores.set(storeName, { keyPath: options.keyPath, records: new Map() });
          return { createIndex: () => undefined };
        },
        transaction: (storeName: string) => {
          const store = dbState.stores.get(storeName);
          if (!store) throw new Error(`Missing store: ${storeName}`);
          const tx: FakeEventTarget = { error: null };
          let completionScheduled = false;
          const scheduleComplete = () => {
            if (completionScheduled) return;
            completionScheduled = true;
            queueMicrotask(() => trigger(tx, "oncomplete"));
          };
          tx.objectStore = () => ({
            getAll: () => {
              const getAll: FakeEventTarget = {};
              queueMicrotask(() => {
                getAll.result = [...store.records.values()];
                trigger(getAll, "onsuccess");
                if (this.failNextReadTransaction) {
                  this.failNextReadTransaction = false;
                  queueMicrotask(() => {
                    tx.error = new Error("Simulated IndexedDB read transaction abort");
                    trigger(tx, "onabort");
                  });
                } else {
                  scheduleComplete();
                }
              });
              return getAll;
            },
            put: (record: unknown) => {
              const key = String((record as Record<string, unknown>)[store.keyPath]);
              store.records.set(key, record);
              scheduleComplete();
            },
          });
          return tx;
        },
        close: () => undefined,
      };
      request.result = db;
      if (version > oldVersion) {
        dbState.version = version;
        trigger(request, "onupgradeneeded", { oldVersion });
      }
      trigger(request, "onsuccess");
    });
    return request;
  };

  deleteDatabase = (name: string) => {
    const request: FakeEventTarget = {};
    queueMicrotask(() => {
      this.databasesByName.delete(name);
      request.onsuccess?.();
    });
    return request;
  };
}

afterEach(() => {
  values.clear();
  if (originalIndexedDB) Object.defineProperty(globalThis, "indexedDB", originalIndexedDB);
  else Reflect.deleteProperty(globalThis, "indexedDB");
});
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


describe("IndexedDB backup and restore", () => {
  it("round-trips reminder images and local speech corrections", async () => {
    const fake = new FakeIndexedDB();
    fake.seed("dailynova_reminder_images", "images", "id", [
      { id: "image-1", dataUrl: "data:image/png;base64,AA==" },
    ]);
    fake.seed("dailynova_speech", "speech_user_corrections", "heard_phrase", [
      { heard_phrase: "forgex", corrected_phrase: "ForgeX", count: 2, updated_at: "2026-12-14T00:00:00.000Z" },
    ]);
    Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: fake });

    const backup = await createFullBackup();
    expect(backup.indexedDB).toHaveLength(2);
    expect(backup.indexedDB[0].records).toHaveLength(1);
    expect(backup.indexedDB[1].records).toHaveLength(1);

    fake.clearStore("dailynova_reminder_images", "images");
    fake.clearStore("dailynova_speech", "speech_user_corrections");
    const result = await restoreFullBackup(backup);

    expect(result.failures).toEqual([]);
    expect(result.addedRecords).toBe(2);
    expect(fake.readStore("dailynova_reminder_images", "images")).toEqual(backup.indexedDB[0].records);
    expect(fake.readStore("dailynova_speech", "speech_user_corrections")).toEqual(backup.indexedDB[1].records);
  });

  it("rejects a backup when an IndexedDB read transaction aborts", async () => {
    const fake = new FakeIndexedDB();
    fake.seed("dailynova_reminder_images", "images", "id", [
      { id: "image-1", dataUrl: "data:image/png;base64,AA==" },
    ]);
    fake.failNextReadTransaction = true;
    Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: fake });

    await expect(createFullBackup()).rejects.toThrow("Simulated IndexedDB read transaction abort");
  });
});
