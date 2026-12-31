import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { deleteEntry, insertEntry, readEntries, updateEntry } from './entries.ts';
import { open } from './test-database.ts';

const alone = { icon: null, billId: null, billDay: null, goalId: null };
const food = { type: 'expense', cents: 9950, label: 'Food', date: '2026-12-22' } as const;

test('reads entries back in the order they were added', () => {
  const { db } = open();
  const first = insertEntry(db, food);
  const second = insertEntry(db, { ...food, type: 'budget', label: "Mom's gift", date: '2026-01-01' });
  assert.deepEqual(readEntries(db), [
    { ...food, ...alone, id: first },
    { ...food, type: 'budget', label: "Mom's gift", date: '2026-01-01', ...alone, id: second },
  ]);
  assert.ok(second > first);
});

test('changes only the edited entry', () => {
  const { db } = open();
  const first = insertEntry(db, food);
  const second = insertEntry(db, food);
  updateEntry(db, { ...food, id: first, cents: 100, label: 'Rice', date: '2026-11-30' });
  assert.deepEqual(readEntries(db), [
    { ...food, ...alone, id: first, cents: 100, label: 'Rice', date: '2026-11-30' },
    { ...food, ...alone, id: second },
  ]);
});

test('deletes only the chosen entry', () => {
  const { db } = open();
  const first = insertEntry(db, food);
  const second = insertEntry(db, food);
  deleteEntry(db, first);
  assert.deepEqual(readEntries(db).map((entry) => entry.id), [second]);
});

test('refuses an amount that is not whole centavos above zero', () => {
  const { db } = open();
  assert.throws(() => insertEntry(db, { ...food, cents: 0 }));
  assert.throws(() => insertEntry(db, { ...food, cents: 1.5 }));
});

test('keeps entries after the app is closed and opened again', () => {
  const folder = mkdtempSync(join(tmpdir(), 'savely-'));
  const file = join(folder, 'savely.db');
  try {
    const before = open(file);
    insertEntry(before.db, food);
    before.close();
    const after = open(file);
    assert.equal(readEntries(after.db)[0].label, 'Food');
    after.close();
  } finally {
    rmSync(folder, { recursive: true });
  }
});
