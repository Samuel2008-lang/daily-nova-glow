// Local storage utilities for Daily Nova

export interface Note {
  id: string;
  topic: string;
  content: string;
  category?: string;
  createdAt: string;
  updatedAt: string;
}

export type RepeatUnit = 'none' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';
export type AlertLevel = 'light' | 'medium' | 'strong';
export type DurationType = 'forever' | 'count' | 'until';
/**
 * App sounds ship with the build; `system_*` values use the phone's own
 * notification / ringtone / alarm tones (resolved natively on Android).
 */
export type ReminderSound =
  | 'gentle'
  | 'classic'
  | 'system_notification'
  | 'system_ringtone'
  | 'system_alarm'
  | `custom:${string}`;

export interface TaskRepeat { unit: RepeatUnit; every: number }
export interface TaskDuration { type: DurationType; count?: number; until?: string }

export interface ChecklistItem { id: string; text: string; done: boolean }

/** Offline, device-GPS-only geofence trigger. Coordinates never leave the device. */
export interface TaskLocation {
  lat: number;
  lng: number;
  /** Trigger radius in meters. */
  radius: number;
  trigger: 'arrive' | 'leave';
  label?: string;
  /** true = repeat every time; false = fire once then complete. */
  everyTime?: boolean;
}

export interface Task {
  id: string;
  /** Primary reminder text. `title` is kept in sync for backward compatibility. */
  title: string;
  memo?: string;
  description?: string;
  completed: boolean;
  completedAt?: string;
  important?: boolean;
  color?: string;
  category?: string;
  checklist?: ChecklistItem[];
  /** IDs of images stored in IndexedDB via `reminder-images.ts`. */
  imageIds?: string[];
  /** Offline geofence trigger (device GPS only). */
  location?: TaskLocation;
  dueDate?: string;
  dueTime?: string;
  reminderBefore?: number;
  reminderAfter?: number;
  repeat?: TaskRepeat;
  duration?: TaskDuration;
  alertLevel?: AlertLevel;
  notificationSound?: ReminderSound;
  snoozeMinutes?: number;
  /** Vibrate when the reminder fires (default true). */
  vibrationEnabled?: boolean;
  /** false = reminder kept but nothing is scheduled (default true). */
  enabled?: boolean;
  /** Last time the reminder actually fired. */
  lastTriggeredAt?: string;
  /** One-off snooze timestamp, stored locally so the dashboard reflects it. */
  snoozedUntil?: string;
  createdAt: string;
}


export interface Habit {
  id: string;
  name: string;
  description?: string;
  category?: string;
  completedDates: string[];
  lastMarkedDate?: string;
  streak: number;
  reminderEnabled?: boolean;
  reminderHour?: number;
  reminderMinute?: number;
  createdAt: string;
}

