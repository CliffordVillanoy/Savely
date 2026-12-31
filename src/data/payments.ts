import { monthOf, today } from '../domain/date.ts';
import { duesIn, type Due, type Plan } from '../domain/dues.ts';
import type { Entry, NewEntry } from '../domain/entry.ts';
import { nextUnpaid, recurring, reschedule, type Schedule } from '../domain/schedule.ts';
import { category, linkedDue, matchingSchedule } from '../domain/payments.ts';
import { together, type Database } from './database.ts';
import { readPlans, storePlan } from './dues.ts';
import { readBills } from './bills.ts';
import { deleteEntry, insertEntry, readEntries } from './entries.ts';

type Snapshot = { entries: Entry[]; plans: Plan[] };
type Payment = {
  expense: NewEntry;
  existing?: Entry;
  due?: Due;
  dueDate?: string;
  schedule?: Schedule;
  reuse?: number;
  origin: 'wallet' | 'dues';
};

// A confirmation applies only to the exact balances, candidates and links reviewed.
export function check(db: Database, snapshot: Snapshot) {
  if (JSON.stringify(snapshot.entries) !== JSON.stringify(readEntries(db)) ||
      JSON.stringify(snapshot.plans) !== JSON.stringify(readPlans(db))) {
    throw new Error('Payment records changed. Review again.');
  }
}

export function recordPayment(db: Database, snapshot: Snapshot, { expense, existing, due, dueDate, schedule, reuse, origin }: Payment) {
  return together(db, () => {
    check(db, snapshot);
    const row = existing ? snapshot.entries.find(e => e.id === existing.id) : expense;
    if (!row || row.type !== 'expense' || (existing && ((!due && !schedule) || origin !== 'wallet' || row.cents !== expense.cents))) throw new Error('Invalid payment');
    const date = due?.date ?? (dueDate || row.date);
    const key = monthOf(date);
    if (schedule && (schedule.next <= today() || ((!due || !recurring(due.plan)) && monthOf(schedule.next) <= key))) throw new Error('Choose a future month');
    const match = schedule && matchingSchedule(snapshot.plans,expense,schedule.next);
    if (schedule && snapshot.entries.some(e => e.billId && e.billId !== existing?.billId && e.cents === row.cents &&
      e.label.trim().toLowerCase() === expense.label.trim().toLowerCase())) throw new Error('Review automatic bill');
    if (match && match.id !== due?.plan.id && match.id !== reuse) throw new Error('Schedule exists');
    let planId: number;
    if (reuse) {
      if (!match || match.id !== reuse || due || match.paid[key] || key >= monthOf(match.first) ||
          match.previous?.some(d => monthOf(d) >= key)) throw new Error('Check existing schedule');
      planId = storePlan(db,{...match,previous:[...(match.previous ?? []),date]});
    } else if (due) {
      const current = duesIn(snapshot.plans, key).find(d => d.plan.id === due.plan.id && d.date === date);
      if (!current || current.paid || current.plan.parts?.some(p => p.month === key) || current.plan.cents !== row.cents ||
          (!existing && category(current.plan) !== row.icon)) throw new Error('Check this payment');
      planId = current.plan.id;
      if (schedule && !recurring(current.plan)) {
        storePlan(db, reschedule(current.plan,schedule,schedule.next));
      }
    } else {
      if (origin !== 'wallet' || (expense.icon !== 'Bills' && expense.icon !== 'Installments')) throw new Error('Missing schedule');
      const single: Plan = { id: 0, name: row.label, kind: expense.icon === 'Bills' ? 'Bill' : 'Installment',
        first: date, count: 1, cents: row.cents, standalone: true, paid: {}, alerts: [] };
      planId = storePlan(db, schedule ? reschedule(single,schedule,schedule.next) : single);
    }
    if (existing) prepareExpense(db,snapshot.plans,existing);
    const entryId = existing?.id ?? insertEntry(db, row);
    db.runSync('INSERT INTO payments (plan_id, month, entry_id, origin) VALUES (?, ?, ?, ?)', planId, key, entryId, origin);
    return { planId, entryId, date };
  });
}

