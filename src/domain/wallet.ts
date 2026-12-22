import { monthOf } from './date.ts';
import type { Entry } from './entry.ts';

/** Amounts for one month, "2026-12". Dates and months compare as text. */
export function walletMonth(entries: readonly Pick<Entry, 'type' | 'cents' | 'date'>[], month: string) {
  const sums = { budget: 0, savings: 0, expense: 0 };
  // Always calculated, never stored, so fixing an old entry corrects every later month.
  let carriedOver = 0;
  for (const { type, cents, date } of entries) {
    const entryMonth = monthOf(date);
    if (entryMonth === month) sums[type] += cents;
    else if (entryMonth < month) carriedOver += type === 'budget' ? cents : -cents;
  }
  const total = sums.budget + carriedOver;
  const result = total - sums.savings - sums.expense;
  return {
    budget: sums.budget,
    savings: sums.savings,
    expenses: sums.expense,
    carriedOver,
    total,
    extra: Math.max(result, 0),
    overspent: Math.min(result, 0),
  };
}
