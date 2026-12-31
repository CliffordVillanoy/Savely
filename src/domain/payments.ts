import { addMonths, daysBetween, monthName, monthOf, shortDate } from './date.ts';
import { recurring } from './schedule.ts';
import { openDates } from './allocation.ts';
import { dueAmount, duesIn, type Due, type Plan } from './dues.ts';
import type { Entry, NewEntry } from './entry.ts';

export const category = (plan: Plan): 'Bills'|'Installments' => plan.kind === 'Bill' ? 'Bills' : 'Installments';

export function paymentDates(paid: string, due: string) {
  const label = 'Paid ' + shortDate(paid).split(',')[0];
  return monthOf(paid) === monthOf(due) ? label : label + ' · Due ' + shortDate(due).split(',')[0];
}

export function walletNotice(paid: string, due: string) {
  if (!due || monthOf(paid) === monthOf(due)) return;
  return 'This payment will appear in your ' + monthName(monthOf(paid)).split(' ')[0] + ' Wallet.';
}
const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const days = (a: string, b: string) => Math.abs(daysBetween(a, b));

export function linkedDue(plans: Plan[], id: number) {
  for (const plan of plans) {
    const part = plan.parts?.find(p => p.entryId === id);
    if (part) return duesIn([plan],part.month)[0];
    const key = Object.keys(plan.links ?? {}).find(k => plan.links![k].entryId === id);
    if (key) return duesIn([plan], key)[0];
  }
}

export function walletMatches(plans: Plan[], entry: NewEntry, dueDate = '') {
  const month = monthOf(dueDate || entry.date);
  const months = new Set([month, addMonths(month,-1), addMonths(month,1)]);
  // Include actual payment days even for payments made well ahead of schedule.
  for (const p of plans) for (const [key, date] of Object.entries(p.paid)) {
    if (date === entry.date) months.add(key);
  }
  const distance = (d: Due) => days(d.date, dueDate || entry.date);
  const sameName = (d: Due) => normalize(d.plan.name) === normalize(entry.label);
  for (const plan of plans) {
    if (plan.standalone || category(plan) !== entry.icon || normalize(plan.name) !== normalize(entry.label)) continue;
    const first = openDates(plan,entry.date)[0];
    if (first) months.add(monthOf(first));
  }
  return [...months].flatMap(m => duesIn(plans,m)).filter(d => {
    if (category(d.plan) !== entry.icon) return false;
    const amount = dueAmount(d);
    if (d.paid && d.paid !== entry.date && d.date !== dueDate && distance(d) > 7) return false;
    return (!d.paid && (sameName(d) || d.date === dueDate)) ||
      (sameName(d) && (distance(d) <= 35 || d.paid === entry.date)) ||
      (amount === entry.cents && (distance(d) <= 7 || d.paid === entry.date));
  }).sort((a,b) => Number(b.date === dueDate) - Number(a.date === dueDate) ||
    Number(sameName(b)) - Number(sameName(a)) || Number(b.paid === entry.date) - Number(a.paid === entry.date) ||
    (!dueDate && !a.paid && !b.paid && sameName(a) && sameName(b) ? a.date.localeCompare(b.date) : distance(a) - distance(b)));
}

export function expenseChoices(plans: Plan[], entries: Entry[], due: Due, today: string) {
  const taken = new Set(plans.filter(p => !p.standalone).flatMap(p => Object.values(p.links ?? {}).map(l => l.entryId)));
  for (const plan of plans) for (const p of plan.parts ?? []) taken.add(p.entryId);
  const available = entries.filter(e => e.type === 'expense' && !taken.has(e.id) && e.date <= today &&
    (!due.paid || e.cents === due.plan.cents))
    .sort((a,b) => days(a.date,due.date) - days(b.date,due.date));
  const sameName = (e: Entry) => normalize(e.label) === normalize(due.plan.name);
  const matches = available.filter(e => days(e.date,due.date) <= 35 &&
    (sameName(e) || (e.cents === due.plan.cents && (e.icon === category(due.plan) || !e.icon || e.billId))))
    .sort((a,b) => Number(sameName(b)) - Number(sameName(a)) ||
      Number(b.cents === due.plan.cents) - Number(a.cents === due.plan.cents));
  return { available, matches };
}

export function matchingSchedule(plans: Plan[], expense: NewEntry, next: string) {
  return plans.find(p => recurring(p) && !p.through && category(p) === expense.icon &&
    p.cents === expense.cents && normalize(p.name) === normalize(expense.label) &&
    duesIn([p],monthOf(next)).length > 0);
}
