import { billDate } from './bill.ts';
import { addMonths, daysBetween, fromIsoDate, monthOf, toIsoDate } from './date.ts';
import { formatPeso } from './money.ts';

export type Kind = 'Bill' | 'Installment';
export const offsets = [3, 1, 0] as const;
export type Offset = typeof offsets[number];
export type Part = { entryId: number; month: string; cents: number; date: string; origin: 'wallet'|'dues' };
export type Plan = {
  parts?: Part[];
  legacyReminder?: boolean;
  id: number;
  kind: Kind;
  name: string;
  cents: number;
  first: string;
  count: number; // zero repeats monthly without an end date
  alerts?: Offset[];
  standalone?: boolean;
  previous?: string[]; // occurrences retained before the current monthly rule
  through?: string; // stop future unpaid dates without losing early payments
  preferredDay?: number; // e.g. the 31st when the next date is in February
  links?: Record<string, { entryId: number; origin: 'wallet' | 'dues'; cents: number }>;
  paid: Record<string, string>; // scheduled month -> actual payment date
};
export type Due = { plan: Plan; date: string; number: number; paid?: string };

export function remaining(plan: Plan, month: string) {
  if (plan.paid[month]) return 0;
  const paid = plan.parts?.reduce((sum,p) => sum + (p.month === month ? p.cents : 0),0) ?? 0;
  return Math.max(0,plan.cents-paid);
}

export function dueAmount(item: Due) {
  const key = monthOf(item.date);
  return item.paid ? item.plan.links?.[key]?.cents ?? item.plan.cents : remaining(item.plan,key);
}

export function duesIn(plans: Plan[], month: string): Due[] {
  const [year, m] = month.split('-').map(Number);
  const dues: Due[] = [];
  for (const plan of plans) {
    const [y, start, day] = plan.first.split('-').map(Number);
    const number = (year - y) * 12 + m - start + 1;
    const previous = plan.previous ?? [];
    const prior = number < 1 ? previous.findIndex(d => monthOf(d) === month) : -1;
    if (prior < 0 && (number < 1 || (plan.count && number > plan.count))) continue;
    const date = previous[prior] ?? billDate(month, plan.preferredDay ?? day);
    const paid = plan.paid[month];
    if (plan.through && date > plan.through && !paid && !plan.parts?.some(p => p.month === month)) continue;
    dues.push({ plan, number: prior < 0 ? previous.length + number : prior + 1, date, paid });
  }
  return dues.sort((a,b) => a.date.localeCompare(b.date));
}

export function payment(plan: Plan, month: string, date?: string): Plan {
  const paid = { ...plan.paid };
  if (date) paid[month] = date;
  else delete paid[month];
  return { ...plan, paid };
}

export const timing = (days: Offset[]) => {
  const before = [days.includes(3) && '3 days', days.includes(1) && '1 day'].filter(Boolean).join(' and ');
  return [before && before + ' before', days.includes(0) && 'On the due date'].filter(Boolean).join(' · ') || 'Off';
};

export function message(items: Due[], offset: Offset, secret: boolean) {
  const title = offset === 3 ? 'Due in 3 days' : offset === 1 ? 'Due tomorrow' : 'Due today';
  const { name, kind } = items[0].plan;
  const cents = dueAmount(items[0]);
  const count = items.length + (items.length === 1 ? ' payment' : ' payments');
  const suffix = kind.toLowerCase();
  const label = name.toLowerCase().endsWith(suffix) ? name : name + ' ' + suffix;
  const body = secret ? count + ' · Tap to review' : items.length === 1
    ? label + ' · ' + formatPeso(cents)
    : count + ' · ' + formatPeso(items.reduce((sum, item) => sum + dueAmount(item), 0)) + ' total';
  return { title, body };
}

export function dueReminders(plans: Plan[], defaults: Offset[], secret: boolean, now: Date) {
  const end = new Date(now);
  end.setDate(end.getDate() + 60);
  const first = monthOf(toIsoDate(now));
  const result = [];
  for (const month of new Set([0,1,2,3].map(i => addMonths(first, i)))) {
    const pending = duesIn(plans, month).filter(due => !due.paid);
    for (const offset of offsets) {
      const groups = new Map<string, Due[]>();
      for (const item of pending) {
        if (!(item.plan.alerts ?? defaults).includes(offset)) continue;
        const list = groups.get(item.date) ?? [];
        list.push(item);
        groups.set(item.date, list);
      }
      for (const [date, items] of groups) {
        const at = fromIsoDate(date);
        at.setDate(at.getDate() - offset);
        at.setHours(8, 0, 0, 0);
        if (at <= now || at > end) continue;
        result.push({ at, ...message(items, offset, secret), data: { due: date, plan: items.length === 1 ? items[0].plan.id : 0 } });
      }
    }
  }
  return result.sort((a,b) => +a.at - +b.at);
}

/** Paid entries use the receipt date even when recorded days later. */
export function paymentTiming(due: string, asOf: string, paid: boolean) {
  const days = daysBetween(due, asOf);
  if (days < 0) return;
  const duration = days === 1 ? '1 day' : days + ' days';
  if (paid) return {
    late: days > 0,
    title: days ? 'Paid ' + duration + ' after the due date.' : 'Paid on the due date.',
  };
  return {
    late: days > 0,
    title: days ? 'Overdue · ' + duration : 'Due today',
    detail: !days ? 'Payment is due today.' : days === 1 ? 'This payment was due yesterday.' :
      'This payment was due ' + duration + ' ago.',
  };
}
