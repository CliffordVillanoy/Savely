import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  deleteGoal, deleteSaving, insertGoal, insertSaving, readGoals, updateGoal, updateSaving,
} from './goals.ts';
import { insertEntry, readEntries } from './entries.ts';
import { migrate } from './database.ts';
import { open } from './test-database.ts';

const phone = { name: 'New phone', price: 1000000, planned: 50000, period: 'week' } as const;
const saving = { cents: 50000, date: '2026-12-22' };

test('reads goals in the order they were made, each with its own savings', () => {
  const { db } = open();
  const first = insertGoal(db, phone);
  const second = insertGoal(db, { ...phone, name: 'Emergency fund', period: 'month' });
  const a = insertSaving(db, second, saving);
  const b = insertSaving(db, first, { ...saving, cents: 100 });
  assert.deepEqual(readGoals(db), [
    { ...phone, id: first, savings: [{ id: b, cents: 100, date: '2026-12-22' }] },
    { ...phone, id: second, name: 'Emergency fund', period: 'month', savings: [{ id: a, ...saving }] },
  ]);
});

test('changes a goal and keeps its savings', () => {
  const { db } = open();
  const id = insertGoal(db, phone);
  insertSaving(db, id, saving);
  updateGoal(db, { ...phone, id, name: 'Laptop', price: 2000000 });
  const [goal] = readGoals(db);
  assert.equal(goal.name, 'Laptop');
  assert.equal(goal.price, 2000000);
  assert.equal(goal.savings.length, 1);
});

test('changes and deletes only the chosen saving', () => {
  const { db } = open();
  const id = insertGoal(db, phone);
  const a = insertSaving(db, id, saving);
  const b = insertSaving(db, id, saving);
  updateSaving(db, { id: a, cents: 700, date: '2026-12-01' });
  assert.deepEqual(readGoals(db)[0].savings, [{ id: a, cents: 700, date: '2026-12-01' }, { id: b, ...saving }]);
  deleteSaving(db, a);
  assert.deepEqual(readGoals(db)[0].savings, [{ id: b, ...saving }]);
});

test('deletes a goal with its savings and nothing else', () => {
  const { db } = open();
  const first = insertGoal(db, phone);
  const second = insertGoal(db, phone);
  insertSaving(db, first, saving);
  insertSaving(db, second, saving);
  deleteGoal(db, first);
  assert.deepEqual(readGoals(db).map((goal) => goal.id), [second]);
  assert.equal(readGoals(db)[0].savings.length, 1);
  assert.equal(db.getAllSync('SELECT id FROM goal_savings').length, 1);
});

test('refuses a saving for a goal that does not exist', () => {
  assert.throws(() => insertSaving(open().db, 99, saving));
});

test('adds goals to a phone that already has entries, and keeps them', () => {
  const { db } = open(':memory:', 1);
  insertEntry(db, { type: 'expense', cents: 100, label: 'Food', date: '2026-12-22' });
  migrate(db);
  insertGoal(db, phone);
  assert.equal(readEntries(db).length, 1);
  assert.equal(readGoals(db).length, 1);
});
