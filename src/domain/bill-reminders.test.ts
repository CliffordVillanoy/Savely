import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Bill } from './bill.ts';
import { planReminders } from './bill-reminders.ts';
import type { Entry } from './entry.ts';
import { toIsoDate } from './date.ts';

const now = new Date(2026, 11, 22, 10, 30);
const bill = (id: number, label: string, cents: number, day: number, filled = '2026-12'): Bill => ({ id, label, cents, day, filled });
const entry = (billId: number | null, label: string, cents: number, date: string): Entry => ({
  id: 1, type: 'expense', label, cents, date, billId,
});
const plan = (bills: Bill[], entries: Entry[], more: { before?: number; secret?: boolean; now?: Date } = {}) =>
  planReminders({ bills, entries, before: 1, secret: false, now, ...more }).map(({ at, title, body }) => [
    `${toIsoDate(at)} ${at.getHours()}:${at.getMinutes()}`, title, body,
  ]);

test('reminds of the entry in this month and of the bill in later months, for 60 days', () => {
  assert.deepEqual(plan([bill(1, 'Internet', 30000, 28)], [entry(1, 'Internet', 35000, '2026-12-27')]), [
    ['2026-12-26 9:0', 'Internet is due tomorrow', '₱350'],
    ['2027-01-27 9:0', 'Internet is due tomorrow', '₱300'],
  ]);
});

test('says today or in 3 days', () => {
  const titles = (before: number) => plan([bill(1, 'Rent', 100, 27)], [entry(1, 'Rent', 100, '2026-12-27')], { before })[0];
  assert.deepEqual(titles(0), ['2026-12-27 9:0', 'Rent is due today', '₱1']);
  assert.deepEqual(titles(3), ['2026-12-24 9:0', 'Rent is due in 3 days', '₱1']);
});

test('puts bills of one day in one reminder', () => {
  const bills = [bill(1, 'Internet', 30000, 5), bill(2, 'Water', 25000, 5)];
  assert.deepEqual(plan(bills, [])[0], ['2027-01-04 9:0', '2 bills are due tomorrow', 'Internet ₱300, Water ₱250']);
  assert.deepEqual(plan(bills, [], { secret: true })[0], ['2027-01-04 9:0', '2 bills are due tomorrow', 'Open Savely to see it']);
});

test('never names a bill while amounts are private, and names none without a label', () => {
  assert.deepEqual(plan([bill(1, 'Clinic', 30000, 5)], [], { secret: true })[0], ['2027-01-04 9:0', 'A bill is due tomorrow', 'Open Savely to see it']);
  assert.deepEqual(plan([bill(1, 'Expense', 30000, 5)], [])[0], ['2027-01-04 9:0', 'A bill is due tomorrow', '₱300']);
});

test('reminds on the last day of the month before of a bill due on the 1st, and knows short months', () => {
  assert.equal(plan([bill(1, 'Rent', 100, 1)], [])[0][0], '2026-12-31 9:0');
  assert.deepEqual(plan([bill(1, 'Rent', 100, 31, '2027-01')], [], { now: new Date(2027, 0, 31, 12) }).map(([at]) => at), ['2027-02-27 9:0', '2027-03-30 9:0']);
});

test('skips what has passed, deleted entries, stopped bills and ordinary expenses', () => {
  assert.deepEqual(plan([], [entry(null, 'Food', 100, '2026-12-28')]), []);
  // Filled in for December but no entry: the user deleted it.
  assert.deepEqual(plan([bill(1, 'Rent', 100, 28)], []).map(([at]) => at), ['2027-01-27 9:0']);
  // Due tomorrow, and it is already past 9:00.
  assert.deepEqual(plan([bill(1, 'Rent', 100, 23, '2027-12')], [entry(1, 'Rent', 100, '2026-12-23')]), []);
});
