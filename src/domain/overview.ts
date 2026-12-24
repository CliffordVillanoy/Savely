import { monthOf } from './date.ts';
import { DEFAULT_LABEL, type Entry } from './entry.ts';
import { formatPeso } from './money.ts';

type Entries = readonly Pick<Entry, 'type' | 'cents' | 'date'>[];
type Sums = { savings: number; expenses: number };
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

const MOST_LABELS = 6;

/** The month's expenses per label, largest first. With more than six labels, the smallest ones become "Other". */
export function labelTotals(entries: readonly Pick<Entry, 'type' | 'cents' | 'date' | 'label'>[], month: string) {
  const labels = new Map<string, { label: string; cents: number }>();
  let total = 0;
  for (const { type, cents, date, label } of entries) {
    if (type !== 'expense' || monthOf(date) !== month) continue;
    total += cents;
    const key = label.toLowerCase(); // "Food" and "food" are one label
    const row = labels.get(key) ?? { label: label === DEFAULT_LABEL.expense ? 'No label' : label, cents: 0 };
    row.cents += cents;
    labels.set(key, row);
  }
  const sorted = [...labels.values()].sort((a, b) => b.cents - a.cents);
  const rest = sorted.length > MOST_LABELS ? sorted.splice(MOST_LABELS - 1) : [];
  if (rest.length) sorted.push({ label: `Other (${rest.length})`, cents: rest.reduce((sum, { cents }) => sum + cents, 0) });
  return sorted.map(({ label, cents }) => {
    const share = (cents / total) * 100;
    return { label, cents, share, percent: share < 0.5 ? '<1%' : `${Math.round(share)}%` };
  });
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
