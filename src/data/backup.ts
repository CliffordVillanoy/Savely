import { readPlans, storePlan } from './dues.ts';
import type { Data } from '../domain/backup.ts';
import { insertBill } from './bills.ts';
import { together, type Database } from './database.ts';
import { insertEntry } from './entries.ts';
import { insertGoal, insertSaving } from './goals.ts';

/** Puts `data` in place of all bills, entries and goals. When that fails, the old data stays. */
export const replaceAll = (db: Database, { bills, entries, goals, plans }: Data) =>
  together(db, () => {
    // Older backups have no schedules. Retain their local paid dates as history.
    if (!plans) for (const plan of readPlans(db)) {
      if (plan.standalone) db.runSync('DELETE FROM dues WHERE id = ?', plan.id);
      else storePlan(db, { ...plan, links: undefined });
    }
    db.execSync('DELETE FROM allocations; DELETE FROM payments;');
    if (plans) db.execSync('DELETE FROM dues;');
    db.execSync('DELETE FROM goals; DELETE FROM entries; DELETE FROM bills;'); // goal savings go with their goal
    const billIds = bills.map((bill) => insertBill(db, bill));
    const entryIds = entries.map((entry) => insertEntry(db, entry, entry.bill === undefined ? null : billIds[entry.bill]));
    plans?.forEach(plan => {
      const id = storePlan(db, { ...plan, id: 0 });
      for (const part of plan.parts ?? []) {
        db.runSync('INSERT INTO allocations(plan_id,month,entry_id,cents,origin) VALUES(?,?,?,?,?)',
          id,part.month,entryIds[part.entryId],part.cents,part.origin);
      }
      for (const [month, link] of Object.entries(plan.links ?? {})) {
        db.runSync('INSERT INTO payments (plan_id, month, entry_id, origin) VALUES (?, ?, ?, ?)',
          id, month, entryIds[link.entryId], link.origin);
      }
    });
    goals.forEach(({ savings, ...goal }) => {
      const id = insertGoal(db, goal);
      savings.forEach((saving) =>
        insertSaving(db, id, saving, saving.entry === undefined ? null : entryIds[saving.entry]),
      );
    });
  });
