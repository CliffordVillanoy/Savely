import { addMonths, monthOf, toMonth } from './date.ts';
import { DEFAULT_LABEL, newestFirst, type Entry, type ExpenseIcon } from './entry.ts';
import { formatPeso } from './money.ts';

type Entries = readonly Pick<Entry, 'type' | 'cents' | 'date'>[];
export type Sums = { savings: number; expenses: number };
export type Week = Sums & { from: number; to: number };

function add(sums: Sums, { type, cents }: Entries[number]) {
  if (type === 'savings') sums.savings += cents;
  else if (type === 'expense') sums.expenses += cents;
}

/** Days 1–7, 8–14, 15–21, 22–28 and the rest, when there is a rest. */
export function monthWeeks(entries: Entries, month: string): Week[] {
  const [year, number] = month.split('-').map(Number);
  const days = new Date(year, number, 0).getDate();
  const weeks = Array.from({ length: Math.ceil(days / 7) }, (_, i) => ({
    from: i * 7 + 1,
    to: Math.min(i * 7 + 7, days),
    savings: 0,
    expenses: 0,
  }));
  for (const entry of entries) {
    if (monthOf(entry.date) === month) add(weeks[Math.ceil(Number(entry.date.slice(8)) / 7) - 1], entry);
  }
  return weeks;
}

export const weekRange = ({ from, to }: Week) => (from === to ? `${from}` : `${from}–${to}`);

export function yearTotals(entries: Entries, year: string) {
  const total: Sums = { savings: 0, expenses: 0 };
  const months = new Map<string, Sums>();
  for (const entry of entries) {
    if (!entry.date.startsWith(year) || entry.type === 'budget') continue;
    const month = monthOf(entry.date);
    if (!months.has(month)) months.set(month, { savings: 0, expenses: 0 });
    add(months.get(month)!, entry);
    add(total, entry);
  }
  return {
    ...total,
    months: [...months].map(([month, sums]) => ({ month, ...sums })).sort((a, b) => b.month.localeCompare(a.month)),
  };
}

export type Metric = keyof Sums;
export type Category = ExpenseIcon | 'Uncategorized';
export const categoryOf = (entry: Entry): Category => entry.icon ?? 'Uncategorized';
export const expenseName = (label: string) => !label.trim() || label === DEFAULT_LABEL.expense ? 'No label' : label;

export function spending(entries: readonly Entry[], month: string, today: string) {
  const expenses = entries.filter(e => e.type === 'expense' && monthOf(e.date) === month).sort(newestFirst);
  const total = sumOf(expenses);
  const due = sumOf(expenses.filter(e => e.billId && e.date > today));
  const groups = new Map<Category, Entry[]>();
  for (const entry of expenses) {
    const key = categoryOf(entry);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(entry);
  }
  const categories = [...groups].map(([name, items]) => {
    const cents = sumOf(items);
    return { name, items, cents, percent: shareText(cents, total) };
  }).sort((a, b) => b.cents - a.cents);
  let offset = 0;
  const arcs = categories.map(category => {
    const start = offset;
    offset += category.cents;
    return { ...category, start: start / total, end: offset / total };
  });
  return { total, due, categories: arcs, expenses };
}

const shareText = (cents: number, total: number) =>
  cents * 200 < total ? '<1%' : `${Math.round(cents * 100 / total)}%`;

export function annualReport(entries: Entries, year: string) {
  const totals = yearTotals(entries, year);
  const series = Array.from({ length: 12 }, (_, i) => {
    const month = toMonth(Number(year), i);
    return totals.months.find(row => row.month === month) ?? { month, savings: 0, expenses: 0 };
  });
  const peak = (key: Metric) => series.reduce((best, row) => row[key] > best[key] ? row : best);
  return { ...totals, series, saved: peak('savings'), spent: peak('expenses') };
}

const MOST_LABELS = 6;

type Spent = Pick<Entry, 'type' | 'cents' | 'date' | 'label'>;

/** "Food" and "food" are one label. */
function addLabels(expenses: readonly Pick<Entry, 'cents' | 'label'>[]) {
  const labels = new Map<string, { label: string; cents: number }>();
  for (const { cents, label } of expenses) {
    const key = expenseName(label).toLowerCase();
    const row = labels.get(key) ?? { label: expenseName(label), cents: 0 };
    row.cents += cents;
    labels.set(key, row);
  }
  return [...labels.values()];
}
const sumOf = (list: readonly { cents: number }[]) => list.reduce((sum, { cents }) => sum + cents, 0);

/** The month's expenses per label, largest first. With more than six labels, the smallest ones become "Other". */
export function labelTotals(entries: readonly Spent[], month: string, limit = MOST_LABELS) {
  const expenses = entries.filter(({ type, date }) => type === 'expense' && monthOf(date) === month);
  const total = sumOf(expenses);
  const sorted = addLabels(expenses).sort((a, b) => b.cents - a.cents);
  const rest = sorted.length > limit ? sorted.splice(limit - 1) : [];
  if (rest.length) sorted.push({ label: `Other (${rest.length})`, cents: sumOf(rest) });
  return sorted.map(({ label, cents }) => {
    const share = (cents / total) * 100;
    return { label, cents, share, percent: shareText(cents, total) };
  });
}

const MOST_CHANGES = 5;

/**
 * The month's expenses next to those of the month before, and the labels that changed most.
 * The current month is not over, so both months then count only up to today's day: `days`.
 */
export function compareMonths(entries: readonly Spent[], month: string, today: string) {
  const before = addMonths(month, -1);
  const current = month === monthOf(today);
  if (month > monthOf(today) || before === month) return null;
  const until = current ? today.slice(8) : '31';
  const spentIn = (one: string) =>
    entries.filter(({ type, date }) => type === 'expense' && monthOf(date) === one && date.slice(8) <= until);
  const expenses = spentIn(month);
  const earlier = spentIn(before);
  // An expense in the preceding calendar month proves this isn't the first recorded month.
  if (!expenses.length || !earlier.length) return null;
  const labels = addLabels([...expenses, ...earlier.map(({ label, cents }) => ({ label, cents: -cents }))])
    .filter(({ cents }) => cents)
    .sort((a, b) => Math.abs(b.cents) - Math.abs(a.cents))
    .slice(0, MOST_CHANGES);
  return { before, days: current ? Number(until) : undefined, now: sumOf(expenses), was: sumOf(earlier), labels };
}

/** The height of the graph's middle line. Its top line is twice as high. */
export function graphStep(tallest: number): number {
  const half = tallest / 2;
  let ten = 1;
  while (ten * 10 <= half) ten *= 10;
  return [1, 2, 5, 10].map((times) => times * ten).find((step) => step >= half)!;
}

/** "₱500", "₱1K" or "₱1.5M". Graph steps are round, so one decimal is enough. */
export function shortPeso(cents: number): string {
  const pesos = cents / 100;
  if (pesos >= 1_000_000) return `₱${Math.round(pesos / 100_000) / 10}M`;
  if (pesos >= 1_000) return `₱${Math.round(pesos / 100) / 10}K`;
  return formatPeso(cents);
}
