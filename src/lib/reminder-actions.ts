import { storage, Task } from "@/lib/storage";
import { notificationService } from "@/lib/notifications";
import { cancelTaskNotifications, getTaskNotificationId } from "@/lib/task-reminders";

export interface ReminderActionPayload {
  taskId?: string;
  visibleId?: number;
  title?: string;
  alertLevel?: "light" | "medium" | "strong";
  notificationSound?: Task["notificationSound"];
  snoozeMinutes?: number;
  vibrationEnabled?: boolean;
}

const notifyTaskChanges = () => window.dispatchEvent(new Event("dailynova:tasks-updated"));

const getTask = (taskId?: string): Task | undefined => {
  if (!taskId) return undefined;
  return storage.getTasks().find((task) => task.id === taskId);
};

export const completeReminder = async (payload: ReminderActionPayload) => {
  const clearVisible = payload.visibleId
    ? notificationService.clearVisibleNotification(payload.visibleId).catch((error) => {
        console.warn("Could not immediately clear the delivered reminder notification.", error);
      })
    : Promise.resolve();
  const task = getTask(payload.taskId);
  if (!task) {
    await clearVisible;
    return;
  }
  const nowIso = new Date().toISOString();
  storage.saveTasks(storage.getTasks().map((item) => item.id === task.id
    ? { ...item, completed: true, completedAt: nowIso, snoozedUntil: undefined }
    : item));
  // Update open screens immediately; Android notification cleanup can finish
  // afterwards without delaying the user's completion action.
  notifyTaskChanges();
  await Promise.all([clearVisible, cancelTaskNotifications(task)]);
};


export const snoozeReminder = async (payload: ReminderActionPayload) => {
  if (payload.visibleId) await notificationService.clearVisibleNotification(payload.visibleId);
  if (!payload.taskId) return;
  const task = getTask(payload.taskId);
  const snoozeMinutes = Math.max(1, Number(payload.snoozeMinutes || task?.snoozeMinutes || 10));
  const snoozedUntil = new Date(Date.now() + snoozeMinutes * 60 * 1000);
  if (task) {
    storage.saveTasks(storage.getTasks().map((item) => item.id === task.id ? { ...item, snoozedUntil: snoozedUntil.toISOString() } : item));
  }
  const snoozeId = getTaskNotificationId(payload.taskId, 9000);
  await notificationService.cancelExactNotification(snoozeId);
  await notificationService.scheduleTaskAlarm({
    id: snoozeId,
    title: task?.title || payload.title || "Reminder",
    body: `Snoozed for ${snoozeMinutes} minutes`,
    at: snoozedUntil,
    alertLevel: task?.alertLevel || payload.alertLevel || "medium",
    notificationSound: task?.notificationSound || payload.notificationSound || "gentle",
    vibrationEnabled: task?.vibrationEnabled !== false && payload.vibrationEnabled !== false,
    taskId: payload.taskId,
    snoozeMinutes,
    route: "/tasks",
  });
  notifyTaskChanges();
};
