import { billDate, dayOfBill, monthsToFill, type Bill, type NewBill } from '../domain/bill.ts';
import { addMonths, LAST_MONTH, monthOf } from '../domain/date.ts';
import { duesIn } from '../domain/dues.ts';
import { readPlans, storePlan } from './dues.ts';
import type { Entry, NewEntry } from '../domain/entry.ts';
import { together, type Database } from './database.ts';
import { deleteEntry, insertEntry, updateEntry } from './entries.ts';

export const readBills = (db: Database) => db.getAllSync<Bill>('SELECT id, icon, label, cents, day, filled FROM bills ORDER BY id');

export const insertBill = (db: Database, { label, cents, day, filled, icon = null }: NewBill) =>
  db.runSync('INSERT INTO bills (label, cents, day, filled, icon) VALUES (?, ?, ?, ?, ?)', label, cents, day, filled, icon)
    .lastInsertRowId;

const stopBill = (db: Database, id: number) => db.runSync('DELETE FROM bills WHERE id = ?', id);

// Keep posted entries intact. Replace each auto-post rule with unpaid Dues
// starting at its next unfilled month, including when restoring an old backup.
export function scheduleLegacyBills(db:Database) {
  if (!readBills(db).length) return;
  together(db,() => {
    const plans = readPlans(db);
    for (const bill of readBills(db)) {
      if (bill.filled === LAST_MONTH) continue;
      const month = addMonths(bill.filled,1);
      const first = billDate(month,bill.day);
      const match = plans.some(p => !p.standalone && p.cents === bill.cents &&
        p.name.trim().toLowerCase() === bill.label.trim().toLowerCase() && duesIn([p],month)[0]?.date === first);
      if (!match) storePlan(db,{id:0,kind:'Bill',name:bill.label,cents:bill.cents,first,
        preferredDay:bill.day,count:0,paid:{},legacyReminder:true});
      stopBill(db,bill.id);
    }
  });
}

/** Adds each bill to every month it missed, up to `now`. A month is never filled twice, also not after a delete. */
export const fillBills = (db: Database, now: string) => together(db, () => fill(db, now));

function fill(db: Database, now: string) {
  for (const { id, label, cents, day, filled, icon } of readBills(db)) {
    const months = monthsToFill(filled, now);
    if (!months.length) continue;
    months.forEach((month) => insertEntry(db, { type: 'expense', icon, cents, label, date: billDate(month, day) }, id));
    db.runSync('UPDATE bills SET filled = ? WHERE id = ?', months.at(-1)!, id);
  }
}

export type SaveEntry = {
  /** The entry before the change. Without it, `entry` is new. */
  was?: Entry;
  /** Comes back every month. */
  monthly?: boolean;
  /** Also changes the bill, and its entries after this one. */
  later?: boolean;
};

export function saveEntry(db: Database, entry: NewEntry, { was, monthly, later }: SaveEntry, now: string) {
  return together(db, () => {
    if (was) updateEntry(db, { ...entry, id: was.id });
    const id = was?.id ?? insertEntry(db, entry);
    const { cents, label, date, icon = null } = entry;
    const day = dayOfBill(date, was);
    if (was?.billId && !monthly) stopBill(db, was.billId);
    else if (was?.billId && later) {
      db.runSync('UPDATE bills SET label = ?, cents = ?, day = ?, icon = ? WHERE id = ?', label, cents, day, icon, was.billId);
      entriesAfter(db, was).forEach((next) =>
        updateEntry(db, { ...next, icon, cents, label, date: billDate(monthOf(next.date), day) }),
      );
    } else if (!was?.billId && monthly) {
      const billId = insertBill(db, { icon, label, cents, day, filled: monthOf(date) });
      db.runSync('UPDATE entries SET bill_id = ? WHERE id = ?', billId, id);
      fill(db, now);
    }
    return id;
  });
}

/** Deletes this entry and the later ones of its bill. The earlier ones stay. */
export function deleteAndStop(db: Database, entry: Entry) {
  together(db, () => {
    [entry, ...entriesAfter(db, entry)].forEach(({ id }) => deleteEntry(db, id));
    stopBill(db, entry.billId!);
  });
}

const entriesAfter = (db: Database, { id, billId, date }: Entry) =>
  db
    .getAllSync<NewEntry & { id: number; billId: number | null }>(
      'SELECT id, type, cents, label, date, bill_id AS billId FROM entries ORDER BY id',
    )
    .filter((entry) => entry.billId === billId && entry.date > date && entry.id !== id);
