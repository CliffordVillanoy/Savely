import { newestFirst } from './entry.ts';
import { addMonths, daysBetween, lastDay, monthOf } from './date.ts';
import { formatPeso, groupThousands } from './money.ts';

export const MAX_GOALS = 5;

export const GOAL_ICONS = ['shield', 'plane', 'mobile', 'home', 'study', 'car', 'bag', 'laptop', 'heart', 'goal'] as const;
export type GoalIcon = (typeof GOAL_ICONS)[number];

export type Period = 'day' | 'week' | 'month';

export type NewSaving = { cents: number; date: string };
export type Saving = NewSaving & {
  id: number;
  /** The Wallet entry of money that was moved from Extra. */
  entryId?: number | null;
};

/** Amounts are whole centavos. `planned` is what the user will save per period. */
export type NewGoal = {
  name: string;
  icon?: GoalIcon;
  price: number;
  planned: number;
  period: Period;
  /** The target date. With it, `planned` only waits until the user removes the date. */
  due?: string | null;
};
export type Goal = NewGoal & { id: number; savings: Saving[] };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const savedOf = (savings: readonly { cents: number }[]) => savings.reduce((sum, { cents }) => sum + cents, 0);

export function savingsByMonth(savings: readonly Saving[]) {
  const sections: { key: string; data: Saving[]; total: number }[] = [];
  for (const saving of [...savings].sort(newestFirst)) {
    const key = monthOf(saving.date);
    const last = sections.at(-1);
    if (last?.key === key) {
      last.data.push(saving);
      last.total += saving.cents;
    } else sections.push({ key, data: [saving], total: saving.cents });
  }
  return sections;
}

export function goalProgress(price: number, saved: number) {
  return {
    left: Math.max(price - saved, 0),
    percent: Math.min(Math.floor((saved * 100) / price), 100),
  };
}

/** "16 weeks · Apr 2027", counted from today ("2026-12-22"). */
export function timeLeft(left: number, planned: number, period: Period, today: string): string {
  const count = Math.ceil(left / planned);
  const [year, month, day] = today.split('-').map(Number);
  // Months count from the 1st: adding one to January 31 would skip February.
  const end =
    period === 'month'
      ? new Date(year, month - 1 + count, 1)
      : new Date(year, month - 1, day + count * (period === 'week' ? 7 : 1));
  const text = `${groupThousands(count)} ${period}${count === 1 ? '' : 's'}`;
  return end.getFullYear() < 2100 ? `${text} · ${MONTHS[end.getMonth()]} ${end.getFullYear()}` : text;
}

/** What to save per period to have all of `left` on the target date: in whole pesos, but never more than `left`. */
export function neededPer(left: number, due: string, period: Period, today: string): number {
  const count = period === 'month' ? wholeMonths(today, due) : Math.floor(daysBetween(today, due) / (period === 'week' ? 7 : 1));
  return Math.min(Math.ceil(left / Math.max(count, 1) / 100) * 100, left);
}

/** From day to day: December 22 to April 21 is 3 months. */
function wholeMonths(from: string, to: string): number {
  const [year, month, day] = from.split('-').map(Number);
  const [toYear, toMonth, toDay] = to.split('-').map(Number);
  return (toYear - year) * 12 + toMonth - month - (toDay < day ? 1 : 0);
}

/** The target date a goal starts with. */
export function firstDue(today: string): string {
  const month = addMonths(monthOf(today), 4);
  return `${month}-${lastDay(month)}`;
}

/** On the target date itself it has passed too. */
export const duePassed = (due: string, today: string) => due <= today;

export function deleteGoalNote({ name, savings }: Goal): string {
  const saved = savings.length ? ` and its ${formatPeso(savedOf(savings))} savings` : '';
  return `“${name}”${saved} will be deleted. You can’t undo this.`;
}

export const deleteSavingNote = ({ cents }: Saving) =>
  `This ${formatPeso(cents)} saving will be deleted. You can’t undo this.`;
