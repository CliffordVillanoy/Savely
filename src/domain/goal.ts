import { formatPeso, groupThousands } from './money.ts';

export const MAX_GOALS = 5;

export type Period = 'day' | 'week' | 'month';

export type NewSaving = { cents: number; date: string };
export type Saving = NewSaving & {
  id: number;
  /** The Wallet entry of money that was moved from Extra. */
  entryId?: number | null;
};

/** Amounts are whole centavos. `planned` is what the user will save per period. */
export type NewGoal = { name: string; price: number; planned: number; period: Period };
export type Goal = NewGoal & { id: number; savings: Saving[] };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const savedOf = (savings: readonly { cents: number }[]) => savings.reduce((sum, { cents }) => sum + cents, 0);

/** What is still to save. */
export const goalLeft = ({ price, savings }: Goal) => goalProgress(price, savedOf(savings)).left;

/** Why this much Extra cannot go to the goal, or '' when it can. `already` is what this saving holds now. */
export function moveProblem(
  cents: number,
  { extra, goal, already = 0 }: { extra: number; goal: Goal; already?: number },
): string {
  if (cents <= already) return ''; // less is always possible
  if (cents > extra + already) return `You have ${formatPeso(extra + already)} Extra`;
  const { left } = goalProgress(goal.price, savedOf(goal.savings) - already);
  return cents > left ? `${goal.name} needs only ${formatPeso(left)}` : '';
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

export function deleteGoalNote({ name, savings }: Goal): string {
  const saved = savings.length ? ` and its ${formatPeso(savedOf(savings))} savings` : '';
  return `“${name}”${saved} will be deleted. You can’t undo this.`;
}

export const deleteSavingNote = ({ cents }: Saving) =>
  `This ${formatPeso(cents)} saving will be deleted. You can’t undo this.`;
