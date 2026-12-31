import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { EntryType } from './entry.ts';
import { widgetData } from './widgets.ts';

const entry = (type: EntryType, pesos: number, date: string) => ({ type, cents: pesos * 100, date });
const december = [
  entry('budget', 17400, '2026-12-01'), entry('savings', 1000, '2026-12-02'), entry('expense', 1600, '2026-12-10'),
];
const data = (entries: typeof december, secret = false) => widgetData(entries, '2026-12-22', secret);

test('shows the current month as text and as parts of the bar', () => {
  const { month, savings, expenses, extra, extraName, saved, spent } = data(december);
  assert.deepEqual([month, savings, expenses, extraName, extra], ['December', '₱1,000', '₱1,600', 'Extra', '₱14,800']);
  assert.deepEqual([saved, spent], [1000 / 17400, 2600 / 17400]); // expenses end where Extra starts
});

test('gives each week its bars, and the small ones a sliver', () => {
  const { weeks, lines } = data([...december, entry('expense', 1, '2026-12-30')]);
  assert.deepEqual(lines, ['₱2K', '₱1K']);
  assert.deepEqual(weeks.map(({ days }) => days), ['1–7', '8–14', '15–21', '22–28', '29–31']);
  assert.deepEqual(weeks[0], { days: '1–7', savings: 0.5, expenses: 0 });
  assert.equal(weeks[1].expenses, 0.8);
  assert.equal(weeks[4].expenses, 0.02);
});

test('keeps every amount out while they are private, also when overspent', () => {
  const overspent = [entry('expense', 500, '2026-12-01')];
  const text = JSON.stringify(data(overspent, true));
  assert.doesNotMatch(text, /₱\d|−|Overspent/);
  const { saved, spent, over, weeks, state } = data(overspent, true);
  assert.deepEqual([saved, spent, over, state], [0, 0, false, 'secret']);
  assert.ok(weeks.every((week) => !week.savings && !week.expenses));
});

test('says Overspent with the missing amount', () => {
  const { extraName, extra, over, spent } = data([entry('expense', 500, '2026-12-01')]);
  assert.deepEqual([extraName, extra, over, spent], ['Overspent', '−₱500', true, 1]);
});

test('the widget reports only the expense shortfall when savings exceed the available amount', () => {
  const rows = [...december, entry('savings', 15000, '2026-12-15')];
  assert.deepEqual([data(rows).extra, data(rows).over], ['₱0', false]);
  const over = data([...rows, entry('expense', 16000, '2026-12-16')]);
  assert.deepEqual([over.extra, over.over], ['−₱200', true]);
});

test('starts empty, and stays without lines in a month without entries', () => {
  const { state, extra, spent } = data([]);
  assert.deepEqual([state, extra, spent], ['empty', '₱0', 0]);
  assert.deepEqual([data([entry('budget', 5, '2026-11-01')]).state, data([entry('budget', 5, '2026-11-01')]).lines], ['open', []]);
});