function sameSchedule(plan: Plan, other: Plan, next: string) {
  return plan.id !== other.id && !plan.standalone && !plan.through && plan.kind === other.kind &&
    plan.name.trim().toLowerCase() === other.name.trim().toLowerCase() && plan.cents === other.cents &&
    !!duesIn([plan],monthOf(next))[0];
}

function prepareExpense(db: Database, plans: Plan[], existing: Entry) {
  const old = linkedDue(plans,existing.id);
  if (old && !old.plan.standalone) throw new Error('Already recorded');
  if (old) db.runSync('DELETE FROM dues WHERE id = ?', old.plan.id);
  // Stop only the replaced auto-post rule. Its old expenses stay in Wallet.
  if (existing.billId) db.runSync('DELETE FROM bills WHERE id = ?',existing.billId);
}

export function changePayment(db: Database, snapshot: Snapshot, item: Due, replacement: Entry) {
  together(db, () => {
    check(db,snapshot);
    const key = monthOf(item.date);
    const current = snapshot.plans.find(p => p.id === item.plan.id);
    const link = current?.links?.[key];
    const row = snapshot.entries.find(e => e.id === replacement.id);
    if (!current || current.standalone || !link || link.entryId !== item.plan.links?.[key]?.entryId ||
        !row || row.type !== 'expense' || row.cents !== current.cents || row.id === link.entryId ||
        row.date > today()) throw new Error('Check payment');
    prepareExpense(db,snapshot.plans,row);
    db.runSync("UPDATE payments SET entry_id = ?, origin = 'wallet' WHERE plan_id = ? AND month = ?",
      row.id,current.id,key);
  });
}

export function newSchedule(db: Database, plan: Plan) {
  return together(db, () => {
    if (readBills(db).some(b => b.cents === plan.cents && b.label.trim().toLowerCase() === plan.name.trim().toLowerCase())) {
      throw new Error('Monthly expense already exists');
    }
    const duplicate = readPlans(db).find(p =>
      p.kind === plan.kind && p.cents === plan.cents && p.name.trim().toLowerCase() === plan.name.trim().toLowerCase() &&
      (duesIn([p],monthOf(plan.first))[0]?.date === plan.first || duesIn([plan],monthOf(p.first))[0]?.date === p.first));
    if (duplicate) throw new Error('Schedule already exists');
    return storePlan(db,plan);
  });
}

export function updateSchedule(db: Database, snapshot: Snapshot, plan: Plan, schedule?: Schedule) {
  together(db, () => {
    check(db,snapshot);
    const current = snapshot.plans.find(p => p.id === plan.id);
    if (!current || !recurring(current) || current.through) throw new Error('Schedule changed');
    if (!schedule) return storePlan(db,{ ...current, through: today() });
    const upcoming = nextUnpaid(current,today());
    if (!upcoming || schedule.next <= today() || snapshot.plans.some(p => sameSchedule(p,current,schedule.next))) {
      throw new Error('Check next due date');
    }
    return storePlan(db,reschedule({...current,name:plan.name},schedule,upcoming.date));
  });
}

export function reversePayment(db: Database, snapshot: Snapshot, item: Due, removeStandalone = false) {
  together(db, () => {
    check(db, snapshot);
    const key = monthOf(item.date);
    const plan = snapshot.plans.find(p => p.id === item.plan.id);
    const link = plan?.links?.[key];
    if (!plan || !link || link.entryId !== item.plan.links?.[key]?.entryId) throw new Error('Payment changed');
    db.runSync('DELETE FROM payments WHERE plan_id = ? AND month = ?', plan.id, key);
    if (plan.standalone) db.runSync('DELETE FROM dues WHERE id = ?', plan.id);
    if (link.origin === 'dues' || (removeStandalone && plan.standalone)) deleteEntry(db, link.entryId);
  });
}
