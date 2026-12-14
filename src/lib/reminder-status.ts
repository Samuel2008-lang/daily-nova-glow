import type { Task } from "@/lib/storage";

export type ReminderBucket = "completed" | "disabled" | "missed" | "today" | "upcoming" | "nodate";

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const isRepeating = (t: Task) => !!t.repeat && t.repeat.unit !== "none";

/** Which dashboard list a reminder belongs in at `now`. */
export const getReminderBucket = (task: Task, now: Date = new Date()): ReminderBucket => {
  if (task.completed) return "completed";
  if (task.enabled === false) return "disabled";
  if (!task.dueDate && !task.snoozedUntil) return "nodate";
  const due = task.snoozedUntil
    ? new Date(task.snoozedUntil)
    : new Date(`${task.dueDate}T${task.dueTime || "23:59"}:00`);
  if (!Number.isFinite(due.getTime())) return "nodate";
  // Repeating reminders roll forward, so they are never "missed".
  if (!task.snoozedUntil && !isRepeating(task) && due.getTime() < now.getTime()) return "missed";
  if (!task.snoozedUntil && task.dueDate && task.dueDate < ymd(now)) return isRepeating(task) ? "today" : "missed";
  if (ymd(due) === ymd(now)) return "today";
  if (due.getTime() < now.getTime()) return "missed";
  return "upcoming";
};

/** Parse a real local calendar date and 24-hour time without JS date rollover. */
export const parseReminderDateTime = (dueDate: string, dueTime: string): Date | null => {
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueDate);
  const timeParts = /^(\d{2}):([0-5]\d)$/.exec(dueTime);
  if (!dateParts || !timeParts) return null;

  const year = Number(dateParts[1]);
  const month = Number(dateParts[2]);
  const day = Number(dateParts[3]);
  const hour = Number(timeParts[1]);
  const minute = Number(timeParts[2]);
  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23) return null;

  const due = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (due.getFullYear() !== year || due.getMonth() !== month - 1 || due.getDate() !== day) return null;
  return due;
};

/** New reminders require a title and an actual future date and time. */
export const isValidFutureReminder = (title: string, dueDate: string, dueTime: string, now: Date = new Date()) => {
  if (!title.trim()) return false;
  const due = parseReminderDateTime(dueDate, dueTime);
  return !!due && due.getTime() > now.getTime();
};

/** Early reminders must never ring as a Strong alarm — they are always a light heads-up. */
export const earlyReminderLevel = () => "light" as const;

export const EARLY_REMINDER_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: "Off" },
  { value: 5, label: "5 minutes before" },
  { value: 10, label: "10 minutes before" },
  { value: 15, label: "15 minutes before" },
  { value: 30, label: "30 minutes before" },
  { value: 60, label: "1 hour before" },
  { value: 1440, label: "1 day before" },
];

export const SNOOZE_OPTIONS = [5, 10, 15, 30];
