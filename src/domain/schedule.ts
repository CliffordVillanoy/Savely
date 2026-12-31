import { billDate } from './bill.ts';
import { addMonths, LAST_MONTH, monthOf } from './date.ts';
import { duesIn, type Offset, type Plan } from './dues.ts';

export type Schedule = { next: string; remaining: number; alerts?: Offset[]; preferredDay?: number };

export function firstSchedule(month: string, now: string, due = ''): Schedule {
  if (due >= now) return { next: due, remaining: 1 };
  const preferredDay = Number(now.slice(8));
  const first = month > monthOf(now) ? month : addMonths(monthOf(now),1);
  return { next: billDate(first,preferredDay), preferredDay, remaining: 1 };
}

export const recurring = (plan: Plan) => !plan.standalone && (plan.kind === 'Installment' || !plan.count);
export const totalCount = (plan: Plan) => plan.count + (plan.previous?.length ?? 0);

export function lastPayment({ next, remaining, preferredDay }: Schedule) {
  if (!Number.isInteger(remaining) || remaining < 1 || remaining > 60) return;
  const month = monthOf(next);
  const last = addMonths(month,remaining-1);
  if (addMonths(last,1-remaining) !== month) return;
  return billDate(last,preferredDay ?? Number(next.slice(8)));
}

export function defaultSchedule(date: string, today: string): Schedule {
  const preferredDay = Number(date.slice(8));
  let next = billDate(addMonths(monthOf(date),1), preferredDay);
  if (next <= today) {
    next = billDate(monthOf(today),preferredDay);
    if (next <= today) next = billDate(addMonths(monthOf(today),1),preferredDay);
  }
  return { next, preferredDay, remaining: 12 };
}

export function nextUnpaid(plan: Plan, after: string) {
  if (!recurring(plan) || plan.through) return;
  let month = monthOf(after);
  const end = plan.count ? addMonths(monthOf(plan.first),plan.count-1) : LAST_MONTH;
  while (month <= end) {
    const item = duesIn([plan],month)[0];
    if (item && !item.paid && item.date > after) return item;
    if (month === LAST_MONTH) return;
    month = addMonths(month,1);
  }
}

// Keep the dates and IDs of every earlier occurrence, including unpaid arrears.
export function reschedule(plan: Plan, schedule: Schedule, before: string): Plan {
  const { next, preferredDay, remaining, alerts } = schedule;
  const previous = [...(plan.previous ?? [])];
  for (let month = monthOf(plan.first); month <= monthOf(before); month = addMonths(month,1)) {
    const item = duesIn([plan],month)[0];
    if (!item || item.date >= before) break;
    previous.push(item.date);
    if (month === LAST_MONTH) break;
  }
  if ((previous.length && monthOf(previous.at(-1)!) >= monthOf(next)) ||
      (plan.kind === 'Installment' && !lastPayment(schedule))) throw new Error('Invalid schedule');
  const updated = { ...plan, previous, first: next, preferredDay, alerts,
    count: plan.kind === 'Bill' ? 0 : remaining, standalone: false };
  for (const key of [...Object.keys(plan.paid),...(plan.parts ?? []).map(p => p.month)]) {
    if (duesIn([plan],key)[0]?.date !== duesIn([updated],key)[0]?.date) throw new Error('Paid date would change');
  }
  return updated;
}
