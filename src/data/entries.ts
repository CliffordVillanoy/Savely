import type { Entry, NewEntry } from '../domain/entry.ts';
import type { Database } from './database.ts';

export const readEntries = (db: Database) =>
  db.getAllSync<Entry>('SELECT id, type, cents, label, date FROM entries ORDER BY id');

export const insertEntry = (db: Database, { type, cents, label, date }: NewEntry) =>
  db.runSync('INSERT INTO entries (type, cents, label, date) VALUES (?, ?, ?, ?)', type, cents, label, date)
    .lastInsertRowId;

export const updateEntry = (db: Database, { id, type, cents, label, date }: Entry) =>
  db.runSync('UPDATE entries SET type = ?, cents = ?, label = ?, date = ? WHERE id = ?', type, cents, label, date, id);

export const deleteEntry = (db: Database, id: number) => db.runSync('DELETE FROM entries WHERE id = ?', id);
