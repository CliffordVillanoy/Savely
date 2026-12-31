import { addMonths, monthOf } from './date.ts';
import { dueAmount, duesIn, type Due, type Plan } from './dues.ts';
import type { NewEntry } from './entry.ts';
import { period, type Payday } from './payday.ts';
import { walletMonth } from './wallet.ts';

export function outstanding(plans: Plan[], end: string) {
  const items: Due[] = [];
  for (const plan of plans) {
    if (plan.standalone) continue;
    const last = monthOf(end);
    for (const date of plan.previous ?? []) {
      if (date <= end && !plan.paid[monthOf(date)]) items.push(...duesIn([plan],monthOf(date)));
    }
    let month = monthOf(plan.first);
    for (let i = 0; month <= last && (!plan.count || i < plan.count); i++) {
      const [due] = duesIn([plan],month);
      if (due && due.date <= end && !due.paid) items.push(due);
      const next = addMonths(month,1);
      if (next === month || (plan.through && month >= monthOf(plan.through) && !plan.parts?.some(p => p.month > month))) break;
      month = next;
    }
  }
  return items.sort((a,b) => a.date.localeCompare(b.date));
}

export function forecast(entries: NewEntry[], plans: Plan[], pay: Payday, now: string) {
  const { next, days, end } = period(pay,now);
  const { extra, overspent } = walletMonth(entries.filter(e => e.type !== 'budget' || e.date <= now),monthOf(now));
  const balance = extra + overspent;
  const items = days && end ? outstanding(plans,end) : [];
  const unpaid = items.reduce((total,d) => total + dueAmount(d),0);
  const left = balance - unpaid;
  const daily = days ? Math.floor(Math.max(left,0) / days) : 0;
  return { next, days, end, balance, items, unpaid, left, daily };
}
