import { isDailyNovaStorageKey } from "@/lib/data-management";
import { storage } from "@/lib/storage";

export const DAILY_NOVA_BACKUP_FORMAT = "daily-nova-full-backup";
export const DAILY_NOVA_BACKUP_VERSION = 1;

const EXCLUDED_KEYS = new Set([
  "dailynova_app_pin",
  "dailynova_diary_pin",
  "dailynova_journal_pin",
  "dailynova_pin_failed_attempts",
  "dailynova_pin_locked_until",
  "dailynova_lock_enabled",
  "dailynova_diary_lock",
  "dailynova_journal_lock",
  "dailynova_biometric_enabled",
  "dailynova_first_launch",
  "dn_widget_reminders",
]);

const IDB_STORES = [
  { database: "dailynova_reminder_images", store: "images", keyPath: "id" },
  { database: "dailynova_speech", store: "speech_user_corrections", keyPath: "heard_phrase" },
] as const;

export interface DailyNovaBackup {
  format: typeof DAILY_NOVA_BACKUP_FORMAT;
  version: typeof DAILY_NOVA_BACKUP_VERSION;
  createdAt: string;
  localStorage: Record<string, string>;
  indexedDB: Array<{ database: string; store: string; records: unknown[] }>;
  notes: string[];
}

export interface BackupConflict {
  id: string;
  location: string;
  recordKey: string;
  current: unknown;
  incoming: unknown;
}

export interface BackupPreview {
  newKeys: number;
  newRecords: number;
  duplicates: number;
  settingsKept: number;
  conflicts: BackupConflict[];
}

export interface RestoreResult {
  addedKeys: number;
  addedRecords: number;
  resolvedConflicts: number;
  failures: string[];
}

type ConflictChoices = Record<string, "current" | "backup">;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const getRecordKey = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (!isObject(value)) return JSON.stringify(value);
  if (typeof value.id === "string") return value.id;
  if (typeof value.heard_phrase === "string") return value.heard_phrase;
  if (typeof value.text === "string") return value.text;
  return JSON.stringify(value);
};

const sameValue = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const readExistingStore = async (database: string, store: string): Promise<unknown[]> => {
  if (typeof indexedDB === "undefined") throw new Error("IndexedDB is unavailable; a complete backup cannot be created or restored.");
  const factory = indexedDB as IDBFactory & { databases?: () => Promise<Array<{ name?: string }>> };
  if (factory.databases) {
    const known = await factory.databases();
    if (!known.some((item) => item.name === database)) return [];
  }

  return new Promise((resolve, reject) => {
    let created = false;
    const request = indexedDB.open(database);
    request.onupgradeneeded = (event) => {
      if ((event as IDBVersionChangeEvent).oldVersion === 0) created = true;
    };
    request.onerror = () => reject(request.error || new Error("Could not open local database"));
    request.onsuccess = () => {
      const db = request.result;
      if (created) {
        const name = db.name;
        db.close();
        indexedDB.deleteDatabase(name);
        resolve([]);
        return;
      }
      if (!db.objectStoreNames.contains(store)) {
        db.close();
        resolve([]);
        return;
      }
      try {
        const transaction = db.transaction(store, "readonly");
        const getAll = transaction.objectStore(store).getAll();
        let records: unknown[] = [];
        let settled = false;

        const fail = (error: unknown) => {
          if (settled) return;
          settled = true;
          db.close();
          reject(error instanceof Error ? error : new Error("Could not read local database"));
        };

        // A request can succeed before its transaction later aborts. Do not
        // report a complete backup until the entire read transaction commits.
        getAll.onsuccess = () => {
          records = Array.isArray(getAll.result) ? getAll.result : [];
        };
        getAll.onerror = () => fail(getAll.error || new Error("Could not read local database"));
        transaction.oncomplete = () => {
          if (settled) return;
          settled = true;
          db.close();
          resolve(records);
        };
        transaction.onerror = () => fail(transaction.error || new Error("Could not read local database"));
        transaction.onabort = () => fail(transaction.error || new Error("Local database read was cancelled"));
      } catch (error) {
        db.close();
        reject(error);
      }
    };
  });
};

