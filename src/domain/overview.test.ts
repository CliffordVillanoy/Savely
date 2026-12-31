import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { EntryType } from './entry.ts';
import { annualReport, spending, compareMonths, graphStep, labelTotals, monthWeeks, shortPeso, weekRange, yearTotals } from './overview.ts';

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

const spent = (label: string, cents: number, date: string) => ({ type: 'expense' as const, label, cents, date });

test('compares the current month with the same days of last month', () => {
  const entries = [
    spent('Groceries', 400, '2026-12-05'), spent('Internet', 300, '2026-12-28'),
    spent('groceries', 2000, '2026-11-22'), spent('Food', 100, '2026-11-01'), spent('Food', 900, '2026-11-23'),
    spent('Expense', 50, '2026-12-22'), spent('Same', 7, '2026-12-01'), spent('Same', 7, '2026-11-01'),
  ];
  assert.deepEqual(compareMonths(entries, '2026-12', '2026-12-22'), {
    before: '2026-11', days: 22, now: 457, was: 2107,
    labels: [{ label: 'Groceries', cents: -1600 }, { label: 'Food', cents: -100 }, { label: 'No label', cents: 50 }],
  });
});

test('compares past months as a whole, with at most five labels', () => {
  const entries = [
    ...['a', 'b', 'c', 'd', 'e', 'f'].map((label, i) => spent(label, i + 1, '2026-11-30')),
    spent('z', 21, '2026-10-31'),
  ];
  const found = compareMonths(entries, '2026-11', '2026-12-22')!;
  assert.deepEqual([found.days, found.now, found.was], [undefined, 21, 21]);
  assert.deepEqual(found.labels.map(({ label }) => label), ['z', 'f', 'e', 'd', 'c']);
});

test('counts all of a shorter last month, and goes back over New Year', () => {
  const entries = [spent('a', 1, '2027-02-28'), spent('a', 2, '2027-03-30'), spent('a', 4, '2027-03-31')];
  assert.equal(compareMonths(entries, '2027-03', '2027-03-30')?.was, 1);
  assert.equal(compareMonths(entries, '2027-03', '2027-03-30')?.now, 2);
  assert.equal(compareMonths([spent('a', 1, '2026-12-01'), spent('a', 1, '2027-01-01')], '2027-01', '2027-05-01')?.before, '2026-12');
});

test('compares nothing without expenses in both months, in a future month, or before the first one', () => {
  const entries = [spent('a', 1, '2026-12-20'), spent('a', 1, '2026-11-23'), spent('a', 1, '2027-01-02'), spent('a', 1, '2000-01-01')];
  assert.equal(compareMonths(entries, '2026-12', '2026-12-22'), null); // November has none up to the 22nd
  assert.equal(compareMonths(entries, '2027-01', '2026-12-22'), null);
  assert.equal(compareMonths(entries, '2000-01', '2026-12-22'), null);
});

test('history determines eligibility, regardless of import order, first use or gaps', () => {
  const today = '2027-03-10';
  const list = [spent('Lunch', 400, '2027-03-08'), spent('Lunch', 600, '2026-12-10')];
  assert.equal(compareMonths([], '2027-03', today), null);
  assert.equal(compareMonths(list, '2026-12', today), null);
  assert.equal(compareMonths(list, '2027-03', today), null);
  list.push(spent('Lunch', 100, '2027-02-11'));
  assert.equal(compareMonths(list, '2027-03', today), null);
  list.push(spent('Lunch', 200, '2027-02-10'));
  assert.equal(compareMonths(list, '2027-03', today)?.was, 200);
  assert.equal(compareMonths(list, '2027-02', today), null);
  assert.equal(compareMonths(list, '2027-03', '2027-03-07'), null);
});

test('monthly categories reconcile with totals and keep unassigned entries and upcoming bills', () => {
  const rows = [
    { ...spent('Rent', 900, '2026-12-31'), icon: 'Bills' as const, billId: 1, id: 1 },
    { ...spent('Lunch', 300, '2026-12-05'), id: 2 },
    { ...spent('Lunch', 100, '2026-12-06'), id: 3 },
    { ...spent('Rain', 300, '2026-11-20'), id: 4 },
  ];
  const report = spending(rows, '2026-12', '2026-12-22');
  assert.deepEqual([report.total, report.due], [1300, 900]);
  assert.deepEqual(report.categories.map(c => [c.name, c.cents, c.items.map(e => e.id)]), [
    ['Bills', 900, [1]], ['Uncategorized', 400, [3, 2]],
  ]);
  assert.equal(compareMonths(rows, '2026-12', '2026-12-22')?.now, 400);
});

test('annual chart and highlights use calendar positions, exclude budgets and other years', () => {
  const report = annualReport([entry('expense', 50, '2026-12-22'), entry('savings', 10, '2026-01-05'),
    entry('expense', 100, '2027-01-01'), entry('budget', 120, '2026-07-12')], '2026');
  assert.deepEqual([report.saved.month, report.spent.month], ['2026-01', '2026-12']);
  assert.equal(report.series.length, 12);
  assert.equal(report.series[6].expenses, 0);
  assert.deepEqual([report.savings, report.expenses], [1000, 5000]);
});
