import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { Alarm } from "@/src/store/AppContext";

// Set notification handler once when imported
if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensurePermissions(): Promise<boolean> {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "granted") return true;
      if (Notification.permission !== "denied") {
        const res = await Notification.requestPermission();
        return res === "granted";
      }
      return false;
    }
    return false;
  }
  const { status } = await Notifications.getPermissionsAsync();
  if (status === "granted") return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.status === "granted";
}

export async function scheduleAlarm(alarm: Alarm): Promise<string[]> {
  if (Platform.OS === "web") return [];
  await Notifications.cancelScheduledNotificationAsync(alarm.id).catch(() => {});
  if (!alarm.enabled) return [];
  const ids: string[] = [];
  const baseContent = {
    title: alarm.title || "Alarm",
    body: "Time's up!",
    sound: true as any,
  };
  try {
    if (alarm.repeat === "none") {
      // Schedule for the next occurrence
      const now = new Date();
      const next = new Date();
      next.setHours(alarm.hour, alarm.minute, 0, 0);
      if (next <= now) next.setDate(next.getDate() + 1);
      const id = await Notifications.scheduleNotificationAsync({
        content: baseContent,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: next } as any,
        identifier: alarm.id,
      });
      ids.push(id);
    } else if (alarm.repeat === "daily") {
      const id = await Notifications.scheduleNotificationAsync({
        content: baseContent,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: alarm.hour, minute: alarm.minute } as any,
        identifier: alarm.id,
      });
      ids.push(id);
    } else {
      const weekdays = alarm.repeat === "weekdays" ? [2, 3, 4, 5, 6] : [1, 7];
      for (const wd of weekdays) {
        const id = await Notifications.scheduleNotificationAsync({
          content: baseContent,
          trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: wd, hour: alarm.hour, minute: alarm.minute } as any,
          identifier: `${alarm.id}-${wd}`,
        });
        ids.push(id);
      }
    }
  } catch (e) {
    console.warn("scheduleAlarm error", e);
  }
  return ids;
}

export async function cancelAlarm(alarm: Alarm): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Notifications.cancelScheduledNotificationAsync(alarm.id).catch(() => {});
    for (const wd of [1, 2, 3, 4, 5, 6, 7]) {
      await Notifications.cancelScheduledNotificationAsync(`${alarm.id}-${wd}`).catch(() => {});
    }
  } catch (e) {
    console.warn("cancelAlarm error", e);
  }
}

export async function notifyNow(title: string, body: string): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body });
    }
    return;
  }
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true as any },
      trigger: null,
    });
  } catch (e) {
    console.warn("notifyNow error", e);
  }
}