const writeStore = async (database: string, store: string, keyPath: string, records: unknown[]) => {
  if (typeof indexedDB === "undefined") throw new Error("IndexedDB is unavailable");
  const open = (version?: number) => new Promise<IDBDatabase>((resolve, reject) => {
    const request = version ? indexedDB.open(database, version) : indexedDB.open(database);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(store)) {
        request.result.createObjectStore(store, { keyPath });
      }
    };
    request.onerror = () => reject(request.error || new Error("Could not open local database"));
    request.onsuccess = () => resolve(request.result);
  });

  let db = await open();
  if (!db.objectStoreNames.contains(store)) {
    const nextVersion = db.version + 1;
    db.close();
    db = await open(nextVersion);
  }
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(store, "readwrite");
    const objectStore = transaction.objectStore(store);
    for (const record of records) objectStore.put(record);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not write local database"));
    transaction.onabort = () => reject(transaction.error || new Error("Local database write was cancelled"));
  }).finally(() => db.close());
};

const mergeArrays = (
  location: string,
  current: unknown[],
  incoming: unknown[],
  conflicts: BackupConflict[],
  choices: ConflictChoices = {},
) => {
  const merged = [...current];
  let newRecords = 0;
  let duplicates = 0;
  let resolvedConflicts = 0;

  for (const item of incoming) {
    const recordKey = getRecordKey(item);
    const index = merged.findIndex((existing) => getRecordKey(existing) === recordKey);
    if (index < 0) {
      merged.push(item);
      newRecords += 1;
      continue;
    }
    if (sameValue(merged[index], item)) {
      duplicates += 1;
      continue;
    }

    const id = `${location}:${encodeURIComponent(recordKey)}`;
    conflicts.push({ id, location, recordKey, current: merged[index], incoming: item });
    if (choices[id] === "backup") {
      merged[index] = item;
      resolvedConflicts += 1;
    }
  }
  return { merged, newRecords, duplicates, resolvedConflicts };
};

export async function createFullBackup(): Promise<DailyNovaBackup> {
  const localStorageData: Record<string, string> = {};
  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index);
    if (!key || !isDailyNovaStorageKey(key) || EXCLUDED_KEYS.has(key)) continue;
    const value = localStorage.getItem(key);
    if (value !== null) localStorageData[key] = value;
  }

  const stores: DailyNovaBackup["indexedDB"] = [];
  const notes: string[] = [
    "App PINs, biometric settings and lockout counters are device-specific and are not included. Set up app locks again after restoring.",
    "Restore merges into existing data. When the same record ID has different content, you choose which version to keep.",
  ];
  for (const definition of IDB_STORES) {
    // Never create a backup that silently omits local database content.
    const records = await readExistingStore(definition.database, definition.store);
    if (records.length > 0) stores.push({ database: definition.database, store: definition.store, records });
  }

  return {
    format: DAILY_NOVA_BACKUP_FORMAT,
    version: DAILY_NOVA_BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    localStorage: localStorageData,
    indexedDB: stores,
    notes,
  };
}

export function parseFullBackup(raw: string): DailyNovaBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("This file is not valid JSON.");
  }
  if (!isObject(parsed) || parsed.format !== DAILY_NOVA_BACKUP_FORMAT) {
    throw new Error("This is not a Daily Nova full backup.");
  }
  if (parsed.version !== DAILY_NOVA_BACKUP_VERSION) {
    throw new Error(`Backup version ${String(parsed.version)} is not supported by this app version.`);
  }
  if (
    !isObject(parsed.localStorage) ||
    !Array.isArray(parsed.indexedDB) ||
    typeof parsed.createdAt !== "string" ||
    !Number.isFinite(Date.parse(parsed.createdAt)) ||
    !Array.isArray(parsed.notes) ||
    !parsed.notes.every((note) => typeof note === "string")
  ) {
    throw new Error("The backup structure is incomplete or damaged.");
  }
  for (const [key, value] of Object.entries(parsed.localStorage)) {
    if (!isDailyNovaStorageKey(key) || EXCLUDED_KEYS.has(key) || typeof value !== "string") {
      throw new Error("The backup contains an unsupported storage entry.");
    }
  }
  for (const store of parsed.indexedDB) {
    const definition = isObject(store)
      ? IDB_STORES.find((item) => item.database === store.database && item.store === store.store)
      : undefined;
    if (!definition || !Array.isArray(store.records)) {
      throw new Error("The backup contains an unsupported local database section.");
    }
    if (store.records.some((record) =>
      !isObject(record) ||
      typeof record[definition.keyPath] !== "string" ||
      !(record[definition.keyPath] as string).trim()
    )) {
      throw new Error(`The ${definition.store} backup contains an invalid record.`);
    }
  }
  return parsed as unknown as DailyNovaBackup;
}

