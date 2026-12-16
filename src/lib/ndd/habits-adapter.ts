import type { Habit } from "@/lib/storage";
import type { DeletedHabit } from "@/lib/habit-trash";

const HABITS_KEY = "dailynova_ndd_habits";
const TRASH_KEY = "dailynova_ndd_habits_trash";

const read = <T,>(key: string): T[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value as T[] : [];
  } catch {
    return [];
  }
};

const write = <T,>(key: string, value: T[]): void => {
  localStorage.setItem(key, JSON.stringify(value));
};

export const nddHabitsStore = {
  get: (): Habit[] => read<Habit>(HABITS_KEY),
  save: (habits: Habit[]) => write(HABITS_KEY, habits),
  clear: () => localStorage.removeItem(HABITS_KEY),
  getTrash: (): DeletedHabit[] => read<DeletedHabit>(TRASH_KEY),
  saveTrash: (items: DeletedHabit[]) => write(TRASH_KEY, items),
  clearTrash: () => localStorage.removeItem(TRASH_KEY),
};
