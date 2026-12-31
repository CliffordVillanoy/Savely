import { addMonths, LAST_MONTH, monthOf } from './date.ts';
import { duesIn, remaining, type Plan, type Part } from './dues.ts';

export type Slice = { month:string; cents:number };

export function allocatedPlan(plans: Plan[], id: number) {
  return plans.find(plan => plan.parts?.some(p => p.entryId === id));
}

export function releasePayment(plan:Plan,id:number) {
  const current = withParts(plan,(plan.parts ?? []).filter(p => p.entryId !== id));
  const key = Object.keys(plan.links ?? {}).find(k => plan.links![k].entryId === id);
  if (key) {
    current.links = {...plan.links};
    delete current.links[key];
    delete current.paid[key];
  }
  return current;
}

// Recompute completion dates after removing or replacing an entire transaction.
export function withParts(plan:Plan, parts:Part[]): Plan {
  const paid = {...plan.paid};
  for (const p of plan.parts ?? []) delete paid[p.month];
  const updated = {...plan,paid,parts};
  for (const p of parts) {
    if (!remaining(updated,p.month) && (!paid[p.month] || paid[p.month] < p.date)) paid[p.month] = p.date;
  }
  return updated;
}

export function openDates(plan:Plan, through:string) {
  const dates = (plan.previous ?? []).filter(d => !plan.paid[monthOf(d)]);
  let month = monthOf(plan.first);
  const end = plan.count ? addMonths(month,plan.count-1) : addMonths(monthOf(through > plan.first ? through : plan.first),59);
  while (month <= end) {
    const item = duesIn([plan],month)[0];
    if (item && !item.paid) dates.push(item.date);
    if (month === LAST_MONTH) break;
    month = addMonths(month,1);
  }
  return dates;
}

// Only a confirmed selection is written. Never silently discard excess money.
export function distribute(plan:Plan, dates:string[], amount:number) {
  let left = amount;
  const slices:Slice[] = [];
  for (const date of dates) {
    if (left <= 0) break;
    const month = monthOf(date);
    const cents = Math.min(left,remaining(plan,month));
    if (cents) slices.push({month,cents});
    left -= cents;
  }
  return {slices,left};
}

export function partDates(plan:Plan,id:number) {
  return (plan.parts ?? []).filter(p => p.entryId === id).map(p => duesIn([plan],p.month)[0].date);
}
