import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packBackup, readBackup } from '../domain/backup.ts';
import { replaceAll } from './backup.ts';
import { readBills, saveEntry } from './bills.ts';
import { migrate } from './database.ts';
import { insertEntries, insertEntry, readEntries } from './entries.ts';
import { compareMonths } from '../domain/overview.ts';
import { insertGoal, insertSaving, readGoals } from './goals.ts';
import { readSettings, saveSetting } from './settings.ts';
import { open } from './test-database.ts';

const food = { type: 'expense', cents: 9950, label: 'Food', date: '2026-12-22' } as const;
const phone = { name: 'New phone', price: 1000000, planned: 50000, period: 'week' } as const;

test('restoring and importing earlier records changes comparison eligibility by calendar date', () => {
  const { db } = open();
  const backup = packBackup({ entries: [{ ...food, id: 1 }], bills: [], goals: [] }, '2026-12-22');
  replaceAll(db, readBackup(backup)!);
  const compare = () => compareMonths(readEntries(db), '2026-12', '2026-12-22');
  assert.equal(compare(), null);
  insertEntries(db, [{ ...food, date: '2026-10-12' }]);
  assert.equal(compare(), null);
  insertEntries(db, [{ ...food, date: '2026-11-12' }]);
  assert.equal(compare()?.was, food.cents);
  const restored = packBackup({ entries: readEntries(db), bills: [], goals: [] }, '2026-12-22');
  replaceAll(db, readBackup(restored)!);
  assert.equal(compare()?.now, food.cents);
  assert.equal(compareMonths(readEntries(db), '2026-10', '2026-12-22'), null);
});

function filled() {
  const { db } = open();
  insertEntry(db, food);
  insertSaving(db, insertGoal(db, phone), { cents: 100, date: '2026-12-01' });
  saveSetting(db, 'look', 'dark');
  return db;
}

test('replaces all entries and goals and keeps the settings', () => {
  const db = filled();
  replaceAll(db, {
    bills: [],
    entries: [{ ...food, label: 'B' }, { ...food, label: 'A' }],
    goals: [
      { ...phone, name: 'Laptop', savings: [] },
      { ...phone, name: 'Trip', savings: [{ cents: 700, date: '2026-12-02' }, { cents: 300, date: '2026-12-01' }] },
    ],
  });
  assert.deepEqual(readEntries(db).map(({ label }) => label), ['B', 'A']);
  assert.deepEqual(
    readGoals(db).map(({ name, savings }) => [name, savings.map(({ cents }) => cents)]),
    [['Laptop', []], ['Trip', [700, 300]]],
  );
  assert.equal(readSettings(db).look, 'dark');
});

test('deletes everything when there is nothing to put back', () => {
  const db = filled();
  replaceAll(db, { bills: [], entries: [], goals: [] });
  assert.deepEqual([readEntries(db), readGoals(db)], [[], []]);
  assert.equal(db.getAllSync('SELECT id FROM goal_savings').length, 0);
});

test('keeps the old data when the new data cannot be stored', () => {
  const db = filled();
  const before = [readEntries(db), readGoals(db)];
  assert.throws(() => replaceAll(db, { bills: [], entries: [food, { ...food, cents: 0 }], goals: [] }));
  assert.deepEqual([readEntries(db), readGoals(db)], before);
  insertEntry(db, food); // and the phone can still save
  assert.equal(readEntries(db).length, 2);
});

test('settings start empty, and the newest value counts', () => {
  const { db } = open();
  assert.deepEqual(readSettings(db), {});
  saveSetting(db, 'look', 'dark');
  saveSetting(db, 'look', 'light');
  saveSetting(db, 'lastBackup', '2026-12-22');
  assert.deepEqual(readSettings(db), { look: 'light', lastBackup: '2026-12-22' });
});

test('adds settings to a phone that already has data, and keeps it', () => {
  const { db } = open(':memory:', 2);
  db.execSync("INSERT INTO entries (type, cents, label, date) VALUES ('expense', 100, 'Food', '2026-12-22')");
  migrate(db);
  saveSetting(db, 'look', 'dark');
  assert.equal(readEntries(db).length, 1);
});

test('a new phone sees the welcome pages, and deleting all data does not bring them back', () => {
  const { db } = open();
  assert.equal(readSettings(db).welcomed, undefined);
  saveSetting(db, 'welcomed', 'yes');
  replaceAll(db, { bills: [], entries: [], goals: [] });
  assert.equal(readSettings(db).welcomed, 'yes');
});

test('a backup brings bills and moved money back with their links', () => {
  const from = open().db;
  const phoneId = insertGoal(from, phone);
  saveEntry(from, { ...food, date: '2026-11-30' }, { monthly: true }, '2026-12');
  const amount = { cents: 700, date: '2026-12-02' };
  insertSaving(from, phoneId, amount, insertEntry(from, { ...amount, type: 'savings', label: phone.name }));
  const text = packBackup({ bills: readBills(from), entries: readEntries(from), goals: readGoals(from) }, '2026-12-22');

  const db = filled(); // other ids than in the file
  replaceAll(db, readBackup(text)!);
  const [bill] = readBills(db);
  const [november, december, moved] = readEntries(db);
  assert.deepEqual([bill.day, bill.filled, november.billId, december.billId], [30, '2026-12', bill.id, bill.id]);
  const [goal] = readGoals(db);
  assert.equal(moved.goalId, goal.id);
  assert.equal(goal.savings[0].entryId, moved.id);
  assert.equal(readEntries(db).length, 3);
});

test('icons survive a recurring edit, an exception, and backup restore', () => {
  const db = open().db;
  saveEntry(db, { ...food, icon: 'Food', date: '2026-10-01' }, { monthly: true }, '2026-12');
  const [oct, nov] = readEntries(db);
  saveEntry(db, { ...oct, icon: 'Bills' }, { was: oct, monthly: true, later: true }, '2026-12');
  saveEntry(db, { ...nov, icon: null }, { was: nov, monthly: true }, '2026-12');
  const text = packBackup({ bills: readBills(db), entries: readEntries(db), goals: [] }, '2026-12-22');
  assert.equal(readBackup(text.replace('Bills', 'Invalid')), null);
  replaceAll(db, readBackup(text)!);
  assert.deepEqual(readEntries(db).map((e) => e.icon), ['Bills', null, 'Bills']);
  assert.equal(readBills(db)[0].icon, 'Bills');
});

test('opens the last Wallet database and version 3 backup without inventing icons', () => {
  const db = open(':memory:', 5).db;
  db.execSync("INSERT INTO entries (type, cents, label, date) VALUES ('expense', 100, 'Food', '2026-12-22')");
  migrate(db);
  assert.equal(readEntries(db)[0].icon, null);
  const legacy = { app: 'savely', version: 3, date: food.date, entries: [food], bills: [], goals: [] };
  replaceAll(db, readBackup(JSON.stringify(legacy))!);
  assert.equal(readEntries(db)[0].icon, null);
});
