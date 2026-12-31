import { billDate, type Bill } from './bill.ts';
import { addMonths, fromIsoDate, monthOf, toIsoDate } from './date.ts';
import { DEFAULT_LABEL, type Entry } from './entry.ts';
import { formatPeso } from './money.ts';

const DAYS_AHEAD = 60; // so they still come when Savely is not opened for some weeks
const HOUR = 8;
const WHEN: Record<number, string> = { 0: 'today', 1: 'tomorrow' };

export type BillReminder = { at: Date; title: string; body: string; data?: { due: string; plan: number } };
type Due = { date: string; label: string; cents: number };
type Input = {
  bills: readonly Bill[];
  entries: readonly Entry[];
  /** How many days before the due date. */
  before: number;
  /** App lock is on or amounts are hidden: no label and no amount may show. */
  secret: boolean;
  now: Date;
};

/** All reminders of the next 60 days, one per day on which something is due. Their text is fixed from here on. */
export function planReminders({ bills, entries, before, secret, now }: Input): BillReminder[] {
  const last = toIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + DAYS_AHEAD + before));
  // A month that was filled in counts by its entry, which the user may have changed or deleted.
  const due: Due[] = [
    ...entries.filter(({ billId }) => billId),
    ...bills.flatMap((bill) => laterDates(bill, last).map((date) => ({ ...bill, date }))),
  ];
  const days = new Map<string, Due[]>();
  for (const one of due) days.set(one.date, [...(days.get(one.date) ?? []), one]);

  const when = WHEN[before] ?? `in ${before} days`;
  return [...days]
    .map(([date, list]) => ({ at: morningBefore(date, before), title: titleOf(list, when, secret), body: bodyOf(list, secret) }))
    .filter(({ at }) => at > now && toIsoDate(at) <= last)
    .sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** The dates of the months that have no entry yet. */
function laterDates({ day, filled }: Bill, last: string): string[] {
  const dates: string[] = [];
  for (let month = addMonths(filled, 1), was = filled; month > was && month <= monthOf(last); was = month, month = addMonths(month, 1))
    dates.push(billDate(month, day));
  return dates;
}

function morningBefore(date: string, before: number): Date {
  const day = fromIsoDate(date);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() - before, HOUR);
}

function titleOf(list: Due[], when: string, secret: boolean): string {
  if (list.length > 1) return `${list.length} bills are due ${when}`;
  return `${secret || list[0].label === DEFAULT_LABEL.expense ? 'A bill' : list[0].label} is due ${when}`;
}

function bodyOf(list: Due[], secret: boolean): string {
  if (secret) return 'Open Savely to see it';
  if (list.length === 1) return formatPeso(list[0].cents);
  return list
    .map(({ label, cents }) => `${label === DEFAULT_LABEL.expense ? 'No label' : label} ${formatPeso(cents)}`)
    .join(', ');
}
