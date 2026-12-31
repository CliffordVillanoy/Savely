import type { Database } from './database.ts';

/** A setting is missing until it is first saved. Dates are calendar dates, "2026-12-22". */
export type Settings = {
  savingsBuffer?: string;
  payday?: string;
  dueAlerts?: string;
  duesEnabled?: 'on' | 'off';
  look?: 'light' | 'dark';
  lastBackup?: string;
  /** Set once the welcome pages are done. */
  welcomed?: 'yes';
  /** The monthly backup card on Wallet. On until it is turned off. */
  reminder?: 'on' | 'off';
  /** The day the user closed that card. */
  reminderHidden?: string;
  /** How Savely opens. The PIN itself is not here, see pin.ts. */
  lock?: 'finger' | 'pin' | 'off';
  /** Whether amounts show as dots. Kept, because the widgets and the reminders follow it. */
  hidden?: 'yes' | 'no';
  /** Off until it is turned on. */
  billReminders?: 'on' | 'off';
  /** How many days before a bill is due. */
  daysBefore?: '0' | '1' | '3';
};

export const readSettings = (db: Database): Settings =>
  Object.fromEntries(
    db.getAllSync<{ name: string; value: string }>('SELECT name, value FROM settings').map((row) => [row.name, row.value]),
  );

export const saveSetting = <K extends keyof Settings>(db: Database, name: K, value: NonNullable<Settings[K]>) =>
  db.runSync('INSERT OR REPLACE INTO settings (name, value) VALUES (?, ?)', name, value);
