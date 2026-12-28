import { storage, Task } from "@/lib/storage";
import { notificationService } from "@/lib/notifications";
import { earlyReminderLevel } from "@/lib/reminder-status";
import { getNextRepeatOccurrenceInfo } from "@/lib/task-occurrence";

const minutes = (value: number) => value * 60 * 1000;

export const getTaskNotificationId = (taskId: string, offset: number) => {
  const numeric = Number.parseInt(taskId, 10);
  if (Number.isFinite(numeric)) return offset + (numeric % 100000);
  let hash = 0;
  for (let i = 0; i < taskId.length; i++) hash = ((hash << 5) - hash + taskId.charCodeAt(i)) | 0;
  return offset + (Math.abs(hash) % 100000);
};

export const getTaskRepeatConfig = (task: Task) => task.repeat && task.repeat.unit !== 'none'
  ? {
      unit: task.repeat.unit as 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year',
      every: Math.max(1, task.repeat.every || 1),
      count: task.duration?.type === 'count' ? task.duration.count : undefined,
      until: task.duration?.type === 'until' ? task.duration.until : undefined,
    }
  : undefined;

export const parseTaskReminder = (text: string): Pick<Task, "dueDate" | "dueTime"> => {
  const lower = text.toLowerCase();
  const timeMatch = lower.match(/\b(?:by|at|around|before)?\s*(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?|am|pm)?\b/);
  if (!timeMatch) return {};

  let hour = Number.parseInt(timeMatch[1], 10);
  const minute = Number.parseInt(timeMatch[2] || "0", 10);
  const meridiem = timeMatch[3]?.replace(/\./g, "");
  if (Number.isNaN(hour) || hour > 23 || minute > 59) return {};

  if (meridiem === "pm" && hour < 12) hour += 12;
  if (meridiem === "am" && hour === 12) hour = 0;

  const due = new Date();
  if (/\btomorrow\b/.test(lower)) due.setDate(due.getDate() + 1);
  due.setHours(hour, minute, 0, 0);
  if (!/\btoday\b/.test(lower) && !/\btomorrow\b/.test(lower) && due <= new Date()) {
    due.setDate(due.getDate() + 1);
  }

  return {
    dueDate: `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, "0")}-${String(due.getDate()).padStart(2, "0")}`,
    dueTime: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
  };
};

export const scheduleTaskNotifications = async (task: Task) => {
  // Clear the previous schedule first so edits, completion, disabled reminders,
  // invalid dates and past one-off tasks cannot leave stale notifications behind.
  await cancelTaskNotifications(task);
  if (task.enabled === false || !task.dueDate || !task.dueTime || task.completed) return;

  const originalTaskTime = new Date(`${task.dueDate}T${task.dueTime}`);
  if (Number.isNaN(originalTaskTime.getTime())) return;
  const occurrence = getNextRepeatOccurrenceInfo(originalTaskTime, task.repeat, task.duration);
  if (!occurrence) return;
  const taskTime = occurrence.date;

  const label = taskTime.toDateString() === new Date().toDateString() ? "Today" : taskTime.toLocaleDateString();
  const repeat = getTaskRepeatConfig(task);
  // The native scheduler's count starts at the supplied date. Reduce it by
  // the occurrences that have already elapsed so a past reminder cannot gain
  // extra repeats when it is reconciled after a long absence.
  if (repeat?.count) repeat.count = Math.max(1, repeat.count - occurrence.index);
  const remainingRepeatDuration = repeat?.count
    ? { type: "count" as const, count: repeat.count }
    : repeat?.until
      ? { type: "until" as const, until: repeat.until }
      : undefined;
  const description = task.description?.trim();

  await notificationService.scheduleTaskAlarm({
    id: getTaskNotificationId(task.id, 2000),
    title: task.title,
    body: description ? `${description} · ${label} · ${taskTime.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : `${label} · ${taskTime.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`,
    at: taskTime,
    repeat,
    alertLevel: task.alertLevel || 'light',
    notificationSound: task.notificationSound || 'gentle',
    vibrationEnabled: task.vibrationEnabled !== false,
    taskId: task.id,
    snoozeMinutes: task.snoozeMinutes || 10,
    route: "/tasks",
  });

  if (task.reminderBefore) {
    const offsetMs = minutes(task.reminderBefore);
    let earlyAnchor = taskTime;
    let earlyTime = new Date(taskTime.getTime() - offsetMs);
    let earlyRepeat = repeat;

    // If the next due time is already inside its early-reminder window,
    // skip that early alert but retain the early alerts for later repetitions.
    if (earlyTime <= new Date() && repeat) {
      let searchAfter = taskTime;
      let found = false;
      for (let attempts = 0; attempts < 2_000; attempts += 1) {
        const next = getNextRepeatOccurrenceInfo(taskTime, task.repeat, remainingRepeatDuration, searchAfter);
        if (!next) break;
        earlyAnchor = next.date;
        earlyTime = new Date(earlyAnchor.getTime() - offsetMs);
        if (earlyTime > new Date()) {
          earlyRepeat = repeat.count
            ? { ...repeat, count: Math.max(1, repeat.count - next.index) }
            : repeat;
          found = true;
          break;
        }
        searchAfter = next.date;
      }
      if (!found) earlyTime = new Date(0);
    }

    if (earlyTime > new Date()) {
      await notificationService.scheduleTaskAlarm({
        id: getTaskNotificationId(task.id, 3000),
        title: task.title,
        body: `Reminder in ${task.reminderBefore} minutes${description ? ` · ${description}` : ""}`,
        at: earlyTime,
        repeat: earlyRepeat,
        repeatAnchorAt: earlyAnchor,
        repeatOffsetMs: -offsetMs,
        alertLevel: earlyReminderLevel(),
        notificationSound: task.notificationSound || 'gentle',
        vibrationEnabled: task.vibrationEnabled !== false,
        taskId: task.id,
        snoozeMinutes: task.snoozeMinutes || 10,
        route: "/tasks",
      });
    }
  }

  if (task.reminderAfter) {
    const offsetMs = minutes(task.reminderAfter);
    await notificationService.scheduleTaskAlarm({
      id: getTaskNotificationId(task.id, 4000),
      title: task.title,
      body: `Did you complete it?`,
      at: new Date(taskTime.getTime() + offsetMs),
      repeat,
      repeatAnchorAt: taskTime,
      repeatOffsetMs: offsetMs,
      alertLevel: task.alertLevel || 'light',
      notificationSound: task.notificationSound || 'gentle',
      vibrationEnabled: task.vibrationEnabled !== false,
      taskId: task.id,
      snoozeMinutes: task.snoozeMinutes || 10,
      route: "/tasks",
    });
  }
};

export const cancelTaskNotifications = async (task: Task) => {
  await notificationService.cancelNotification(getTaskNotificationId(task.id, 2000));
  await notificationService.cancelNotification(getTaskNotificationId(task.id, 3000));
  await notificationService.cancelNotification(getTaskNotificationId(task.id, 4000));
  await notificationService.cancelNotification(getTaskNotificationId(task.id, 9000));
};

export const rescheduleAllTaskNotifications = async () => {
  // Reconcile every stored task, not just active ones. The scheduler cancels
  // stale IDs for completed, paused, unscheduled and invalid tasks.
  for (const task of storage.getTasks()) {
    await scheduleTaskNotifications(task);
  }
};

export const cancelAllTaskNotifications = async () => {
  for (const task of storage.getTasks()) await cancelTaskNotifications(task);
};