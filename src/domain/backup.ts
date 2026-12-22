import { FIRST_YEAR, fromIsoDate, LAST_YEAR, toIsoDate } from './date.ts';
import type { Entry, NewEntry } from './entry.ts';
import { MAX_GOALS, type Goal, type NewGoal, type NewSaving } from './goal.ts';

/** Everything the user has entered, in the order it was added. */
export type Data = { entries: NewEntry[]; goals: (NewGoal & { savings: NewSaving[] })[] };
export type Backup = Data & { date: string };

const APP = 'savely';
const VERSION = 1; // raise it when the file changes, and keep reading the older ones
const MAX_CENTS = 999_999_999; // what the number pad can type: ₱9,999,999.99
const MAX_LETTERS = 40;

/** The text of a backup file. Ids stay out: a restored entry gets a new one. */
export const packBackup = (entries: readonly Entry[], goals: readonly Goal[], date: string) =>
  JSON.stringify({
    app: APP,
    version: VERSION,
    date,
    entries: entries.map(toEntry),
    goals: goals.map((goal) => ({ ...toGoal(goal), savings: goal.savings.map(toSaving) })),
  });

/** Checks the whole file. Null when anything in it is not what this app writes. */
export function readBackup(text: string): Backup | null {
  try {
    const file = JSON.parse(text);
    const good =
      file.app === APP &&
      file.version === VERSION &&
      isDate(file.date) &&
      file.entries.every(isEntry) &&
      file.goals.length <= MAX_GOALS &&
      file.goals.every(isGoal);
    if (!good) return null;
    return {
      date: file.date,
      entries: file.entries.map(toEntry),
      goals: file.goals.map((goal: Goal) => ({ ...toGoal(goal), savings: goal.savings.map(toSaving) })),
    };
  } catch {
    return null; // not JSON, or a part is missing
  }
}

const toEntry = ({ type, cents, label, date }: NewEntry): NewEntry => ({ type, cents, label, date });
const toGoal = ({ name, price, planned, period }: NewGoal): NewGoal => ({ name, price, planned, period });
const toSaving = ({ cents, date }: NewSaving): NewSaving => ({ cents, date });

const isCents = (value: unknown) => Number.isInteger(value) && Number(value) > 0 && Number(value) <= MAX_CENTS;
const isText = (value: unknown) => typeof value === 'string' && !!value.trim() && value.length <= MAX_LETTERS;

function isDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  // February 30 becomes March 2, so only a real day comes back the same.
  return year >= FIRST_YEAR && year <= LAST_YEAR && toIsoDate(fromIsoDate(value)) === value;
}

const isSaving = (value: NewSaving) => isCents(value.cents) && isDate(value.date);
const isEntry = (value: NewEntry) =>
  ['expense', 'savings', 'budget'].includes(value.type) && isSaving(value) && isText(value.label);
const isGoal = (value: Goal) =>
  isText(value.name) &&
  isCents(value.price) &&
  isCents(value.planned) &&
  ['day', 'week', 'month'].includes(value.period) &&
  value.savings.every(isSaving);
