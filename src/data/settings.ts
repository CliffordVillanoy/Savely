import type { Database } from './database.ts';

/** A setting is missing until it is first saved. */
export type Settings = {
  look?: 'light' | 'dark';
  /** Calendar date, "2026-12-22". */
  lastBackup?: string;
  /** Set once the welcome pages are done. */
  welcomed?: 'yes';
};

export const readSettings = (db: Database): Settings =>
  Object.fromEntries(
    db.getAllSync<{ name: string; value: string }>('SELECT name, value FROM settings').map((row) => [row.name, row.value]),
  );

export const saveSetting = <K extends keyof Settings>(db: Database, name: K, value: NonNullable<Settings[K]>) =>
  db.runSync('INSERT OR REPLACE INTO settings (name, value) VALUES (?, ?)', name, value);
