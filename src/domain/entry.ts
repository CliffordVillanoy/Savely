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
export type Entry = NewEntry & { id: number };

const DEFAULT_LABEL: Record<EntryType, string> = {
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

export function deleteNote(entry: Entry): string {
  const what = typedLabel(entry)
    ? `“${entry.label}”`
    : `This ${formatPeso(entry.cents)} ${ENTRY_NOUN[entry.type]}`;
  return `${what} will be deleted. You can’t undo this.`;
}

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
