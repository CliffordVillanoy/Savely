import { formatPeso } from './money.ts';
import { monthOf } from './date.ts';
import type { Entry } from './entry.ts';

const emptyMonth = () => ({ budget: 0, savings: 0, expense: 0 });

function closingBalance(opening: number, sums: ReturnType<typeof emptyMonth>) {
  const afterExpenses = opening + sums.budget - sums.expense;
  // Keep the recorded savings intact. Only expenses can create or deepen a deficit.
  return afterExpenses <= 0 ? afterExpenses : Math.max(0, afterExpenses - sums.savings);
}

/** Amounts for one month, "2026-12". Dates and months compare as text. */
export function walletMonth(entries: readonly Pick<Entry, 'type' | 'cents' | 'date'>[], month: string) {
  const sums = emptyMonth();
  const earlier = new Map<string, ReturnType<typeof emptyMonth>>();
  for (const { type, cents, date } of entries) {
    const entryMonth = monthOf(date);
    if (entryMonth === month) sums[type] += cents;
    else if (entryMonth < month) {
      const prior = earlier.get(entryMonth) ?? emptyMonth();
      prior[type] += cents;
      earlier.set(entryMonth, prior);
    }
  }
  // Close each month before applying the next budget, even for backdated entries.
  let carriedOver = 0;
  for (const key of [...earlier.keys()].sort()) {
    carriedOver = closingBalance(carriedOver, earlier.get(key)!);
  }
  const result = closingBalance(carriedOver, sums);
  return {
    budget: sums.budget,
    savings: sums.savings,
    expenses: sums.expense,
    hasEarlier: earlier.size > 0,
    carriedOver,
    total: sums.budget + carriedOver,
    extra: Math.max(result, 0),
    overspent: Math.min(result, 0),
  };
}

export function walletAmount(cents: number, hidden: boolean, sign?: '+' | '−') {
  if (hidden) return '₱••••';
  const prefix = cents < 0 ? '' : sign ?? '';
  return prefix + formatPeso(cents, true);
}
