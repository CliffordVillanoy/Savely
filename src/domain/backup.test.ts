import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packBackup, readBackup } from './backup.ts';

const entry = { id: 7, type: 'expense', cents: 9950, label: 'Food', date: '2026-12-22' } as const;
const goal = {
  id: 3, name: 'New phone', price: 1000000, planned: 50000, period: 'week',
  savings: [{ id: 9, cents: 50000, date: '2026-12-01' }],
} as const;
const text = packBackup({ bills: [], entries: [entry], goals: [{ ...goal, savings: [...goal.savings] }] }, '2026-12-22');

/** The good file above with one value changed, such as `entries.0.cents`. */
function broken(path: string, value: unknown) {
  const file = JSON.parse(text);
  const keys = path.split('.');
  const last = keys.pop()!;
  keys.reduce((at, key) => at[key], file)[last] = value;
  return JSON.stringify(file);
}

test('reads back everything that was packed, in the same order', () => {
  const two = packBackup({ bills: [], entries: [entry, { ...entry, id: 8, label: 'Mom’s “gift”\n₱' }], goals: [] }, '2026-12-22');
  assert.deepEqual(readBackup(two)?.entries.map(({ label }) => label), ['Food', 'Mom’s “gift”\n₱']);
  assert.deepEqual(readBackup(text), {
    date: '2026-12-22',
    bills: [],
    entries: [{ type: 'expense', cents: 9950, label: 'Food', date: '2026-12-22' }],
    goals: [{ name: 'New phone', price: 1000000, planned: 50000, period: 'week', savings: [{ cents: 50000, date: '2026-12-01' }] }],
  });
});

test('refuses a damaged file and a file from another app', () => {
  for (const bad of ['', 'hello', 'null', '[]', '{}', text.slice(0, -1), text + 'x']) assert.equal(readBackup(bad), null, bad);
  assert.equal(readBackup(broken('app', 'other')), null);
  assert.equal(readBackup(broken('version', 6)), null);
});

test('refuses the whole file when one value is wrong', () => {
  const wrong: [string, unknown][] = [
    ['date', '22/12/2026'],
    ['entries', {}],
    ['entries.0', null],
    ['entries.0.type', 'income'],
    ['entries.0.type', 'toString'],
    ['entries.0.cents', 0],
    ['entries.0.cents', 1.5],
    ['entries.0.cents', '100'],
    ['entries.0.cents', 1000000000],
    ['entries.0.label', ' '],
    ['entries.0.label', 'x'.repeat(41)],
    ['entries.0.date', '2026-02-29'],
    ['entries.0.date', '1999-12-31'],
    ['entries.0.date', '2101-01-01'],
    ['goals.0.name', ''],
    ['goals.0.price', -1],
    ['goals.0.planned', null],
    ['goals.0.period', 'year'],
    ['goals.0.due', '2027-02-30'],
    ['goals.0.due', null],
    ['goals.0.savings', null],
    ['goals.0.savings.0.cents', 0],
    ['goals.0.savings.0.date', '2026-13-01'],
    ['goals', Array(6).fill(JSON.parse(text).goals[0])],
  ];
  for (const [path, value] of wrong) assert.equal(readBackup(broken(path, value)), null, `${path} = ${value}`);
});

test('accepts the largest amount and a leap day', () => {
  assert.ok(readBackup(broken('entries.0.cents', 999999999)));
  assert.ok(readBackup(broken('entries.0.date', '2028-02-29')));
});

test('still reads a file from version 0.1, which had no bills or links', () => {
  const old = JSON.parse(text);
  old.version = 1;
  delete old.bills;
  assert.deepEqual(readBackup(JSON.stringify(old)), readBackup(text));
});

test('refuses a wrong bill and a link that does not fit', () => {
  const saved = { id: 2, type: 'savings', cents: 700, label: 'New phone', date: '2026-12-02' } as const;
  const linked = packBackup(
    {
      bills: [{ id: 5, label: 'Food', cents: 9950, day: 31, filled: '2026-12' }],
      entries: [{ ...entry, billId: 5 }, saved],
      goals: [{ ...goal, savings: [{ id: 9, cents: 700, date: '2026-12-02', entryId: 2 }] }],
    },
    '2026-12-22',
  );
  const change = (path: string, value: unknown) => {
    const file = JSON.parse(linked);
    const keys = path.split('.');
    const last = keys.pop()!;
    keys.reduce((at, key) => at[key], file)[last] = value;
    return readBackup(JSON.stringify(file));
  };
  assert.equal(readBackup(linked)?.entries[0].bill, 0);
  assert.equal(readBackup(linked)?.goals[0].savings[0].entry, 1);
  const wrong: [string, unknown][] = [
    ['bills', null],
    ['bills.0.day', 32],
    ['bills.0.filled', '2026-13'],
    ['bills.0.cents', 0],
    ['entries.0.bill', 1],
    ['entries.0.bill', '0'],
    ['entries.1.bill', 0],
    ['goals.0.savings.0.entry', 0],
    ['goals.0.savings.0.entry', 7],
    ['goals.0.savings.0.cents', 800],
  ];
  for (const [path, value] of wrong) assert.equal(change(path, value), null, `${path} = ${value}`);
});

test('keeps the target date of a goal, and reads files from before it existed', () => {
  const withDue = packBackup({ bills: [], entries: [], goals: [{ ...goal, savings: [], due: '2027-04-30' }] }, '2026-12-22');
  assert.equal(readBackup(withDue)?.goals[0].due, '2027-04-30');
  const without = packBackup({ bills: [], entries: [], goals: [{ ...goal, savings: [], due: null }] }, '2026-12-22');
  assert.equal(readBackup(without)?.goals[0].due, undefined);
  assert.equal(readBackup(broken('version', 2))?.goals.length, 1);
});

test('keeps goal icons and accepts older backups without them', () => {
  const file = JSON.parse(text);
  file.version = 4;
  assert.equal(readBackup(JSON.stringify(file))?.goals.length, 1);
  file.goals[0].icon = 'unknown';
  assert.equal(readBackup(JSON.stringify(file)), null);
  const data = packBackup({ entries: [], bills: [], goals: [{ ...goal, savings: [], icon: 'plane' }] }, '2026-12-22');
  assert.equal(readBackup(data)?.goals[0].icon, 'plane');
});
