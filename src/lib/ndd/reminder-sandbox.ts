/**
 * Isolated NDD-only reminder fixtures.
 *
 * This sandbox deliberately does not import the production task store, task
 * selectors, notes, diary, journal, habits, or attachment services.
 */

export type NddReminderFixture = {
  id: string;
  dueAt: string | null;
  status: "active" | "paused" | "completed";
  alertLevel: "light" | "medium" | "strong";
  snoozeMinutes: number;
  repeatEvery: number | null;
  repeatUnit: "day" | "week" | "month" | null;
  reminderBeforeMinutes: number;
  vibrationEnabled: boolean;
  updatedAt: string;
};

const SANDBOX_KEY = "dailynova_ndd_reminder_fixtures_v1";

const safeStorage = (): Storage | null => {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
};

const readFixtures = (): NddReminderFixture[] => {
  const storage = safeStorage();
  if (!storage) return [];
  try {
    const value: unknown = JSON.parse(storage.getItem(SANDBOX_KEY) ?? "[]");
    return Array.isArray(value) ? value as NddReminderFixture[] : [];
  } catch {
    return [];
  }
};

const writeFixtures = (fixtures: NddReminderFixture[]): boolean => {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    storage.setItem(SANDBOX_KEY, JSON.stringify(fixtures));
    return true;
  } catch {
    return false;
  }
};

export const listNddReminderFixtures = (): NddReminderFixture[] => readFixtures();

export const createNddReminderFixture = (
  overrides: Partial<Omit<NddReminderFixture, "id" | "updatedAt">> = {},
): NddReminderFixture | null => {
  const fixture: NddReminderFixture = {
    id: `ndd-reminder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    dueAt: null,
    status: "active",
    alertLevel: "medium",
    snoozeMinutes: 10,
    repeatEvery: null,
    repeatUnit: null,
    reminderBeforeMinutes: 0,
    vibrationEnabled: true,
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
  return writeFixtures([...readFixtures(), fixture]) ? fixture : null;
};

export const updateNddReminderFixture = (
  id: string,
  changes: Partial<Omit<NddReminderFixture, "id">>,
): NddReminderFixture | null => {
  const fixtures = readFixtures();
  const index = fixtures.findIndex((fixture) => fixture.id === id);
  if (index < 0) return null;
  const updated = {
    ...fixtures[index],
    ...changes,
    id,
    updatedAt: new Date().toISOString(),
  };
  fixtures[index] = updated;
  return writeFixtures(fixtures) ? updated : null;
};

export const deleteNddReminderFixture = (id: string): boolean => {
  const fixtures = readFixtures();
  return writeFixtures(fixtures.filter((fixture) => fixture.id !== id));
};

export const clearNddReminderFixtures = (): boolean => writeFixtures([]);

export const NDD_REMINDER_SANDBOX_KEY = SANDBOX_KEY;
