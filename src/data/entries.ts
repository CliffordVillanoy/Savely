import type { Entry, NewEntry } from '../domain/entry.ts';
import { together, type Database } from './database.ts';

export const readEntries = (db: Database) =>
  db.getAllSync<Entry>(
    `SELECT entries.id, entries.icon, type, entries.cents, entries.label, entries.date, bill_id AS billId, day AS billDay, goal_id AS goalId
     FROM entries LEFT JOIN bills ON bills.id = bill_id LEFT JOIN goal_savings ON entry_id = entries.id
     ORDER BY entries.id`,
  );

export const insertEntry = (db: Database, { type, cents, label, date, icon = null }: NewEntry, billId: number | null = null) =>
  db.runSync(
    'INSERT INTO entries (type, cents, label, date, icon, bill_id) VALUES (?, ?, ?, ?, ?, ?)',
    type, cents, label, date, icon, billId,
  ).lastInsertRowId;

/** Money that was moved to a goal changes there too. */
export function updateEntry(db: Database, { id, type, cents, label, date, icon = null }: NewEntry & { id: number }) {
  if (db.getAllSync<{id:number}>('SELECT DISTINCT entry_id AS id FROM allocations').some(row => row.id === id)) {
    throw new Error('Edit this payment with its allocations');
  }
  db.runSync('UPDATE entries SET type = ?, cents = ?, label = ?, date = ?, icon = ? WHERE id = ?', type, cents, label, date, icon, id);
  db.runSync('UPDATE goal_savings SET cents = ?, date = ? WHERE entry_id = ?', cents, date, id);
}

/** Money that was moved to a goal leaves it. */
export const deleteEntry = (db: Database, id: number) => db.runSync('DELETE FROM entries WHERE id = ?', id);

/** All of them or none. */
export const insertEntries = (db: Database, entries: readonly NewEntry[]) =>
  together(db, () => entries.forEach((entry) => insertEntry(db, entry)));
