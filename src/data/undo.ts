import { fullDate, isRealDate, LAST_MONTH, monthOf, today } from '../domain/date.ts';
import { MAX_CENTS, MAX_LETTERS } from '../domain/backup.ts';
import { defaultSchedule, lastPayment, type Schedule } from '../domain/schedule.ts';
import { duesIn, remaining, type Due, type Part, type Plan } from '../domain/dues.ts';
import type { Entry, NewEntry } from '../domain/entry.ts';
import { category, linkedDue } from '../domain/payments.ts';
import { readBills } from './bills.ts';
import { together, type Database } from './database.ts';
import { readPlans, storePlan } from './dues.ts';
import { deleteEntry, insertEntry, updateEntry } from './entries.ts';
import { check, newSchedule, recordPayment, reversePayment } from './payments.ts';
import { releasePayment, type Slice } from '../domain/allocation.ts';
import { readSettings, saveSetting } from './settings.ts';

export type Undo = { message: string; result: string; restore: () => void };

// Check writes on this connection and commits on other connections before applying any inverse.
const revision = (db: Database) => JSON.stringify(db.getAllSync('SELECT total_changes(), data_version FROM pragma_data_version'));
function reversible(db: Database, message: string, result: string, restore: () => void): Undo {
  const after = revision(db);
  return { message, result, restore: () => together(db, () => {
    if (revision(db) !== after) throw new Error('Data changed');
    restore();
  }) };
}

export function setPayday(db: Database, value: string, message: string) {
  const previous = readSettings(db).payday;
  saveSetting(db,'payday',value);
  return reversible(db,message,'Previous payday settings restored', () => {
    if (previous === undefined) db.runSync("DELETE FROM settings WHERE name='payday'");
    else saveSetting(db,'payday',previous);
  });
}

export const added = (db: Database, id: number, label: string) =>
  reversible(db,label + ' added',label + ' removed',() => deleteEntry(db,id));

export const edited = (db:Database,prior:Entry) =>
  reversible(db,prior.label + ' updated','Changes undone',() => updateEntry(db,prior));

export function recurringExpense(db:Database, row:NewEntry, prior?:Entry) {
  const {next,preferredDay} = defaultSchedule(row.date,today());
  const {id,planId} = together(db,() => {
    if (row.type !== 'expense' || next <= row.date || next <= today() ||
        readPlans(db).some(p => p.cents === row.cents && p.name.toLowerCase() === row.label.toLowerCase() &&
          duesIn([p],monthOf(next)).length)) throw new Error('Review the monthly schedule');
    if (prior) updateEntry(db,{...row,id:prior.id});
    const id = prior?.id ?? insertEntry(db,row);
    const planId = storePlan(db,{id:0,kind:'Bill',name:row.label,cents:row.cents,first:next,preferredDay,count:0,paid:{}});
    return {id,planId};
  });
  return reversible(db,'Expense saved. Future payments are in Dues.','Changes undone',() => {
    db.runSync('DELETE FROM dues WHERE id=?',planId);
    if (prior) updateEntry(db,prior);
    else deleteEntry(db,id);
  });
}

function restoreStandalone(db: Database, { plan, date }: Due) {
  const key = monthOf(date);
  const link = plan.links![key];
  db.runSync("INSERT INTO dues (id,details) VALUES (?,'{}')",plan.id);
  storePlan(db,plan);
  db.runSync('INSERT INTO payments (plan_id,month,entry_id,origin) VALUES (?,?,?,?)',plan.id,key,link.entryId,link.origin);
}

// Scheduled payments have no expense or payment link until explicitly paid.
export function scheduleDue(db: Database, kind: Plan['kind'], name: string, cents: number, schedule: Schedule) {
  const { next: first, remaining: count, preferredDay, alerts } = schedule;
  const day = preferredDay ?? Number(first.slice(8));
  if (!name.trim() || name.length > MAX_LETTERS || !Number.isSafeInteger(cents) || cents < 1 || cents > MAX_CENTS ||
      !isRealDate(first) || first < today() || monthOf(first) > LAST_MONTH ||
      !Number.isInteger(day) || day < 1 || day > 31 || lastPayment({...schedule,remaining:1}) !== first ||
      (kind === 'Bill' ? count !== 0 && count !== 1 : !lastPayment(schedule))) {
    throw new Error('Invalid schedule');
  }
  return addSchedule(db,{ id:0, kind, name:name.trim(), cents, first, count, preferredDay, alerts, paid:{} });
}

export function addSchedule(db: Database, plan: Plan) {
  if (plan.id) throw new Error('Expected a new schedule');
  const id = newSchedule(db,plan);
  const message = 'Scheduled for ' + fullDate(plan.first).split(',')[0] + '. Your balance stays the same.';
  return reversible(db,message,'Schedule removed',() => db.runSync('DELETE FROM dues WHERE id = ?',id));
}

type Snapshot = { plans: Plan[]; entries: Entry[] };
export function removeExpense(db: Database, snapshot: Snapshot, entry: Entry) {
  const old = linkedDue(snapshot.plans,entry.id);
  if (entry.type !== 'expense' || entry.goalId || (old && !old.plan.standalone)) throw new Error('Check expense');
  if (old) reversePayment(db,snapshot,old,true);
  else deleteEntry(db,entry.id);
  return reversible(db,entry.label + ' deleted',entry.label + ' expense restored',() => {
    db.runSync('INSERT INTO entries (id,type,cents,label,date,icon,bill_id) VALUES (?,?,?,?,?,?,?)',
      entry.id,entry.type,entry.cents,entry.label,entry.date,entry.icon ?? null,entry.billId ?? null);
    if (old) restoreStandalone(db,old);
  });
}

