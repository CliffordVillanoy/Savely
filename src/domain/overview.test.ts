import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { EntryType } from './entry.ts';
import { graphStep, labelTotals, monthWeeks, shortPeso, weekRange, yearTotals } from './overview.ts';

const entry = (type: EntryType, pesos: number, date: string) => ({ type, cents: pesos * 100, date });

test('splits a month into weeks that start on the 1st, 8th, 15th, 22nd and 29th', () => {
  const ranges = (month: string) => monthWeeks([], month).map(weekRange);
  assert.deepEqual(ranges('2026-12'), ['1–7', '8–14', '15–21', '22–28', '29–31']);
  assert.equal(ranges('2026-11').at(-1), '29–30');
});

test('gives February four weeks, plus the 29th in a leap year', () => {
  assert.equal(monthWeeks([], '2026-02').length, 4);
  assert.equal(weekRange(monthWeeks([], '2028-02')[4]), '29');
  assert.equal(monthWeeks([], '2100-02').length, 4);
});

test('adds up savings and expenses per week and leaves out the budget and other months', () => {
  const weeks = monthWeeks(
    [
      entry('savings', 600, '2026-12-07'),
      entry('expense', 800, '2026-12-08'),
      entry('expense', 50, '2026-12-14'),
      entry('budget', 10000, '2026-12-08'),
      entry('expense', 999, '2026-11-08'),
      entry('expense', 70, '2026-12-31'),
    ],
    '2026-12',
  );
  assert.deepEqual(weeks.map(({ savings, expenses }) => [savings, expenses]), [
    [60000, 0], [0, 85000], [0, 0], [0, 0], [0, 7000],
  ]);
});

test('lists a year newest month first, without empty months or budget-only months', () => {
  const year = yearTotals(
    [
      entry('savings', 100, '2026-01-31'),
      entry('expense', 40, '2026-12-01'),
      entry('budget', 5000, '2026-06-01'),
      entry('expense', 7, '2025-12-31'),
    ],
    '2026',
  );
  assert.deepEqual(year, {
    savings: 10000,
    expenses: 4000,
    months: [
      { month: '2026-12', savings: 0, expenses: 4000 },
      { month: '2026-01', savings: 10000, expenses: 0 },
    ],
  });
});

test('steps the graph by 1, 2 or 5 times a power of ten that is at least half the tallest bar', () => {
  assert.equal(graphStep(80000), 50000); // tallest ₱800: lines at ₱500 and ₱1,000
  assert.equal(graphStep(100000), 50000);
  assert.equal(graphStep(100001), 100000);
  assert.equal(graphStep(400000), 200000);
  assert.equal(graphStep(1000100), 1000000);
  assert.equal(graphStep(1), 1);
});

test('shortens amounts beside the graph', () => {
  assert.equal(shortPeso(50000), '₱500');
  assert.equal(shortPeso(100000), '₱1K');
  assert.equal(shortPeso(150000000), '₱1.5M');
});

test('adds up expenses by label, whatever their capitals, and puts the smallest ones together', () => {
  const spend = (label: string, cents: number, date = '2026-12-10') => ({ type: 'expense' as const, label, cents, date });
  const few = [spend('food', 100), spend('Rent', 899), spend('Food', 1), spend('Rent', 5, '2026-11-10'), spend('Expense', 0.001)];
  assert.deepEqual(
    labelTotals([...few, { ...spend('Savings', 9), type: 'savings' }], '2026-12').map(({ label, percent }) => [label, percent]),
    [['Rent', '90%'], ['food', '10%'], ['No label', '<1%']],
  );
  const many = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((label, i) => spend(label, 70 - i * 10));
  assert.deepEqual(labelTotals(many.slice(0, 6), '2026-12').length, 6);
  assert.deepEqual(labelTotals(many, '2026-12').map(({ label, cents }) => [label, cents]).slice(4), [['e', 30], ['Other (2)', 30]]);
  assert.deepEqual(labelTotals([], '2026-12'), []);
});
