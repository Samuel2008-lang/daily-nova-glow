import type { Task } from "@/lib/storage";
import { getNextRepeatOccurrenceInfo } from "@/lib/task-occurrence";

export type ReminderBucket = "completed" | "disabled" | "missed" | "today" | "upcoming" | "nodate";

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const isRepeating = (t: Task) => !!t.repeat && t.repeat.unit !== "none";

/** Which dashboard list a reminder belongs in at `now`. */
export const getReminderBucket = (task: Task, now: Date = new Date()): ReminderBucket => {
  if (task.completed) return "completed";
  if (task.enabled === false) return "disabled";
  if (!task.dueDate && !task.snoozedUntil) return "nodate";
  let due: Date;
  if (task.snoozedUntil) {
    due = new Date(task.snoozedUntil);
  } else if (isRepeating(task)) {
    const firstDue = new Date(`${task.dueDate}T${task.dueTime || "23:59"}:00`);
    const nextOccurrence = getNextRepeatOccurrenceInfo(firstDue, task.repeat, task.duration, now);
    if (!nextOccurrence) return "missed";
    due = nextOccurrence.date;
  } else {
    due = new Date(`${task.dueDate}T${task.dueTime || "23:59"}:00`);
  }
  if (!Number.isFinite(due.getTime())) return "nodate";
  if (ymd(due) === ymd(now)) return "today";
  if (due.getTime() < now.getTime()) return "missed";
  return "upcoming";
};

/** New reminders require a title and an actual future date and time. */
export const isValidFutureReminder = (title: string, dueDate: string, dueTime: string, now: Date = new Date()) => {
  if (!title.trim() || !dueDate || !dueTime) return false;
  const due = new Date(`${dueDate}T${dueTime}:00`);
  return Number.isFinite(due.getTime()) && due.getTime() > now.getTime();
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

/** Count badges are intentionally hidden when their count is zero. */
export const shouldShowReminderCount = (count: number): boolean => count > 0;

export type ReminderNavigationTarget = {
  tab: "today" | "upcoming" | "attention" | "done";
  attentionFilter: "all" | "missed" | "paused" | "unscheduled";
};

/** Maps a reminder deep link to its dashboard tab and Attention filter. */
export const getReminderNavigationTarget = (
  task: Task,
  now: Date = new Date(),
): ReminderNavigationTarget => {
  const bucket = getReminderBucket(task, now);
  if (bucket === "today" || bucket === "upcoming") {
    return { tab: bucket, attentionFilter: "all" };
  }
  if (bucket === "completed") {
    return { tab: "done", attentionFilter: "all" };
  }
  return {
    tab: "attention",
    attentionFilter: bucket === "disabled" ? "paused" : bucket === "nodate" ? "unscheduled" : "missed",
  };
};
