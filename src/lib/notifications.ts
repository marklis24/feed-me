import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { planReminders } from './reminders';
import type { Settings, Task } from './types';

// Reminders are local alarms on the device: no push server. The web build has none.
export const remindersSupported = Platform.OS !== 'web';

let configured = false;
async function configure() {
  if (configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('deadlines', {
      name: 'תזכורות הגשה',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

export async function ensurePermission(): Promise<boolean> {
  if (!remindersSupported) return false;
  await configure();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Replaces every scheduled reminder with the ones these tasks need now. */
export async function rescheduleReminders(tasks: Task[], settings: Settings): Promise<void> {
  if (!remindersSupported) return;
  await configure();
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!settings.remindersEnabled) return;
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  for (const r of planReminders(tasks, settings, Date.now())) {
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body, data: { taskKey: r.taskKey } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(r.at), channelId: 'deadlines' },
    });
  }
}
