import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packBackup, readBackup } from './backup.ts';

const entry = { id: 7, type: 'expense', cents: 9950, label: 'Food', date: '2026-12-22' } as const;
const goal = {
  id: 3, name: 'New phone', price: 1000000, planned: 50000, period: 'week',
  savings: [{ id: 9, cents: 50000, date: '2026-12-01' }],
} as const;
const text = packBackup([entry], [{ ...goal, savings: [...goal.savings] }], '2026-12-22');

/** The good file above with one value changed, such as `entries.0.cents`. */
function broken(path: string, value: unknown) {
  const file = JSON.parse(text);
  const keys = path.split('.');
  const last = keys.pop()!;
  keys.reduce((at, key) => at[key], file)[last] = value;
  return JSON.stringify(file);
}

test('reads back everything that was packed, in the same order', () => {
  const two = packBackup([entry, { ...entry, id: 8, label: 'Mom’s “gift”\n₱' }], [], '2026-12-22');
  assert.deepEqual(readBackup(two)?.entries.map(({ label }) => label), ['Food', 'Mom’s “gift”\n₱']);
  assert.deepEqual(readBackup(text), {
    date: '2026-12-22',
    entries: [{ type: 'expense', cents: 9950, label: 'Food', date: '2026-12-22' }],
    goals: [{ name: 'New phone', price: 1000000, planned: 50000, period: 'week', savings: [{ cents: 50000, date: '2026-12-01' }] }],
  });
});

test('refuses a damaged file and a file from another app', () => {
  for (const bad of ['', 'hello', 'null', '[]', '{}', text.slice(0, -1), text + 'x']) assert.equal(readBackup(bad), null, bad);
  assert.equal(readBackup(broken('app', 'other')), null);
  assert.equal(readBackup(broken('version', 2)), null);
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
