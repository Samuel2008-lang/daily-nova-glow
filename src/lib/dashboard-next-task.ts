import type { Task } from "@/lib/storage";

/**
 * Select the earliest actionable future reminder for the Dashboard.
 * Completed, paused, unscheduled, invalid, and already-due reminders are
 * intentionally excluded. A future snooze takes precedence over the original
 * due date because it is the next time the reminder should surface.
 */
export function getNextUpcomingTask(tasks: Task[], now: Date = new Date()): Task | undefined {
  return tasks
    .filter((task) => !task.completed && task.enabled !== false)
    .map((task) => {
      const due = task.snoozedUntil
        ? new Date(task.snoozedUntil)
        : task.dueDate
          ? new Date(`${task.dueDate}T${task.dueTime || "23:59"}:00`)
          : null;
      return { task, timestamp: due?.getTime() ?? Number.NaN };
    })
    .filter(({ timestamp }) => Number.isFinite(timestamp) && timestamp > now.getTime())
    .sort((a, b) => a.timestamp - b.timestamp || new Date(a.task.createdAt).getTime() - new Date(b.task.createdAt).getTime())[0]?.task;
}
