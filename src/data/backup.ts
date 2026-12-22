import type { Data } from '../domain/backup.ts';
import type { Database } from './database.ts';
import { insertEntry } from './entries.ts';
import { insertGoal, insertSaving } from './goals.ts';

/** Puts `data` in place of all entries and goals. When that fails, the old data stays. */
export function replaceAll(db: Database, { entries, goals }: Data) {
  db.execSync('BEGIN');
  try {
    db.execSync('DELETE FROM entries; DELETE FROM goals;'); // goal savings go with their goal
    entries.forEach((entry) => insertEntry(db, entry));
    goals.forEach(({ savings, ...goal }) => {
      const id = insertGoal(db, goal);
      savings.forEach((saving) => insertSaving(db, id, saving));
    });
    db.execSync('COMMIT');
  } catch (error) {
    db.execSync('ROLLBACK');
    throw error;
  }
}
