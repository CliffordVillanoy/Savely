import { monthOf } from './date.ts';
import { formatPeso } from './money.ts';

export type EntryType = 'expense' | 'savings' | 'budget';

export type NewEntry = {
  type: EntryType;
  /** Whole centavos. */
  cents: number;
  label: string;
  /** Calendar date, "2026-12-22". */
  date: string;
};

/** Ids grow in the order entries were added. */
export type Entry = NewEntry & {
  id: number;
  /** Set when a bill added it, or will add it every month. */
  billId?: number | null;
  billDay?: number | null;
  /** The goal this money was moved to from Extra. */
  goalId?: number | null;
};

export const DEFAULT_LABEL: Record<EntryType, string> = {
  expense: 'Expense',
  savings: 'Savings',
  budget: 'Monthly budget',
};

export const ENTRY_NOUN: Record<EntryType, string> = {
  expense: 'expense',
  savings: 'saving',
  budget: 'budget entry',
};

export const entryLabel = (type: EntryType, text: string) =>
  (type !== 'savings' && text.trim()) || DEFAULT_LABEL[type];

export const typedLabel = ({ type, label }: Entry) => (label === DEFAULT_LABEL[type] ? '' : label);

/** `goal` is the name of the goal that the money was moved to. */
export function deleteNote(entry: Entry, goal?: string): string {
  if (goal) return movedNote(entry.cents, goal);
  // Only money for a goal that is gone, or from a CSV file, has a name here.
  if (entry.type === 'savings' && typedLabel(entry)) return `${formatPeso(entry.cents)} will go back to Extra.`;
  const what = typedLabel(entry)
    ? `“${entry.label}”`
    : `This ${formatPeso(entry.cents)} ${ENTRY_NOUN[entry.type]}`;
  return `${what} will be deleted. You can’t undo this.`;
}

export const movedNote = (cents: number, goal: string) =>
  `${formatPeso(cents)} will leave “${goal}” and go back to Extra.`;

type Dated = { id: number; date: string };

/** Sorts by date, and on the same date the last one added comes first. */
export const newestFirst = (a: Dated, b: Dated) => b.date.localeCompare(a.date) || b.id - a.id;

export function entriesByDay(entries: readonly Entry[], type: EntryType, month: string) {
  const days: { date: string; entries: Entry[] }[] = [];
  entries
    .filter((entry) => entry.type === type && monthOf(entry.date) === month)
    .sort(newestFirst)
    .forEach((entry) => {
      const last = days.at(-1);
      if (last?.date === entry.date) last.entries.push(entry);
      else days.push({ date: entry.date, entries: [entry] });
    });
  return days;
}
