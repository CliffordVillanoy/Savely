import { daysBetween } from './date.ts';
import type { Entry } from './entry.ts';

type Reminder = { reminder?: 'on' | 'off'; reminderHidden?: string; lastBackup?: string };

/** Whether Wallet asks for a backup: 30 days after the last one, or after the first entry. "×" hides it for 7 days. */
export function backupDue(
  { reminder, reminderHidden, lastBackup }: Reminder,
  entries: readonly Pick<Entry, 'date'>[],
  today: string,
): boolean {
  if (reminder === 'off' || !entries.length) return false;
  if (reminderHidden && daysBetween(reminderHidden, today) < 7) return false;
  const from = lastBackup ?? entries.reduce((first, { date }) => (date < first ? date : first), entries[0].date);
  return daysBetween(from, today) >= 30;
}
