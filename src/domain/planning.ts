import { daysBetween, monthOf } from './date.ts';
import type { Entry, NewEntry } from './entry.ts';
import type { Plan } from './dues.ts';
import { forecast } from './forecast.ts';
import { shift, type Preference, type Payday } from './payday.ts';
import { walletMonth } from './wallet.ts';
import { MAX_CENTS } from './backup.ts';

export function savingsGap(month: ReturnType<typeof walletMonth>) {
  return Math.max(0,month.savings-Math.max(0,month.total-month.expenses));
}

export function balances(entries:NewEntry[],plans:Plan[],pay:Preference,day:string,month=monthOf(day)) {
  const totals = walletMonth(entries,month);
  const view = pay && pay !== 'skip' && !pay.hidden && month === monthOf(day) ? forecast(entries,plans,pay,day) : undefined;
  return {available:totals.extra+totals.overspent,gap:savingsGap(totals),view:view?.days ? view : undefined};
}

// Use completed calendar days only. Bills and installments are already reserved.
export function savingsEstimate(entries:Entry[],plans:Plan[],pay:Preference,day:string,buffer:number) {
  const period:Payday = pay && pay !== 'skip' && !pay.hidden ? pay : {frequency:'No fixed payday',dates:[]};
  const info = forecast(entries,plans,period,day);
  const start = shift(day,-30);
  const linked = new Set(plans.flatMap(p => [
    ...Object.values(p.links ?? {}).map(l => l.entryId),...(p.parts ?? []).map(part => part.entryId),
  ]));
  const costs = entries.filter(e => e.type === 'expense' && e.date < day && e.date >= start &&
    !linked.has(e.id) && !e.billId && e.icon !== 'Bills' && e.icon !== 'Installments');
  const earliest = entries.reduce((first,e) => e.date < first ? e.date : first,day);
  const history = Math.min(30,daysBetween(earliest,day));
  if (!info.days || history < 14 || new Set(costs.map(e => e.date)).size < 3) return;
  const living = Math.ceil(costs.reduce((sum,e) => sum+e.cents,0)*info.days/history);
  const available = walletMonth(entries,monthOf(day)).extra;
  const suggested = Math.min(MAX_CENTS,available,Math.max(0,info.left-living-buffer));
  return {suggested,history,living,buffer,unpaid:info.unpaid,end:info.end!};
}
