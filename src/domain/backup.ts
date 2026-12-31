import { duesIn, offsets, type Plan } from './dues.ts';
import type { Bill, NewBill } from './bill.ts';
import { FIRST_YEAR, isRealDate, LAST_YEAR } from './date.ts';
import { EXPENSE_ICONS, type Entry, type NewEntry } from './entry.ts';
import { GOAL_ICONS, MAX_GOALS, type Goal, type NewGoal, type NewSaving, type Saving } from './goal.ts';

/** `bill` is a place in the list of bills. */
type DataEntry = NewEntry & { bill?: number };
/** `entry` is a place in the list of entries: the money was moved from Extra. */
type DataSaving = NewSaving & { entry?: number };
type DataGoal = NewGoal & { savings: DataSaving[] };
/** Everything the user has entered, in the order it was added. */
export type Data = { plans?: Omit<Plan, "id">[]; bills: NewBill[]; entries: DataEntry[]; goals: DataGoal[] };
export type Backup = Data & { date: string };

const APP = 'savely';
const VERSION = 7; // raise it when the file changes, and keep reading the older ones
export const MAX_CENTS = 999_999_999; // what the number pad can type: ₱9,999,999.99
export const MAX_LETTERS = 40;

type Stored = { plans?: readonly Plan[]; bills: readonly Bill[]; entries: readonly Entry[]; goals: readonly Goal[] };