export function pay(db: Database, snapshot: Snapshot, payment: Parameters<typeof recordPayment>[2]) {
  const { existing, due, expense } = payment;
  const paidOn = existing?.date ?? expense.date;
  if (!isRealDate(paidOn) || paidOn > today()) throw new Error('Invalid payment date');
  const prior = existing && linkedDue(snapshot.plans,existing.id);
  const bill = existing?.billId && readBills(db).find(b => b.id === existing.billId);
  const { planId, entryId } = recordPayment(db,snapshot,payment);
  const previous = snapshot.plans.find(p => p.id === planId);
  const name = due?.plan.name ?? expense.label;
  return reversible(db,name + (due ? ' marked as paid' : ' added'),due ? name + ' due again' : 'Payment undone',() => {
    db.runSync('DELETE FROM payments WHERE entry_id = ?',entryId);
    if (previous) storePlan(db,previous);
    else db.runSync('DELETE FROM dues WHERE id = ?',planId);
    if (!existing) deleteEntry(db,entryId);
    if (prior) restoreStandalone(db,prior);
    if (bill) {
      db.runSync('INSERT INTO bills (id,label,cents,day,filled,icon) VALUES (?,?,?,?,?,?)',
        bill.id,bill.label,bill.cents,bill.day,bill.filled,bill.icon ?? null);
      for (const row of snapshot.entries) if (row.billId === bill.id)
        db.runSync('UPDATE entries SET bill_id = ? WHERE id = ?',bill.id,row.id);
    }
  });
}

// Every share belongs to one Wallet transaction. Replacing it releases all its old shares first.
export function allocate(db:Database, snapshot:Snapshot, planId:number, payment:{
  cents:number; date:string; slices:Slice[]; editId?:number; existingId?:number; label?:string;
}) {
  const {cents,date,slices,editId,existingId} = payment;
  const plan = snapshot.plans.find(p => p.id === planId);
  const prior = snapshot.entries.find(e => e.id === (editId ?? existingId));
  const old = plan?.parts?.filter(p => p.entryId === editId) ?? [];
  const single = Object.entries(plan?.links ?? {}).find(([,link]) => link.entryId === editId);
  const origin = single?.[1].origin ?? old[0]?.origin ?? (existingId ? 'wallet' : 'dues');
  const remove = !!editId && !slices.length;
  const label = payment.label?.trim() || prior?.label || plan?.name;
  if (!plan || plan.standalone || !label || label.length > MAX_LETTERS ||
      (editId !== undefined && ((!old.length && !single) || !prior || existingId !== undefined)) ||
      (existingId !== undefined && (!prior || prior.billId || linkedDue(snapshot.plans,prior.id))) ||
      (prior && prior.type !== 'expense') ||
      (!remove && (existingId !== undefined && (prior?.cents !== cents || prior.date !== date) ||
        !isRealDate(date) || date > today() || date < '2000-01-01' ||
        !Number.isSafeInteger(cents) || cents < 1 || cents > MAX_CENTS ||
        slices.reduce((sum,p) => sum+p.cents,0) !== cents))) throw new Error('Invalid payment');
  const base = editId ? releasePayment(plan,editId) : plan;
  const seen = new Set<string>();
  for (const {month,cents:amount} of slices) {
    if (!isRealDate(month+'-01') || seen.has(month) || !duesIn([base],month).length ||
        !Number.isSafeInteger(amount) || amount < 1 || amount > remaining(base,month)) throw new Error('Invalid allocation');
    seen.add(month);
  }
  const write = (id:number, rows:Slice[], source:Part['origin']) => {
    for (const row of rows) db.runSync('INSERT INTO allocations(plan_id,month,entry_id,cents,origin) VALUES(?,?,?,?,?)',
      plan.id,row.month,id,row.cents,source);
  };
  const clear = (id:number) => db.runSync('DELETE FROM allocations WHERE entry_id=?',id);
  const id = together(db,() => {
    check(db,snapshot);
    if (editId) clear(editId);
    if (single) db.runSync('DELETE FROM payments WHERE entry_id=?',editId!);
    if (remove && origin === 'dues') deleteEntry(db,editId!);
    const row = {type:'expense' as const,icon:category(plan),label,date,cents};
    const key = prior?.id ?? insertEntry(db,row);
    if (editId && !remove) updateEntry(db,{...row,id:key,icon:prior?.icon});
    write(key,slices,origin);
    return key;
  });
  return reversible(db,remove ? 'Payment reopened' : label + ' payment saved','Payment changes undone',() => {
    clear(id);
    if (!prior) deleteEntry(db,id);
    else if (editId) {
      if (origin === 'dues' && remove) db.runSync('INSERT INTO entries(id,type,icon,label,date,cents) VALUES(?,?,?,?,?,?)',
        prior.id,prior.type,prior.icon ?? null,prior.label,prior.date,prior.cents);
      else if (!remove) updateEntry(db,prior);
      if (single) db.runSync('INSERT INTO payments(plan_id,month,entry_id,origin) VALUES(?,?,?,?)',planId,single[0],id,origin);
      write(id,old,origin);
    }
  });
}
