import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { storage, type ReminderSound } from "@/lib/storage";

const isNative = Capacitor.isNativePlatform();

type AlertLevel = "light" | "medium" | "strong";

/**
 * Resolves the sound resource for a channel.
 * `system_*` names are translated natively into the phone's own
 * notification / ringtone / alarm tones (see scripts/patch-native.mjs).
 */
const soundFileFor = (sound: ReminderSound = "gentle") => {
  if (sound.startsWith("custom:")) {
    try {
      return decodeURIComponent(sound.slice("custom:".length));
    } catch {
      return "dailynova_alarm_short.wav";
    }
  }
  switch (sound) {
    case "classic": return "dailynova_alarm_classic.wav";
    case "system_notification": return "system_notification";
    case "system_ringtone": return "system_ringtone";
    case "system_alarm": return "system_alarm";
    default: return "dailynova_alarm_short.wav";
  }
};

export const REMINDER_SOUNDS: ReminderSound[] = [
  "gentle",
  "classic",
  "system_notification",
  "system_ringtone",
  "system_alarm",
];

const channelForAlert = (level: AlertLevel, sound: ReminderSound = "gentle", vibrationEnabled = true): string => {
  const soundKey = sound.startsWith("custom:") ? `custom-${Math.abs(hashCode(sound))}` : sound;
  return `dailynova-reminders-${level}-${soundKey}-v5-${vibrationEnabled ? "vibrate" : "silent"}`;
};

/**
 * Master reminder switches from Settings. A category that is switched OFF must
 * never fire, no matter what individual items are configured with.
 * Absent key = enabled (existing users keep their reminders).
 */
export type ReminderChannelKey = "diary" | "journal" | "habits" | "tasks";

export const isReminderChannelEnabled = (key: ReminderChannelKey): boolean =>
  localStorage.getItem(`dailynova_notify_${key}`) !== "false";

export const setReminderChannelEnabled = (key: ReminderChannelKey, enabled: boolean) => {
  localStorage.setItem(`dailynova_notify_${key}`, String(enabled));
};