/** The text of a backup file. Ids stay out: a restored entry gets a new one. Links become places in the lists. */
export function packBackup({ plans, bills, entries, goals }: Stored, date: string) {
  const billAt = new Map(bills.map(({ id }, i) => [id, i]));
  const entryAt = new Map(entries.map(({ id }, i) => [id, i]));
  return JSON.stringify({
    app: APP,
    version: plans?.some(p => p.parts?.length) ? 8 : plans ? VERSION : 5,
    plans: plans?.map(({ id: _, links, parts, ...plan }) => ({
      ...plan,
      parts: parts?.map(p => ({...p,entryId:entryAt.get(p.entryId)})),
      links: Object.fromEntries(Object.entries(links ?? {}).map(([key, link]) =>
        [key, { ...link, entryId: entryAt.get(link.entryId) }])),
    })),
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
      [1, 2, 3, 4, 5, 6, VERSION, 8].includes(file.version) &&
      isDate(file.date) &&
      file.entries.every(isEntry) &&
      file.goals.length <= MAX_GOALS &&
      file.goals.every(isGoal);
    if (!good) return null;
    const entries: DataEntry[] = file.entries.map(toEntry);
    const goals: DataGoal[] = file.goals.map(toGoal);
    if (file.version === 1) return { date: file.date, bills: [], entries: entries.map(unlinked), goals: goals.map(allUnlinked) };
    if (!file.bills.every(isBill) || !linksFit(file.bills, entries, goals)) return null;
    const data = { date: file.date, bills: file.bills.map(toBill), entries, goals };
    if (file.version < 6) return data;
    if (!validPlans(file.plans, entries) || (file.version < 8 && file.plans.some((p:Plan) => p.parts))) return null;
    return { ...data, plans: file.plans };
  } catch {
    return null; // not JSON, or a part is missing
  }
}

const toBill = ({ label, cents, day, filled, icon }: NewBill): NewBill => ({ label, cents, day, filled, ...(icon && { icon }) });
const toEntry = ({ type, cents, label, date, bill, icon }: DataEntry): DataEntry => ({
  type, cents, label, date, ...(bill !== undefined && { bill }), ...(icon && { icon }),
});
const toSaving = ({ cents, date, entry }: DataSaving): DataSaving =>
  entry === undefined ? { cents, date } : { cents, date, entry };
const toGoal = ({ name, icon, price, planned, period, due, savings }: DataGoal): DataGoal => ({
  name,
  ...(icon && { icon }),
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
  (value.icon === undefined || (value.type === 'expense' && !!value.icon && EXPENSE_ICONS.includes(value.icon))) &&
  ['expense', 'savings', 'budget'].includes(value.type) && isSaving(value) && isText(value.label);
const isBill = (value: NewBill) =>
  (value.icon === undefined || (!!value.icon && EXPENSE_ICONS.includes(value.icon))) &&
  isCents(value.cents) &&
  isText(value.label) &&
  Number.isInteger(value.day) &&
  value.day >= 1 &&
  value.day <= 31 &&
  isDate(`${value.filled}-01`);
const isGoal = (value: Goal) =>
  isText(value.name) &&
  (value.icon === undefined || GOAL_ICONS.includes(value.icon)) &&
  isCents(value.price) &&
  isCents(value.planned) &&
  ['day', 'week', 'month'].includes(value.period) &&
  (value.due === undefined || isDate(value.due)) &&
  value.savings.every(isSaving);

function validPlans(plans: Plan[], entries: DataEntry[]) {
  const used = new Set<number>();
  return Array.isArray(plans) && plans.every(p => {
    if (!isText(p.name) || !isDate(p.first) || !isCents(p.cents) ||
        !Number.isInteger(p.count) || (p.kind === 'Bill' ? ![0,1].includes(p.count) :
          p.kind !== 'Installment' || p.count < 1 || p.count > 60) ||
        (p.alerts !== undefined && (!Array.isArray(p.alerts) || !p.alerts.every(a => offsets.includes(a)))) ||
        (p.standalone !== undefined && typeof p.standalone !== 'boolean') ||
        !p.links || typeof p.links !== 'object' || Array.isArray(p.links) ||
        !p.paid || typeof p.paid !== 'object' || Array.isArray(p.paid)) return false;
    if (p.through !== undefined && !isDate(p.through)) return false;
    if (p.legacyReminder !== undefined && typeof p.legacyReminder !== 'boolean') return false;
    if (p.preferredDay !== undefined && (!Number.isInteger(p.preferredDay) || p.preferredDay < 1 ||
      p.preferredDay > 31 || duesIn([{...p,through:undefined,previous:[]}],p.first.slice(0,7))[0]?.date !== p.first)) return false;
    if (p.previous !== undefined && (!Array.isArray(p.previous) || p.previous.some((date,i,list) =>
      !isDate(date) || date.slice(0,7) >= (list[i+1] ?? p.first).slice(0,7)))) return false;
    if (p.standalone && (p.count !== 1 || Object.keys(p.links).length !== 1)) return false;
    if (p.parts !== undefined) {
      if (p.standalone || !Array.isArray(p.parts) || !p.parts.length) return false;
      const sums = new Map<number,number>();
      const totals = new Map<string,{sum:number; last:string}>();
      const keys = new Set<string>();
      const origins = new Map<number,string>();
      for (const part of p.parts) {
        const {month,entryId,cents,date,origin} = part;
        const key = month + '/' + entryId;
        const entry = entries[entryId];
        if (!isDate(month+'-01') || typeof month !== 'string' || !Number.isInteger(entryId) ||
            !isCents(cents) || !['wallet','dues'].includes(origin) || used.has(entryId) || keys.has(key) ||
            (origins.has(entryId) && origins.get(entryId) !== origin) || entry?.type !== 'expense' ||
            entry.date !== date || entry.bill !== undefined || p.links[month] || !duesIn([p],month).length) return false;
        keys.add(key);
        origins.set(entryId,origin);
        sums.set(entryId,(sums.get(entryId) ?? 0)+cents);
        const {sum,last} = totals.get(month) ?? {sum:0,last:''};
        totals.set(month,{sum:sum+cents,last:last > date ? last : date});
      }
      for (const [id,sum] of sums) {
        if (entries[id].cents !== sum) return false;
        used.add(id);
      }
      for (const [month,{sum,last}] of totals) {
        if (sum > p.cents || p.paid[month] !== (sum === p.cents ? last : undefined)) return false;
      }
    }
    if (!Object.entries(p.paid).every(([key,date]) =>
      isDate(key + '-01') && isDate(date) && duesIn([p],key).length === 1)) return false;
    return Object.entries(p.links).every(([key,link]) => {
      const e = entries[link.entryId];
      if (!Number.isInteger(link.entryId) || used.has(link.entryId) || e?.type !== 'expense' ||
          e.bill !== undefined || e.cents !== link.cents || e.date !== p.paid[key] ||
          !['wallet','dues'].includes(link.origin) || (p.standalone && link.origin !== 'wallet')) return false;
      used.add(link.entryId);
      return true;
    });
  });
}
