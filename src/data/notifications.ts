import {
  addNotificationResponseReceivedListener,
  AndroidImportance,
  cancelAllScheduledNotificationsAsync,
  clearLastNotificationResponse,
  getLastNotificationResponse,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import type { BillReminder } from '../domain/bill-reminders';
import { outside } from './outside';

const CHANNEL = 'bills';

// Also shows a reminder while Savely itself is open.
setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export const mayNotify = async () => (await getPermissionsAsync()).granted;

/** Android asks the user, unless it has been refused for good. */
export async function askToNotify(): Promise<boolean> {
  await makeChannel(); // Android does not ask before there is one
  return (await outside(() => requestPermissionsAsync())).granted;
}

const makeChannel = () => setNotificationChannelAsync(CHANNEL, { name: 'Bill reminders', importance: AndroidImportance.DEFAULT });

let planning = Promise.resolve();

/** Puts these in place of all reminders that were planned before. One call waits for the other. */
export function planNotifications(reminders: readonly BillReminder[]): Promise<void> {
  const plan = async () => {
    await cancelAllScheduledNotificationsAsync();
    if (!reminders.length) return;
    await makeChannel();
    for (const { at, title, body } of reminders)
      await scheduleNotificationAsync({
        content: { title, body },
        trigger: { type: SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
      });
  };
  planning = planning.then(plan, plan);
  return planning;
}

/** Calls `onTap` when a reminder is tapped, also when that tap has started Savely. */
export function onNotificationTap(onTap: () => void): () => void {
  const tapped = () => {
    clearLastNotificationResponse();
    onTap();
  };
  if (getLastNotificationResponse()) tapped();
  const listener = addNotificationResponseReceivedListener(tapped);
  return () => listener.remove();
}
