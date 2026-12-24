import { monthName, monthOf } from './date.ts';
import type { Entry } from './entry.ts';
import { formatPeso } from './money.ts';
import { graphStep, monthWeeks, shortPeso, weekRange } from './overview.ts';
import { walletMonth } from './wallet.ts';

const SLIVER = 0.02; // even a small amount shows

/** What the widgets draw, as text and shares from 0 to 1. While `secret`, no amount is in it at all. */
export function widgetData(entries: readonly Pick<Entry, 'type' | 'cents' | 'date'>[], today: string, secret: boolean) {
  const month = monthOf(today);
  const { savings, expenses, extra, overspent } = walletMonth(entries, month);
  const all = savings + expenses + extra;
  const share = (cents: number) => (secret || !all ? 0 : cents / all);
  const money = (cents: number) => (secret ? '₱••••' : formatPeso(cents));
  const over = overspent < 0 && !secret;

  const weeks = monthWeeks(entries, month);
  const tallest = Math.max(...weeks.flatMap((week) => [week.savings, week.expenses]));
  const step = graphStep(tallest);
  const height = (cents: number) => (secret || !cents ? 0 : Math.max(SLIVER, cents / step / 2));

  return {
    state: secret ? ('secret' as const) : entries.length ? ('open' as const) : ('empty' as const),
    month: monthName(month).split(' ')[0],
    savings: money(savings),
    expenses: money(expenses),
    extraName: over ? 'Overspent' : 'Extra',
    extra: money(over ? overspent : extra),
    over,
    /** Where savings end in the bar, and where expenses end. */
    saved: share(savings),
    spent: share(savings + expenses),
    weeks: weeks.map((week) => ({ days: weekRange(week), savings: height(week.savings), expenses: height(week.expenses) })),
    /** The amounts at the top line and the middle line. */
    lines: secret || !tallest ? [] : [shortPeso(step * 2), shortPeso(step)],
  };
}

export type WidgetData = ReturnType<typeof widgetData>;
