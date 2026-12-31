import { billDate } from './bill.ts';
import { addMonths, daysBetween, fromIsoDate, monthOf, toIsoDate } from './date.ts';

export const frequencies = ['Twice a month','Every two weeks','Weekly','Monthly','Custom dates','No fixed payday'] as const;
export type Frequency = typeof frequencies[number];
export type Payday = { frequency: Frequency; dates: string[]; hidden?: boolean };
export type Preference = Payday | 'skip' | undefined;

export function shift(date: string, days: number) {
  const d = fromIsoDate(date);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function nextPayday({ frequency, dates }: Payday, now: string): string | undefined {
  if (frequency === 'No fixed payday') return;
  if (frequency === 'Custom dates') return dates.filter(date => date >= now).sort()[0];
  const anchor = dates[0];
  if (frequency === 'Weekly' || frequency === 'Every two weeks') {
    const step = frequency === 'Weekly' ? 7 : 14;
    const jumps = Math.ceil(daysBetween(anchor,now) / step);
    return shift(anchor, step * (step === 14 ? Math.max(0,jumps) : jumps));
  }
  const month = monthOf(now);
  return [month, addMonths(month,1)].flatMap(m => dates.map(date => billDate(m,Number(date.slice(8)))))
    .filter(date => date >= now).sort()[0];
}

export function period(pay: Payday, now: string) {
  const next = nextPayday(pay,now);
  const end = pay.frequency === 'No fixed payday' ? billDate(monthOf(now),31) : next && shift(next,-1);
  return { next, end, days:end ? daysBetween(now,end) + 1 : 0 };
}
