import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { EntryType } from './entry.ts';
import { walletAmount, walletMonth } from './wallet.ts';

const entry = (type: EntryType, pesos: number, date: string) => ({ type, cents: pesos * 100, date });

test('expenses reduce available money and savings stop at zero, even with centavos', () => {
  const date = '2026-12-01';
  const rows = [entry('budget', 1000, date), { type: 'expense' as const, cents: 30025, date }];
  const balance = () => walletMonth(rows, '2026-12');
  assert.equal(balance().extra, 69975);
  rows.push({ type: 'savings', cents: 69975, date });
  assert.equal(balance().extra, 0);
  assert.equal(balance().overspent, 0);
  rows.push(entry('savings', 100, date));
  assert.equal(balance().savings, 79975);
  assert.equal(balance().overspent, 0);
  rows.push(entry('expense', 800, date));
  assert.equal(balance().overspent, -10025);
  assert.equal(walletMonth(rows, '2027-01').carriedOver, -10025);
});

test('excess savings never consume a later budget or increase a prior expense deficit', () => {
  const rows = [
    entry('budget', 500, '2027-01-03'),
    entry('savings', 900, '2026-12-05'),
    entry('expense', 200, '2026-11-30'),
    entry('budget', 400, '2026-12-01'),
  ];
  assert.equal(walletMonth(rows, '2026-11').overspent, -20000);
  assert.equal(walletMonth(rows, '2026-12').overspent, 0);
  assert.equal(walletMonth(rows, '2027-01').extra, 50000);
  assert.deepEqual(walletMonth(rows, '2027-01'), walletMonth(rows.reverse(), '2027-01'));
});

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
    hasEarlier: true,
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
  const { hasEarlier, ...amounts } = walletMonth([], '2026-12');
  assert.equal(hasEarlier, false);
  assert.ok(Object.values(amounts).every((cents) => cents === 0));
});

test('distinguishes no earlier entries from an earlier zero balance and subtracts savings', () => {
  const month = entries.slice(3);
  assert.equal(walletMonth(month, '2026-12').hasEarlier, false);
  for (const [carry, balance] of [[7400, 14800], [-2400, 5000], [0, 7400], [-8000, 0], [-9000, -600]]) {
    const result = walletMonth([
      entry('budget', 10000 + carry, '2026-11-01'),
      entry('expense', 10000, '2026-11-02'),
      ...month,
    ], '2026-12');
    assert.equal(result.hasEarlier, true);
    assert.equal(result.overspent || result.extra, balance * 100);
  }
});

test('shows signs only on requested lines and hides every sign with the amount', () => {
  assert.equal(walletAmount(100000, false), '₱1,000.00');
  assert.equal(walletAmount(100000, false, '+'), '+₱1,000.00');
  assert.equal(walletAmount(160000, false, '−'), '−₱1,600.00');
  assert.equal(walletAmount(-240000, false, '+'), '−₱2,400.00');
  assert.equal(walletAmount(0, false, '+'), '+₱0.00');
  for (const cents of [-100, 0, 123]) {
    assert.equal(walletAmount(cents, true, '+'), '₱••••');
    assert.equal(walletAmount(cents, true, '−'), '₱••••');
  }
});
