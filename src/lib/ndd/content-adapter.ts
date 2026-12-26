import type { DiaryEntry, JournalEntry, Note } from "@/lib/storage";

const KEYS = {
  notes: "dailynova_ndd_notes",
  diary: "dailynova_ndd_diary",
  journal: "dailynova_ndd_journal",
} as const;

const read = <T,>(key: string): T[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value as T[] : [];
  } catch {
    return [];
  }
};
const write = <T,>(key: string, value: T[]): void => localStorage.setItem(key, JSON.stringify(value));
const clear = (key: string): void => localStorage.removeItem(key);

export const nddContentStore = {
  getNotes: (): Note[] => read<Note>(KEYS.notes),
  saveNotes: (items: Note[]) => write(KEYS.notes, items),
  clearNotes: () => clear(KEYS.notes),
  getDiaryEntries: (): DiaryEntry[] => read<DiaryEntry>(KEYS.diary),
  saveDiaryEntries: (items: DiaryEntry[]) => write(KEYS.diary, items),
  clearDiaryEntries: () => clear(KEYS.diary),
  getJournalEntries: (): JournalEntry[] => read<JournalEntry>(KEYS.journal),
  saveJournalEntries: (items: JournalEntry[]) => write(KEYS.journal, items),
  clearJournalEntries: () => clear(KEYS.journal),
};
