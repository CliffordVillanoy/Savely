import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { EntryType } from './entry.ts';
import { walletMonth } from './wallet.ts';

const entry = (type: EntryType, pesos: number, date: string) => ({ type, cents: pesos * 100, date });

// The sample check in docs/HANDOVER-UIUX.md, section 2.
const entries = [
  entry('budget', 20000, '2026-10-01'),
  entry('savings', 5000, '2026-10-02'),
  entry('expense', 7600, '2026-11-30'),
  entry('budget', 10000, '2026-12-01'),
  entry('savings', 1000, '2026-12-01'),
  entry('expense', 1600, '2026-12-31'),
  entry('expense', 9999, '2027-01-01'),
];

test('adds up the handover sample for December 2026', () => {
  assert.deepEqual(walletMonth(entries, '2026-12'), {
    budget: 1000000,
    savings: 100000,
    expenses: 160000,
    carriedOver: 740000,
    total: 1740000,
    extra: 1480000,
    overspent: 0,
  });
});

test('shows an overspent month as negative and keeps extra at zero', () => {
  const month = walletMonth([entry('budget', 100, '2026-12-01'), entry('expense', 250, '2026-12-02')], '2026-12');
  assert.equal(month.extra, 0);
  assert.equal(month.overspent, -15000);
});

test('carries an overspent month into later months, also across a year', () => {
  const month = walletMonth([entry('expense', 250, '2026-12-02')], '2027-02');
  assert.equal(month.carriedOver, -25000);
  assert.equal(month.overspent, -25000);
});

test('is all zero without entries', () => {
  assert.ok(Object.values(walletMonth([], '2026-12')).every((cents) => cents === 0));
});
