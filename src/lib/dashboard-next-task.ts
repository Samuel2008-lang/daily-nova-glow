import type { Task } from "@/lib/storage";
import { getNextRepeatOccurrence } from "@/lib/task-occurrence";

/**
 * Select the earliest actionable future reminder for the Dashboard.
 * Repeating tasks roll forward using the same occurrence rules as scheduling.
 * A future snooze takes precedence over the normal recurrence.
 */
export function getNextUpcomingTask(tasks: Task[], now: Date = new Date()): Task | undefined {
  return tasks
    .filter((task) => !task.completed && task.enabled !== false)
    .map((task) => {
      const snooze = task.snoozedUntil ? new Date(task.snoozedUntil) : undefined;
      if (snooze && Number.isFinite(snooze.getTime()) && snooze > now) {
        return { task, timestamp: snooze.getTime() };
      }

      const due = task.dueDate
        ? new Date(task.dueDate + "T" + (task.dueTime || "23:59") + ":00")
        : undefined;
      const next = due
        ? getNextRepeatOccurrence(due, task.repeat, task.duration, now)
        : undefined;
      return { task, timestamp: next?.getTime() ?? Number.NaN };
    })
    .filter(({ timestamp }) => Number.isFinite(timestamp) && timestamp > now.getTime())
    .sort((a, b) => a.timestamp - b.timestamp || new Date(a.task.createdAt).getTime() - new Date(b.task.createdAt).getTime())[0]?.task;
}
