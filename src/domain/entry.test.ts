import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deleteNote, entriesByDay, entryLabel, typedLabel, type Entry } from './entry.ts';

const entry = (id: number, date: string, over: Partial<Entry> = {}): Entry => ({
  id, type: 'expense', cents: 50000, label: 'Food', date, ...over,
});

test('groups one type of one month by day, newest day and last added first', () => {
  const days = entriesByDay(
    [
      entry(1, '2026-12-04'),
      entry(2, '2026-12-22'),
      entry(3, '2026-12-04'),
      entry(4, '2026-11-30'),
      entry(5, '2026-12-22', { type: 'savings' }),
    ],
    'expense',
    '2026-12',
  );
  assert.deepEqual(days.map((day) => [day.date, day.entries.map((e) => e.id)]), [
    ['2026-12-22', [2]],
    ['2026-12-04', [3, 1]],
  ]);
});

test('names an entry without a label after its type', () => {
  assert.equal(entryLabel('expense', '  '), 'Expense');
  assert.equal(entryLabel('budget', ''), 'Monthly budget');
  assert.equal(entryLabel('expense', ' Food '), 'Food');
});

test('never keeps a label on savings', () => {
  assert.equal(entryLabel('savings', 'Food'), 'Savings');
});

test('gives back only a label the user typed', () => {
  assert.equal(typedLabel(entry(1, '2026-12-04')), 'Food');
  assert.equal(typedLabel(entry(1, '2026-12-04', { label: 'Expense' })), '');
});

test('names what will be deleted by its label, or else by amount and type', () => {
  assert.equal(deleteNote(entry(1, '2026-12-04')), '“Food” will be deleted. You can’t undo this.');
  assert.equal(
    deleteNote(entry(1, '2026-12-04', { type: 'savings', label: 'Savings' })),
    'This ₱500 saving will be deleted. You can’t undo this.',
  );
});