export const notificationService = {
  async requestPermission(): Promise<boolean> {
    if (!isNative) return false;
    try {
      const result = await LocalNotifications.requestPermissions();
      return result.display === "granted";
    } catch {
      return false;
    }
  },

  async scheduleDailyReminder(config: {
    id: number;
    title: string;
    body: string;
    hour: number;
    minute: number;
    route?: string;
  }) {
    if (!isNative) return;
    try {
      await this.ensureAlarmsChannel();
      await LocalNotifications.schedule({
        notifications: [
          {
            id: config.id,
            title: config.title,
            body: config.body,
         schedule: {
              on: { hour: config.hour, minute: config.minute },
              allowWhileIdle: true,
            },
            channelId: channelForAlert("medium", "gentle"),
            smallIcon: "ic_stat_icon_config_sample",
            iconColor: "#ff69b4",
            group: "daily-reminders",
            autoCancel: true,
            extra: { route: config.route || "/" },
          },
        ],
      });
    } catch (err) {
      console.error("Failed to schedule notification:", err);
    }
  },

  /**
   * Schedule a task alarm. Supports custom repeat intervals (every N minutes/hours/days/etc.)
   * by expanding into multiple absolute-time notifications, capped by `count` or `until`.
   */
  async scheduleTaskAlarm(config: {
    id: number;
    title: string;
    body: string;
    at: Date;
    repeat?: {
      unit: "minute" | "hour" | "day" | "week" | "month" | "year";
      every?: number;
      count?: number;
      until?: string; // YYYY-MM-DD
    };
    repeatAnchorAt?: Date;
    repeatOffsetMs?: number;
    alertLevel?: AlertLevel;
    notificationSound?: ReminderSound;
    taskId?: string;
    snoozeMinutes?: number;
    vibrationEnabled?: boolean;
    route?: string;
  }) {
    if (!isNative) return;
    if (!isReminderChannelEnabled("tasks")) return;
    const alertLevel = config.alertLevel || "light";
    const notificationSound = config.notificationSound || "gentle";
    const vibrationEnabled = config.vibrationEnabled !== false;
    const channelId = channelForAlert(alertLevel, notificationSound, vibrationEnabled);

    try {
      await this.ensureAlarmsChannel();
      if (notificationSound.startsWith("custom:")) {
        await LocalNotifications.createChannel?.({
          id: channelId,
          name: `Reminders ${alertLevel} (custom sound)`,
          description: "Reminder using the selected phone sound.",
          importance: alertLevel === "strong" ? 5 : alertLevel === "medium" ? 4 : 3,
          visibility: 1,
          vibration: vibrationEnabled,
          lights: true,
          lightColor: "#ff69b4",
          sound: soundFileFor(notificationSound),
        } as Parameters<typeof LocalNotifications.createChannel>[0]);
      }
      const repeatEvery = Math.max(1, config.repeat?.every || 1);
      const repeatEveryMs = config.repeat ? intervalMs(config.repeat.unit, repeatEvery) : undefined;
      const repeatAnchorAt = config.repeatAnchorAt || config.at;
      const repeatOffsetMs = config.repeatOffsetMs || 0;
      const repeatsForever = Capacitor.getPlatform() === "android" && !!config.repeat;
      const occurrences: Date[] = [config.at];

      if (config.repeat && !repeatsForever) {
        const untilDate = config.repeat.until ? new Date(`${config.repeat.until}T23:59:59`) : null;
        // Hard ceiling on occurrences to avoid OS notification limits.
        const MAX = 500;
        const targetCount = config.repeat.count && config.repeat.count > 0
          ? Math.min(config.repeat.count, MAX)
          : MAX;

        const stepFromUnit = (stepIndex: number): Date => {
          const next = new Date(repeatAnchorAt);
          const steps = repeatEvery * stepIndex;
          switch (config.repeat!.unit) {
            case "minute": next.setMinutes(next.getMinutes() + steps); break;
            case "hour": next.setHours(next.getHours() + steps); break;
            case "day": next.setDate(next.getDate() + steps); break;
            case "week": next.setDate(next.getDate() + steps * 7); break;
            case "month": {
              const anchorDay = repeatAnchorAt.getDate();
              const totalMonths = repeatAnchorAt.getFullYear() * 12 + repeatAnchorAt.getMonth() + steps;
              const targetYear = Math.floor(totalMonths / 12);
              const targetMonth = totalMonths - targetYear * 12;
              next.setDate(1);
              next.setFullYear(targetYear, targetMonth, 1);
              next.setDate(Math.min(anchorDay, new Date(targetYear, targetMonth + 1, 0).getDate()));
              break;
            }
            case "year": {
              const anchorDay = repeatAnchorAt.getDate();
              const anchorMonth = repeatAnchorAt.getMonth();
              const targetYear = repeatAnchorAt.getFullYear() + steps;
              next.setDate(1);
              next.setFullYear(targetYear, anchorMonth, 1);
              next.setDate(Math.min(anchorDay, new Date(targetYear, anchorMonth + 1, 0).getDate()));
              break;
            }
          }
          return next;
        };

        let occurrenceIndex = 0;
        while (occurrences.length < targetCount) {
          occurrenceIndex += 1;
          const currentAnchor = stepFromUnit(occurrenceIndex);
          if (untilDate && currentAnchor > untilDate) break;
          occurrences.push(new Date(currentAnchor.getTime() + repeatOffsetMs));
        }
      }

      if (config.taskId) await this.cancelTaskNotificationGroup(config.taskId, config.id);
      else await this.cancelNotification(config.id);
      const notifications = occurrences.filter((date) => date > new Date()).map((date, idx) => ({
        id: repeatsForever ? config.id : config.id + idx,
        title: config.title,
        body: config.body,
        largeBody: config.body,
        schedule: { 
          at: date, 
          allowWhileIdle: true,
          repeats: repeatsForever || undefined,
        },
        channelId,
        smallIcon: "ic_stat_icon_config_sample",
        iconColor: "#ff69b4",
        group: `task-${config.id}`,
        threadIdentifier: `task-${config.id}`,
        autoCancel: alertLevel !== "strong",
        ongoing: alertLevel === "strong",
        sound: soundFileFor(notificationSound),
        actionTypeId: alertLevel === "light" ? undefined : "dailynova_reminder_actions",
        extra: {
          taskId: config.taskId,
          taskGroupId: config.id,
          visibleId: config.id,
          route: config.route || "/tasks",
          alertLevel,
          notificationSound,
          customSoundUri: notificationSound.startsWith("custom:") ? soundFileFor(notificationSound) : undefined,
          snoozeMinutes: config.snoozeMinutes || 10,
          importance: alertLevel === "strong" ? 5 : alertLevel === "medium" ? 4 : 3,
          fullScreen: alertLevel === "strong",
          timeoutAfterMs: alertLevel === "light" ? 7000 : undefined,
          insistent: alertLevel === "strong",
          vibrationEnabled,
          repeatEveryMs,
          repeatUnit: config.repeat?.unit,
          repeatEvery,
          repeatAnchorAt: repeatAnchorAt.getTime(),
          repeatOffsetMs,
          repeatCountRemaining: config.repeat?.count || 0,
          repeatUntilAt: config.repeat?.until ? new Date(config.repeat.until + "T23:59:59").getTime() : 0,
          repeatIndex: idx,
        },
      }));

      await LocalNotifications.schedule({ notifications });
    } catch (err) {
      console.error("Failed to schedule task alarm:", err);
    }
  },

  /** Create alarm channels (call once on app startup). */
  async ensureAlarmsChannel() {
    if (!isNative) return;
    try {
      await LocalNotifications.registerActionTypes?.({
        types: [
          {
            id: "dailynova_reminder_actions",
            actions: [
              { id: "snooze", title: "Snooze" },
              { id: "complete", title: "Complete" },
            ],
          },
        ],
      });

      for (const sound of REMINDER_SOUNDS) {
        for (const vibrationEnabled of [true, false]) {
          await LocalNotifications.createChannel?.({
            id: channelForAlert("light", sound, vibrationEnabled),
            name: `Reminders Light (${sound})`,
            description: "Standard reminder notification.",
            importance: 3,
            visibility: 1,
            vibration: vibrationEnabled,
            lights: true,
            lightColor: "#ff69b4",
            sound: soundFileFor(sound),
          } as unknown as Parameters<typeof LocalNotifications.createChannel>[0]);

          await LocalNotifications.createChannel?.({
            id: channelForAlert("medium", sound, vibrationEnabled),
            name: `Reminders Medium (${sound})`,
            description: "Noticeable notification with reminder actions.",
            importance: 4,
            visibility: 1,
            vibration: vibrationEnabled,
            lights: true,
            lightColor: "#ff69b4",
            sound: soundFileFor(sound),
          } as unknown as Parameters<typeof LocalNotifications.removeDeliveredNotifications>[0]);

          await LocalNotifications.createChannel?.({
            id: channelForAlert("strong", sound, vibrationEnabled),
            name: `Reminders Strong (${sound})`,
            description: "Full-screen alarm notification.",
            importance: 5,
            visibility: 1,
            vibration: vibrationEnabled,
            lights: true,
            lightColor: "#ff69b4",
            sound: soundFileFor(sound),
          } as unknown as Parameters<typeof LocalNotifications.createChannel>[0]);
        }
      }
    } catch (err) {
      console.error("Failed to create alarm channels:", err);
    }
  },

  async cancelExactNotification(id: number) {
    if (!isNative) return;
    try {
      const [pending, delivered] = await Promise.all([
        LocalNotifications.getPending(),
        LocalNotifications.getDeliveredNotifications(),
      ]);
      const pendingIds = pending.notifications.filter((item) => item.id === id).map(({ id: notificationId }) => ({ id: notificationId }));
      const deliveredIds = delivered.notifications.filter((item) => item.id === id).map(({ id: notificationId }) => ({ id: notificationId }));
      if (pendingIds.length) await LocalNotifications.cancel({ notifications: pendingIds });
      if (deliveredIds.length) {
        await LocalNotifications.removeDeliveredNotifications?.({ notifications: deliveredIds } as unknown as Parameters<typeof LocalNotifications.removeDeliveredNotifications>[0]);
      }
    } catch (error) {
      console.error("Failed to cancel exact notification:", error);
    }
  },

  async cancelTaskNotificationGroup(taskId: string, groupId: number) {
    if (!isNative) return;
    try {
      const [pending, delivered] = await Promise.all([
        LocalNotifications.getPending(),
        LocalNotifications.getDeliveredNotifications(),
      ]);
      const belongsToGroup = (item: { id: number; extra?: unknown }) => {
        const extra = item.extra as Record<string, unknown> | undefined;
        return extra?.taskId === taskId && Number(extra?.taskGroupId) === groupId;
      };
      const pendingIds = pending.notifications.filter(belongsToGroup).map(({ id: notificationId }) => ({ id: notificationId }));
      const deliveredIds = delivered.notifications.filter(belongsToGroup).map(({ id: notificationId }) => ({ id: notificationId }));
      if (pendingIds.length) await LocalNotifications.cancel({ notifications: pendingIds });
      if (deliveredIds.length) {
        await LocalNotifications.removeDeliveredNotifications?.({ notifications: deliveredIds } as unknown as Parameters<typeof LocalNotifications.removeDeliveredNotifications>[0]);
      }
    } catch (error) {
      console.error("Failed to cancel task notification group:", error);
    }
  },

  async cancelTaskNotifications(taskId: string) {
    if (!isNative) return;
    try {
      const [pending, delivered] = await Promise.all([
        LocalNotifications.getPending(),
        LocalNotifications.getDeliveredNotifications(),
      ]);
      const belongsToTask = (item: { id: number; extra?: unknown }) => {
        const extra = item.extra as Record<string, unknown> | undefined;
        return extra?.taskId === taskId;
      };
      const pendingIds = pending.notifications.filter(belongsToTask).map(({ id: notificationId }) => ({ id: notificationId }));
      const deliveredIds = delivered.notifications.filter(belongsToTask).map(({ id: notificationId }) => ({ id: notificationId }));
      if (pendingIds.length) await LocalNotifications.cancel({ notifications: pendingIds });
      if (deliveredIds.length) {
        await LocalNotifications.removeDeliveredNotifications?.({ notifications: deliveredIds } as unknown as Parameters<typeof LocalNotifications.removeDeliveredNotifications>[0]);
      }
    } catch (error) {
      console.error("Failed to cancel task notifications:", error);
    }
  },

  async cancelNotification(id: number) {
    if (!isNative) return;
    try {
      const end = id + 500;
      const [pending, delivered] = await Promise.all([
        LocalNotifications.getPending(),
        LocalNotifications.getDeliveredNotifications(),
      ]);
      const inRange = (notification: { id: number }) => notification.id >= id && notification.id < end;
      const pendingIds = pending.notifications.filter(inRange).map(({ id: notificationId }) => ({ id: notificationId }));
      const deliveredIds = delivered.notifications.filter(inRange).map(({ id: notificationId }) => ({ id: notificationId }));
      if (pendingIds.length) await LocalNotifications.cancel({ notifications: pendingIds });
      if (deliveredIds.length) {
        await LocalNotifications.removeDeliveredNotifications?.({ notifications: deliveredIds } as unknown as Parameters<typeof LocalNotifications.removeDeliveredNotifications>[0]);
      }
    } catch (err) {
      console.error("Failed to cancel notification:", err);
    }
  },

  async clearVisibleNotification(id: number) {
    if (!isNative) return;
    try {
      await LocalNotifications.removeDeliveredNotifications?.({ notifications: [{ id }] } as unknown as Parameters<typeof LocalNotifications.removeDeliveredNotifications>[0]);
    } catch (error) {
      console.error("Failed to clear visible notification:", error);
    }
  },

  async cancelAll() {
    if (!isNative) return;
    try {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({ notifications: pending.notifications });
      }
    } catch (err) {
      console.error("Failed to cancel notifications:", err);
    }
  },

  async setupDiaryReminder() {
    if (!isNative) return;
    const granted = await this.requestPermission();
    if (!granted) return;
    await this.cancelExactNotification(1001);
    await this.cancelExactNotification(1011);
    const enabled = isReminderChannelEnabled("diary");
    if (!enabled) return;
    const hour = parseInt(localStorage.getItem("dailynova_diary_hour") || "21", 10);
    const minute = parseInt(localStorage.getItem("dailynova_diary_minute") || "0", 10);
    await this.scheduleDailyReminder({ id: 1001, title: "Diary reminder", body: "Time to write your diary entry.", hour, minute, route: "/diary" });
    const followHour = (hour + 2) % 24;
    await this.scheduleDailyReminder({ id: 1011, title: "Diary reminder", body: "Your diary is ready when you are.", hour: followHour, minute, route: "/diary" });
  },

  async setupJournalReminder() {
    if (!isNative) return;
    const granted = await this.requestPermission();
    if (!granted) return;
    await this.cancelExactNotification(1002);
    await this.cancelExactNotification(1012);
    const enabled = isReminderChannelEnabled("journal");
    if (!enabled) return;
    const hour = parseInt(localStorage.getItem("dailynova_journal_hour") || "21", 10);
    const minute = parseInt(localStorage.getItem("dailynova_journal_minute") || "0", 10);
    await this.scheduleDailyReminder({ id: 1002, title: "Journal reminder", body: "Time to write in your journal.", hour, minute, route: "/journal" });
    const followHour = (hour + 2) % 24;
    await this.scheduleDailyReminder({ id: 1012, title: "Journal reminder", body: "Your journal is ready when you are.", hour: followHour, minute, route: "/journal" });
  },

  async scheduleHabitReminder(habitId: string, habitName: string, hour: number, minute: number) {
    if (!isNative) return;
    const granted = await this.requestPermission();
    if (!granted) return;
    const idNum = Math.abs(hashCode(habitId)) % 50000;
    await this.cancelExactNotification(5000 + idNum);
    await this.cancelExactNotification(5500 + idNum);
    if (!isReminderChannelEnabled("habits")) return;
    await this.scheduleDailyReminder({ id: 5000 + idNum, title: `🌱 Habit: ${habitName}`, body: `Time to complete: ${habitName}`, hour, minute });
    const followHour = (hour + 3) % 24;
    await this.scheduleDailyReminder({ id: 5500 + idNum, title: `🌱 Habit Reminder: ${habitName}`, body: `Did you complete "${habitName}" today?`, hour: followHour, minute });
  },

  async cancelHabitReminder(habitId: string) {
    if (!isNative) return;
    const idNum = Math.abs(hashCode(habitId)) % 50000;
    await this.cancelExactNotification(5000 + idNum);
    await this.cancelExactNotification(5500 + idNum);
  },

  async cancelAllHabitReminders() {
    if (!isNative) return;
    for (const habit of storage.getHabits()) {
      await this.cancelHabitReminder(habit.id);
    }
  },

  /**
   * Android 13+ downgrades alarms to inexact (which fires reminders up to a
   * few minutes late) unless exact scheduling is allowed. Ask once.
   */
  async ensureExactAlarms() {
    if (!isNative) return;
    try {
      const exactAlarmNotifications = LocalNotifications as typeof LocalNotifications & {
        checkExactNotificationSetting?: () => Promise<{ exact_alarm?: string }>;
        changeExactNotificationSetting?: () => Promise<void>;
      };
      const check = await exactAlarmNotifications.checkExactNotificationSetting?.();
      if (check && check.exact_alarm !== "granted") {
        if (localStorage.getItem("dailynova_exact_alarm_asked") === "true") return;
        localStorage.setItem("dailynova_exact_alarm_asked", "true");
        await exactAlarmNotifications.changeExactNotificationSetting?.();
      }
    } catch (error) {
      console.error("Notification cleanup failed:", error);
    }
  },

  async setupDailyReminders() {
    if (!isNative) return;
    await this.ensureAlarmsChannel();
    await this.ensureExactAlarms();
    await this.setupDiaryReminder();
    await this.setupJournalReminder();
    const granted = await this.requestPermission();
    if (!granted) return;
    // Exact IDs only: a range cancel from 1003 would also delete the Diary (1011)
    // and Journal (1012) follow-ups scheduled just above.
    await this.cancelExactNotification(1003);
    await this.cancelExactNotification(1004);
    const hour = parseInt(localStorage.getItem("dailynova_notify_hour") || "20", 10);
    const minute = parseInt(localStorage.getItem("dailynova_notify_minute") || "0", 10);
    const habitsEnabled = isReminderChannelEnabled("habits");
    const tasksEnabled = isReminderChannelEnabled("tasks");
    if (habitsEnabled) {
      await this.scheduleDailyReminder({ id: 1003, title: "🎯 Track Your Habits", body: "Have you completed your habits today? Check them off!", ...addMinutes(hour, minute, 10) });
    }
    if (tasksEnabled) {
      await this.scheduleDailyReminder({ id: 1004, title: "✅ Pending Tasks", body: "You have tasks waiting. Stay productive!", ...addMinutes(hour, minute, 15) });
    }
  },
};

/** Adds minutes to a clock time, rolling over the hour and midnight. */
function addMinutes(hour: number, minute: number, extra: number) {
  const total = (hour * 60 + minute + extra) % 1440;
  return { hour: Math.floor(total / 60), minute: total % 60 };
}

function intervalMs(unit: "minute" | "hour" | "day" | "week" | "month" | "year", every: number): number {
  switch (unit) {
    case "minute": return every * 60 * 1000;
    case "hour": return every * 60 * 60 * 1000;
    case "day": return every * 24 * 60 * 60 * 1000;
    case "week": return every * 7 * 24 * 60 * 60 * 1000;
    case "month": return every * 30 * 24 * 60 * 60 * 1000;
    case "year": return every * 365 * 24 * 60 * 60 * 1000;
  }
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return hash;
}
