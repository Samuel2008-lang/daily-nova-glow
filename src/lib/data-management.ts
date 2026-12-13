export interface ClearDailyNovaDataResult {
  removedLocalStorageKeys: number;
  removedSessionStorageKeys: number;
  deletedDatabases: string[];
  failures: string[];
}

const QUOTE_KEYS = new Set([
  "daily-quotes-all",
  "daily-quotes-date",
  "daily-quote-index",
  "daily-quotes-fetched-date",
  "daily-quotes-seen",
  "daily-quotes-cleanup-date",
]);

export const isDailyNovaStorageKey = (key: string) =>
  key.startsWith("dailynova_") || key === "dn_widget_reminders" || QUOTE_KEYS.has(key);

const deleteDatabase = (name: string): Promise<void> =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      resolve();
      return;
    }
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error || new Error("IndexedDB deletion failed"));
    request.onblocked = () => reject(new Error("Database is still in use by another open app tab"));
  });

/**
 * Removes only storage owned by Daily Nova. Exported files outside the app
 * are not touched. Each cleanup step is isolated so partial failures are
 * reported rather than mistaken for a complete deletion.
 */
export async function clearAllDailyNovaData(): Promise<ClearDailyNovaDataResult> {
  const result: ClearDailyNovaDataResult = {
    removedLocalStorageKeys: 0,
    removedSessionStorageKeys: 0,
    deletedDatabases: [],
    failures: [],
  };

  try {
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
      .filter((key): key is string => !!key && isDailyNovaStorageKey(key));
    for (const key of keys) {
      try {
        localStorage.removeItem(key);
        result.removedLocalStorageKeys += 1;
      } catch {
        result.failures.push(`localStorage: ${key}`);
      }
    }
  } catch {
    result.failures.push("localStorage could not be inspected");
  }

  try {
    const keys = Array.from({ length: sessionStorage.length }, (_, index) => sessionStorage.key(index))
      .filter((key): key is string => !!key && key.startsWith("dailynova_"));
    for (const key of keys) {
      try {
        sessionStorage.removeItem(key);
        result.removedSessionStorageKeys += 1;
      } catch {
        result.failures.push(`sessionStorage: ${key}`);
      }
    }
  } catch {
    result.failures.push("sessionStorage could not be inspected");
  }

  for (const name of ["dailynova_reminder_images", "dailynova_speech"]) {
    try {
      await deleteDatabase(name);
      result.deletedDatabases.push(name);
    } catch {
      result.failures.push(`IndexedDB: ${name}`);
    }
  }

  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      const { Preferences } = await import("@capacitor/preferences");
      try {
        await Preferences.remove({ key: "dn_widget_reminders" });
      } catch {
        result.failures.push("Native widget snapshot");
      }

      const { LocalNotifications } = await import("@capacitor/local-notifications");
      try {
        const pending = await LocalNotifications.getPending();
        if (pending.notifications.length) {
          await LocalNotifications.cancel({ notifications: pending.notifications });
        }
      } catch {
        result.failures.push("Pending Daily Nova notifications");
      }
      try {
        const delivered = await LocalNotifications.getDeliveredNotifications();
        if (delivered.notifications.length) {
          await LocalNotifications.removeDeliveredNotifications({ notifications: delivered.notifications });
        }
      } catch {
        result.failures.push("Delivered Daily Nova notifications");
      }
    }
  } catch {
    result.failures.push("Native app data cleanup");
  }

  return result;
}