export interface JournalEntry {
  id: string;
  content: string;
  category?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DiaryEntry {
  id: string;
  date: string;
  content: string;
  category?: string;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEYS = {
  NOTES: 'dailynova_notes',
  TASKS: 'dailynova_tasks',
  HABITS: 'dailynova_habits',
  JOURNAL: 'dailynova_journal',
  DIARY: 'dailynova_diary',
  FIRST_LAUNCH: 'dailynova_first_launch',
};

export const STORAGE_ISSUE_EVENT = "dailynova:storage-issue";

export interface StorageIssue {
  key: string;
  kind: "read" | "write";
  reason: "invalid-json" | "invalid-shape" | "unavailable" | "quota";
}

const blockedKeys = new Set<string>();

const notifyStorageIssue = (issue: StorageIssue) => {
  if (typeof window === "undefined" || typeof CustomEvent === "undefined") return;
  window.setTimeout(() => {
    window.dispatchEvent(new CustomEvent<StorageIssue>(STORAGE_ISSUE_EVENT, { detail: issue }));
  }, 0);
};

const hasText = (value: Record<string, unknown>, key: string) =>
  typeof value[key] === "string" && (value[key] as string).trim().length > 0;

const isStoredRecord = (value: unknown, storageKey: string): value is { id: string } => {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    !("id" in value) ||
    typeof (value as { id?: unknown }).id !== "string" ||
    !(value as { id: string }).id.trim()
  ) return false;

  const record = value as Record<string, unknown>;
  switch (storageKey) {
    case STORAGE_KEYS.NOTES:
      return typeof record.topic === "string" && typeof record.content === "string" &&
        hasText(record, "createdAt") && hasText(record, "updatedAt");
    case STORAGE_KEYS.TASKS:
      return typeof record.title === "string" && typeof record.completed === "boolean" &&
        hasText(record, "createdAt") &&
        (record.checklist === undefined || Array.isArray(record.checklist)) &&
        (record.imageIds === undefined || Array.isArray(record.imageIds));
    case STORAGE_KEYS.HABITS:
      return hasText(record, "name") && Array.isArray(record.completedDates) &&
        record.completedDates.every((date) => typeof date === "string") &&
        typeof record.streak === "number" && hasText(record, "createdAt");
    case STORAGE_KEYS.JOURNAL:
      return typeof record.content === "string" && hasText(record, "createdAt") &&
        hasText(record, "updatedAt");
    case STORAGE_KEYS.DIARY:
      return hasText(record, "date") && typeof record.content === "string" &&
        hasText(record, "createdAt") && hasText(record, "updatedAt");
    default:
      return true;
  }
};

export const storage = {
  // Generic storage functions. Damaged originals are retained and made read-only
  // until a successful restore explicitly marks the key as repaired.
  get: <T>(key: string): T[] => {
    let data: string | null;
    try {
      data = localStorage.getItem(key);
    } catch {
      blockedKeys.add(key);
      notifyStorageIssue({ key, kind: "read", reason: "unavailable" });
      return [];
    }
    if (data === null) return [];

    let parsed: unknown;
    try {
      parsed = JSON.parse(data);
    } catch {
      blockedKeys.add(key);
      notifyStorageIssue({ key, kind: "read", reason: "invalid-json" });
      return [];
    }

    if (!Array.isArray(parsed)) {
      blockedKeys.add(key);
      notifyStorageIssue({ key, kind: "read", reason: "invalid-shape" });
      return [];
    }

    const valid = parsed.filter((record) => isStoredRecord(record, key));
    if (valid.length !== parsed.length) {
      blockedKeys.add(key);
      notifyStorageIssue({ key, kind: "read", reason: "invalid-shape" });
    }
    return valid as T[];
  },

  set: <T>(key: string, data: T[]): boolean => {
    if (blockedKeys.has(key)) {
      notifyStorageIssue({ key, kind: "write", reason: "invalid-shape" });
      return false;
    }
    if (!Array.isArray(data)) {
      notifyStorageIssue({ key, kind: "write", reason: "invalid-shape" });
      return false;
    }
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch {
      notifyStorageIssue({ key, kind: "write", reason: "quota" });
      return false;
    }
  },

  /** Read a single JSON value with validation, preserving damaged originals. */
  getJsonValue: <T>(key: string, validate: (value: unknown) => value is T, fallback: T): T => {
    let data: string | null;
    try {
      data = localStorage.getItem(key);
    } catch {
      blockedKeys.add(key);
      notifyStorageIssue({ key, kind: "read", reason: "unavailable" });
      return fallback;
    }
    if (data === null) return fallback;

    let parsed: unknown;
    try {
      parsed = JSON.parse(data);
    } catch {
      blockedKeys.add(key);
      notifyStorageIssue({ key, kind: "read", reason: "invalid-json" });
      return fallback;
    }

    if (!validate(parsed)) {
      blockedKeys.add(key);
      notifyStorageIssue({ key, kind: "read", reason: "invalid-shape" });
      return fallback;
    }
    return parsed;
  },

  /** Write validated JSON without overwriting a key whose original data is damaged. */
  setJsonValue: <T>(key: string, value: T, validate: (value: unknown) => value is T): boolean => {
    if (blockedKeys.has(key)) {
      notifyStorageIssue({ key, kind: "write", reason: "invalid-shape" });
      return false;
    }
    if (!validate(value)) {
      notifyStorageIssue({ key, kind: "write", reason: "invalid-shape" });
      return false;
    }
    try {
      const serialized = JSON.stringify(value);
      if (serialized === undefined) {
        notifyStorageIssue({ key, kind: "write", reason: "invalid-shape" });
        return false;
      }
      localStorage.setItem(key, serialized);
      return true;
    } catch {
      notifyStorageIssue({ key, kind: "write", reason: "quota" });
      return false;
    }
  },

  hasReadIssue: (key: string): boolean => blockedKeys.has(key),

  /** Call only after a validated restore has safely replaced this key. */
  clearReadIssue: (key: string): void => {
    blockedKeys.delete(key);
  },

  // Notes
  getNotes: (): Note[] => storage.get<Note>(STORAGE_KEYS.NOTES),
  saveNotes: (notes: Note[]): void => { storage.set(STORAGE_KEYS.NOTES, notes); },

  // Tasks
  getTasks: (): Task[] => storage.get<Task>(STORAGE_KEYS.TASKS),
  saveTasks: (tasks: Task[]): void => { storage.set(STORAGE_KEYS.TASKS, tasks); },

  // Habits
  getHabits: (): Habit[] => storage.get<Habit>(STORAGE_KEYS.HABITS),
  saveHabits: (habits: Habit[]): void => { storage.set(STORAGE_KEYS.HABITS, habits); },

  // Journal
  getJournalEntries: (): JournalEntry[] => storage.get<JournalEntry>(STORAGE_KEYS.JOURNAL),
  saveJournalEntries: (entries: JournalEntry[]): void => { storage.set(STORAGE_KEYS.JOURNAL, entries); },

  // Diary
  getDiaryEntries: (): DiaryEntry[] => storage.get<DiaryEntry>(STORAGE_KEYS.DIARY),
  saveDiaryEntries: (entries: DiaryEntry[]): void => { storage.set(STORAGE_KEYS.DIARY, entries); },

  // First launch
  isFirstLaunch: (): boolean => {
    try {
      return localStorage.getItem(STORAGE_KEYS.FIRST_LAUNCH) !== 'false';
    } catch {
      notifyStorageIssue({ key: STORAGE_KEYS.FIRST_LAUNCH, kind: "read", reason: "unavailable" });
      return true;
    }
  },
  setFirstLaunchComplete: (): void => {
    try {
      localStorage.setItem(STORAGE_KEYS.FIRST_LAUNCH, 'false');
    } catch {
      notifyStorageIssue({ key: STORAGE_KEYS.FIRST_LAUNCH, kind: "write", reason: "quota" });
    }
  },
};