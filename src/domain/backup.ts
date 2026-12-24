import type { Bill, NewBill } from './bill.ts';
import { FIRST_YEAR, isRealDate, LAST_YEAR } from './date.ts';
import type { Entry, NewEntry } from './entry.ts';
import { MAX_GOALS, type Goal, type NewGoal, type NewSaving, type Saving } from './goal.ts';

/** `bill` is a place in the list of bills. */
type DataEntry = NewEntry & { bill?: number };
/** `entry` is a place in the list of entries: the money was moved from Extra. */
type DataSaving = NewSaving & { entry?: number };
type DataGoal = NewGoal & { savings: DataSaving[] };
/** Everything the user has entered, in the order it was added. */
export type Data = { bills: NewBill[]; entries: DataEntry[]; goals: DataGoal[] };
export type Backup = Data & { date: string };

const APP = 'savely';
const VERSION = 3; // raise it when the file changes, and keep reading the older ones
export const MAX_CENTS = 999_999_999; // what the number pad can type: ₱9,999,999.99
export const MAX_LETTERS = 40;

type Stored = { bills: readonly Bill[]; entries: readonly Entry[]; goals: readonly Goal[] };

/** The text of a backup file. Ids stay out: a restored entry gets a new one. Links become places in the lists. */
export function packBackup({ bills, entries, goals }: Stored, date: string) {
  const billAt = new Map(bills.map(({ id }, i) => [id, i]));
  const entryAt = new Map(entries.map(({ id }, i) => [id, i]));
  return JSON.stringify({
    app: APP,
    version: VERSION,
    date,
    bills: bills.map(toBill),
    entries: entries.map((entry) => toEntry({ ...entry, bill: billAt.get(entry.billId ?? -1) })),
    goals: goals.map((goal) =>
      toGoal({
        ...goal,
        savings: goal.savings.map((saving: Saving) => ({ ...saving, entry: entryAt.get(saving.entryId ?? -1) })),
      }),
    ),
  });
}

/** Checks the whole file. Null when anything in it is not what this app writes. */
export function readBackup(text: string): Backup | null {
  try {
    const file = JSON.parse(text);
    const good =
      file.app === APP &&
      [1, 2, VERSION].includes(file.version) &&
      isDate(file.date) &&
      file.entries.every(isEntry) &&
      file.goals.length <= MAX_GOALS &&
      file.goals.every(isGoal);
    if (!good) return null;
    const entries: DataEntry[] = file.entries.map(toEntry);
    const goals: DataGoal[] = file.goals.map(toGoal);
    if (file.version === 1) return { date: file.date, bills: [], entries: entries.map(unlinked), goals: goals.map(allUnlinked) };
    if (!file.bills.every(isBill) || !linksFit(file.bills, entries, goals)) return null;
    return { date: file.date, bills: file.bills.map(toBill), entries, goals };
  } catch {
    return null; // not JSON, or a part is missing
  }
}

const toBill = ({ label, cents, day, filled }: NewBill): NewBill => ({ label, cents, day, filled });
const toEntry = ({ type, cents, label, date, bill }: DataEntry): DataEntry =>
  bill === undefined ? { type, cents, label, date } : { type, cents, label, date, bill };
const toSaving = ({ cents, date, entry }: DataSaving): DataSaving =>
  entry === undefined ? { cents, date } : { cents, date, entry };
const toGoal = ({ name, price, planned, period, due, savings }: DataGoal): DataGoal => ({
  name,
  price,
  planned,
  period,
  ...(due && { due }),
  savings: savings.map(toSaving),
});

// Version 1 knew no links.
const unlinked = ({ bill: _, ...entry }: DataEntry): DataEntry => entry;
const allUnlinked = (goal: DataGoal): DataGoal => ({ ...goal, savings: goal.savings.map(({ cents, date }) => ({ cents, date })) });

/** Every link points to the right kind of record, and no entry belongs to two savings. */
function linksFit(bills: NewBill[], entries: DataEntry[], goals: DataGoal[]) {
  const moved = goals.flatMap(({ savings }) => savings).filter(({ entry }) => entry !== undefined);
  return (
    entries.every(({ type, bill }) => bill === undefined || (type === 'expense' && Number.isInteger(bill) && !!bills[bill])) &&
    new Set(moved.map(({ entry }) => entry)).size === moved.length &&
    moved.every(({ cents, date, entry }) => {
      const twin = Number.isInteger(entry) ? entries[entry!] : undefined;
      return twin?.type === 'savings' && twin.cents === cents && twin.date === date;
    })
  );
}

const isCents = (value: unknown) => Number.isInteger(value) && Number(value) > 0 && Number(value) <= MAX_CENTS;
const isText = (value: unknown) => typeof value === 'string' && !!value.trim() && value.length <= MAX_LETTERS;

function isDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  return year >= FIRST_YEAR && year <= LAST_YEAR && isRealDate(value);
}

const isSaving = (value: NewSaving) => isCents(value.cents) && isDate(value.date);
const isEntry = (value: NewEntry) =>
  ['expense', 'savings', 'budget'].includes(value.type) && isSaving(value) && isText(value.label);
const isBill = (value: NewBill) =>
  isCents(value.cents) &&
  isText(value.label) &&
  Number.isInteger(value.day) &&
  value.day >= 1 &&
  value.day <= 31 &&
  isDate(`${value.filled}-01`);
const isGoal = (value: Goal) =>
  isText(value.name) &&
  isCents(value.price) &&
  isCents(value.planned) &&
  ['day', 'week', 'month'].includes(value.period) &&
  (value.due === undefined || isDate(value.due)) &&
  value.savings.every(isSaving);
