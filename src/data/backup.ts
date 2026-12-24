import type { Data } from '../domain/backup.ts';
import { insertBill } from './bills.ts';
import { together, type Database } from './database.ts';
import { insertEntry } from './entries.ts';
import { insertGoal, insertSaving } from './goals.ts';

/** Puts `data` in place of all bills, entries and goals. When that fails, the old data stays. */
export const replaceAll = (db: Database, { bills, entries, goals }: Data) =>
  together(db, () => {
    db.execSync('DELETE FROM goals; DELETE FROM entries; DELETE FROM bills;'); // goal savings go with their goal
    const billIds = bills.map((bill) => insertBill(db, bill));
    const entryIds = entries.map((entry) => insertEntry(db, entry, entry.bill === undefined ? null : billIds[entry.bill]));
    goals.forEach(({ savings, ...goal }) => {
      const id = insertGoal(db, goal);
      savings.forEach((saving) =>
        insertSaving(db, id, saving, saving.entry === undefined ? null : entryIds[saving.entry]),
      );
    });
  });