const calculateMerge = async (backup: DailyNovaBackup, choices: ConflictChoices = {}) => {
  const preview: BackupPreview = { newKeys: 0, newRecords: 0, duplicates: 0, settingsKept: 0, conflicts: [] };
  const localWrites: Record<string, string> = {};

  for (const [key, incomingRaw] of Object.entries(backup.localStorage)) {
    const currentRaw = localStorage.getItem(key);
    if (currentRaw === null) {
      localWrites[key] = incomingRaw;
      preview.newKeys += 1;
      continue;
    }
    if (currentRaw === incomingRaw) {
      preview.duplicates += 1;
      continue;
    }

    let currentValue: unknown;
    let incomingValue: unknown;
    try {
      currentValue = JSON.parse(currentRaw);
      incomingValue = JSON.parse(incomingRaw);
    } catch {
      const id = `localStorage:${encodeURIComponent(key)}:invalid-json`;
      preview.conflicts.push({
        id,
        location: `localStorage:${key}`,
        recordKey: "__invalid_json__",
        current: currentRaw,
        incoming: incomingRaw,
      });
      if (choices[id] === "backup") localWrites[key] = incomingRaw;
      else if (choices[id] === "current") preview.settingsKept += 1;
      continue;
    }

    if (Array.isArray(currentValue) && Array.isArray(incomingValue)) {
      const merged = mergeArrays(`localStorage:${key}`, currentValue, incomingValue, preview.conflicts, choices);
      localWrites[key] = JSON.stringify(merged.merged);
      preview.newRecords += merged.newRecords;
      preview.duplicates += merged.duplicates;
    } else {
      // Existing preferences/settings win by default; missing settings are restored.
      preview.settingsKept += 1;
    }
  }

  const databaseWrites: Array<{ database: string; store: string; keyPath: string; records: unknown[] }> = [];
  for (const savedStore of backup.indexedDB) {
    const definition = IDB_STORES.find((item) => item.database === savedStore.database && item.store === savedStore.store);
    if (!definition) continue;
    const currentRecords = await readExistingStore(savedStore.database, savedStore.store);
    const merged = mergeArrays(`indexedDB:${savedStore.database}:${savedStore.store}`, currentRecords, savedStore.records, preview.conflicts, choices);
    databaseWrites.push({ database: savedStore.database, store: savedStore.store, keyPath: definition.keyPath, records: merged.merged });
    preview.newRecords += merged.newRecords;
    preview.duplicates += merged.duplicates;
  }

  return { preview, localWrites, databaseWrites };
};

export async function previewFullBackup(backup: DailyNovaBackup): Promise<BackupPreview> {
  return (await calculateMerge(backup)).preview;
}

export async function restoreFullBackup(backup: DailyNovaBackup, choices: ConflictChoices = {}): Promise<RestoreResult> {
  // Validate again immediately before applying any changes.
  const validated = parseFullBackup(JSON.stringify(backup));
  const { localWrites, databaseWrites, preview } = await calculateMerge(validated, choices);
  const unresolved = preview.conflicts.filter((conflict) => choices[conflict.id] !== "current" && choices[conflict.id] !== "backup");
  if (unresolved.length > 0) {
    throw new Error(`Choose which version to keep for all ${unresolved.length} backup conflict(s) before restoring.`);
  }
  const result: RestoreResult = { addedKeys: 0, addedRecords: 0, resolvedConflicts: 0, failures: [] };

  for (const [key, value] of Object.entries(localWrites)) {
    try {
      localStorage.setItem(key, value);
      storage.clearReadIssue(key);
      result.addedKeys += 1;
    } catch {
      result.failures.push(`Could not restore local data: ${key}`);
    }
  }
  for (const savedStore of databaseWrites) {
    try {
      await writeStore(savedStore.database, savedStore.store, savedStore.keyPath, savedStore.records);
      result.addedRecords += savedStore.records.length;
    } catch {
      result.failures.push(`Could not restore local database: ${savedStore.database}/${savedStore.store}`);
    }
  }
  result.resolvedConflicts = preview.conflicts.filter((conflict) => choices[conflict.id] !== undefined).length;
  return result;
}
