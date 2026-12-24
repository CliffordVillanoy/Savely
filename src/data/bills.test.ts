import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deleteAndStop, fillBills, readBills, saveEntry } from './bills.ts';
import { migrate } from './database.ts';
import { deleteEntry, insertEntry, readEntries } from './entries.ts';
import { insertGoal, insertSaving, readGoals } from './goals.ts';
import { open } from './test-database.ts';

const rent = { type: 'expense', cents: 500000, label: 'Rent', date: '2026-10-31' } as const;

function billed(now = '2026-12') {
  const { db } = open();
  saveEntry(db, rent, { monthly: true }, now);
  const rows = () => readEntries(db).map(({ date, cents, label, billId }) => [date, cents, label, !!billId]);
  return { db, rows };
}

test('a bill fills every missed month, and the last day of a short one', () => {
  const { db, rows } = billed('2027-02');
  assert.deepEqual(rows().map(([date]) => date), ['2026-10-31', '2026-11-30', '2026-12-31', '2027-01-31', '2027-02-28']);
  fillBills(db, '2027-02');
  assert.equal(rows().length, 5); // no month twice
  fillBills(db, '2027-03');
  assert.equal(rows().at(-1)![0], '2027-03-31'); // the bill kept its own day
});

test('a bill in a coming month waits for the month after it', () => {
  const { db, rows } = billed('2026-09');
  assert.equal(rows().length, 1);
  fillBills(db, '2026-10');
  assert.equal(rows().length, 1);
  fillBills(db, '2026-11');
  assert.equal(rows().length, 2);
});

test('a deleted month does not come back', () => {
  const { db, rows } = billed();
  deleteEntry(db, readEntries(db)[2].id);
  fillBills(db, '2026-12');
  assert.equal(rows().length, 2);
  fillBills(db, '2027-01');
  assert.equal(rows().length, 3);
});

test('changes one month, and leaves the bill alone', () => {
  const { db, rows } = billed();
  const was = readEntries(db)[1];
  saveEntry(db, { ...was, cents: 1 }, { was, monthly: true }, '2026-12');
  assert.deepEqual(rows().map(([, cents]) => cents), [500000, 1, 500000]);
  assert.deepEqual([readBills(db)[0].cents, readBills(db)[0].day], [500000, 31]);
});

test('changes one month and later, and the bill', () => {
  const { db, rows } = billed();
  const was = readEntries(db)[1];
  saveEntry(db, { ...was, cents: 7, label: 'House' }, { was, monthly: true, later: true }, '2026-12');
  assert.deepEqual(rows(), [
    ['2026-10-31', 500000, 'Rent', true],
    ['2026-11-30', 7, 'House', true],
    ['2026-12-31', 7, 'House', true], // the date did not change, so day 31 stays
  ]);
  const now = readEntries(db)[1];
  saveEntry(db, { ...now, date: '2026-11-05' }, { was: now, monthly: true, later: true }, '2026-12');
  assert.deepEqual(rows().map(([date]) => date), ['2026-10-31', '2026-11-05', '2026-12-05']);
  assert.equal(readBills(db)[0].day, 5);
});

test('turning "every month" off keeps the entries without their mark', () => {
  const { db, rows } = billed();
  const was = readEntries(db)[2];
  saveEntry(db, was, { was, monthly: false }, '2026-12');
  assert.deepEqual(rows().map((row) => row[3]), [false, false, false]);
  fillBills(db, '2027-05');
  assert.equal(rows().length, 3);
});

test('an expense that is already there becomes a bill from its month on', () => {
  const { db } = open();
  insertEntry(db, rent);
  const [was] = readEntries(db);
  saveEntry(db, was, { was, monthly: true }, '2026-12');
  assert.deepEqual(readEntries(db).map(({ date }) => date), ['2026-10-31', '2026-11-30', '2026-12-31']);
});

test('deleting and stopping a bill keeps the earlier months', () => {
  const { db, rows } = billed();
  deleteAndStop(db, readEntries(db)[1]);
  assert.deepEqual(rows(), [['2026-10-31', 500000, 'Rent', false]]);
  assert.deepEqual(readBills(db), []);
});

test('stores nothing of a change that fails halfway', () => {
  const { db, rows } = billed();
  const was = readEntries(db)[0];
  assert.throws(() => saveEntry(db, { ...was, cents: 0 }, { was, monthly: true, later: true }, '2026-12'));
  assert.deepEqual(rows().map(([, cents]) => cents), [500000, 500000, 500000]);
});

test('updates a phone with version 0.1, and keeps its data', () => {
  const { db } = open(':memory:', 3);
  db.execSync(`INSERT INTO entries (type, cents, label, date) VALUES ('expense', 100, 'Food', '2026-12-22');
    INSERT INTO goals (name, price, planned, period) VALUES ('Trip', 5, 1, 'week');
    INSERT INTO goal_savings (goal_id, cents, date) VALUES (1, 2, '2026-12-22');`);
  migrate(db);
  assert.equal(readEntries(db)[0].label, 'Food');
  assert.equal(readGoals(db)[0].savings[0].cents, 2);
  insertSaving(db, insertGoal(db, { name: 'A', price: 1, planned: 1, period: 'day' }), { cents: 1, date: '2026-12-22' });
  saveEntry(db, rent, { monthly: true }, '2026-12');
  assert.equal(readEntries(db).length, 4);
});
