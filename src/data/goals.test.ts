import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  deleteGoal, deleteSaving, insertGoal, insertSaving, readGoals, updateGoal, updateSaving,
} from './goals.ts';
import { deleteEntry, insertEntry, readEntries, updateEntry } from './entries.ts';
import { migrate } from './database.ts';
import { open } from './test-database.ts';

const phone = { name: 'New phone', price: 1000000, planned: 50000, period: 'week' } as const;
const saving = { cents: 50000, date: '2026-12-22' };

test('reads goals in the order they were made, each with its own savings', () => {
  const { db } = open();
  const first = insertGoal(db, phone);
  const second = insertGoal(db, { ...phone, name: 'Emergency fund', period: 'month', due: '2027-04-30' });
  const a = insertSaving(db, second, saving);
  const b = insertSaving(db, first, { ...saving, cents: 100 });
  assert.deepEqual(readGoals(db), [
    { ...phone, id: first, due: null, savings: [{ id: b, cents: 100, date: '2026-12-22', entryId: null }] },
    { ...phone, id: second, name: 'Emergency fund', period: 'month', due: '2027-04-30', savings: [{ id: a, ...saving, entryId: null }] },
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
  updateGoal(db, { ...phone, id, due: '2027-04-30' });
  assert.equal(readGoals(db)[0].due, '2027-04-30');
  updateGoal(db, { ...phone, id });
  assert.equal(readGoals(db)[0].due, null);
});

test('changes and deletes only the chosen saving', () => {
  const { db } = open();
  const id = insertGoal(db, phone);
  const a = insertSaving(db, id, saving);
  const b = insertSaving(db, id, saving);
  updateSaving(db, { id: a, cents: 700, date: '2026-12-01' });
  assert.deepEqual(readGoals(db)[0].savings, [{ id: a, cents: 700, date: '2026-12-01', entryId: null }, { id: b, ...saving, entryId: null }]);
  deleteSaving(db, a);
  assert.deepEqual(readGoals(db)[0].savings, [{ id: b, ...saving, entryId: null }]);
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
  db.execSync("INSERT INTO entries (type, cents, label, date) VALUES ('expense', 100, 'Food', '2026-12-22')");
  migrate(db);
  insertGoal(db, phone);
  assert.equal(readEntries(db).length, 1);
  assert.equal(readGoals(db).length, 1);
});

function moved() {
  const { db } = open();
  const id = insertGoal(db, phone);
  insertSaving(db, id, saving);
  const amount = { cents: 700, date: '2026-12-02' };
  insertSaving(db, id, amount, insertEntry(db, { ...amount, type: 'savings', label: phone.name }));
  const [entry] = readEntries(db);
  const both = () => [readEntries(db).map((e) => [e.label, e.cents, e.date]), readGoals(db)[0]?.savings.map((s) => [s.cents, s.date])];
  return { db, id, entry, linked: readGoals(db)[0].savings[1], both };
}
const own = [50000, '2026-12-22']; // the goal's other saving never changes

test('money moved from Extra is in Wallet and in the goal, linked', () => {
  const { id, entry, linked, both } = moved();
  assert.deepEqual([entry.type, entry.goalId, linked.entryId], ['savings', id, entry.id]);
  assert.deepEqual(both(), [[['New phone', 700, '2026-12-02']], [own, [700, '2026-12-02']]]);
});

test('changing one side of moved money changes the other', () => {
  const { db, entry, linked, both } = moved();
  updateEntry(db, { ...entry, cents: 800, date: '2026-12-03' });
  assert.deepEqual(both()[1], [own, [800, '2026-12-03']]);
  updateSaving(db, { id: linked.id, cents: 900, date: '2026-12-04' });
  assert.deepEqual(both()[0], [['New phone', 900, '2026-12-04']]);
});

test('deleting one side of moved money deletes the other', () => {
  const a = moved();
  deleteEntry(a.db, a.entry.id);
  assert.deepEqual(a.both(), [[], [own]]);
  const b = moved();
  deleteSaving(b.db, b.linked.id);
  assert.deepEqual(b.both(), [[], [own]]);
});

test('a new goal name shows in Wallet, and the money stays there when the goal is deleted', () => {
  const { db, id, both } = moved();
  updateGoal(db, { ...phone, id, name: 'Laptop' });
  assert.deepEqual(both()[0], [['Laptop', 700, '2026-12-02']]);
  deleteGoal(db, id);
  const [entry] = readEntries(db);
  assert.deepEqual([entry.label, entry.goalId], ['Laptop', null]);
});

test('completed goals count toward five, edits still work, and deleting frees one slot', () => {
  const { db } = open();
  const id = insertGoal(db, { ...phone, icon: 'plane' });
  insertSaving(db, id, { ...saving, cents: phone.price });
  for (let i = 0; i < 4; i++) insertGoal(db, phone);
  assert.throws(() => insertGoal(db, phone), /Goal limit/);
  assert.equal(readGoals(db)[0].icon, 'plane');
  updateGoal(db, { ...phone, id, icon: 'car' });
  assert.equal(readGoals(db)[0].icon, 'car');
  deleteGoal(db, id);
  insertGoal(db, phone);
  assert.equal(readGoals(db).length, 5);
  assert.deepEqual(readEntries(db), []);
});
