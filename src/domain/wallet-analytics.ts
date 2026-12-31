import { addMonths, lastDay, monthOf, MONTH_NAMES } from './date.ts';
import { newestFirst, type Entry } from './entry.ts';
import type { Goal } from './goal.ts';
import { categoryOf, type Metric } from './overview.ts';

export const periods = ['This month','Last month','This year'] as const;
export type Period = typeof periods[number];
export type Group = { id:string; name:string; cents:number; entries:Entry[]; percent:number };
const quarters = ['Jan–Mar','Apr–Jun','Jul–Sep','Oct–Dec'];
const sum = (rows:Entry[]) => rows.reduce((n,e) => n + e.cents,0);
const number = (date:string) => Number(date.slice(8));
const prefix = (month:string) => MONTH_NAMES[Number(month.slice(5,7))-1].slice(0,3);

export function posted(entries:Entry[], month:string, day:string) {
  return entries.filter(e => e.date <= day && monthOf(e.date) === month && e.type !== 'budget');
}

export function analytics(entries:Entry[], goals:Goal[], metric:Metric, origin:string, today:string,
  period:Period = 'This month', selection = -1) {
  const annual = period === 'This year';
  const month = period === 'Last month' ? addMonths(origin,-1) : origin;
  const year = month.slice(0,4);
  const key = annual ? year : month;
  const type = metric === 'expenses' ? 'expense' : 'savings';
  const rows = entries.filter(e => e.type === type && e.date <= today && e.date.startsWith(key)).sort(newestFirst);
  const total = sum(rows);
  const end = month === monthOf(today) ? number(today) : lastDay(month);
  const dates = annual ? 'Jan 1 – ' + (today.startsWith(year) ? prefix(today) + ' ' + number(today) : 'Dec 31') :
    prefix(month) + ' 1–' + end;
  const labels = annual ? quarters : Array.from({length:Math.ceil(end/7)},(_,i) => {
    const first = i*7+1;
    return first === end ? String(end) : first + '–' + Math.min(end,first+6);
  });
  const intervals = labels.map(label => ({label,cents:0,entries:[] as Entry[]}));
  for (const e of rows) {
    const index = annual ? Math.floor((Number(e.date.slice(5,7))-1)/3) : Math.floor((number(e.date)-1)/7);
    intervals[index].cents += e.cents;
    intervals[index].entries.push(e);
  }
  const selected = intervals[selection];
  const items = selected?.entries ?? rows;
  const subtotal = selected?.cents ?? total;
  const groups = new Map<string,Group>();
  for (const e of items) {
    const goal = type === 'savings' && goals.find(g => g.id === e.goalId);
    const id = type === 'expense' ? categoryOf(e) : goal ? String(goal.id) : 'other';
    const name = type === 'expense' ? id : goal ? goal.name : 'Other savings';
    const group = groups.get(id) ?? { id,name,cents:0,entries:[] as Entry[],percent:0 };
    group.cents += e.cents;
    group.entries.push(e);
    groups.set(id,group);
  }
  const breakdown = [...groups.values()].sort((a,b) => b.cents-a.cents);
  for (const group of breakdown) group.percent = Math.round(100*group.cents/subtotal);

  let comparison: { change:number; range:string } | undefined;
  const previous = addMonths(month,-1);
  if (period === 'This month' && previous < month && total) {
    const current = month === monthOf(today);
    const through = current ? Math.min(end,lastDay(previous)) : lastDay(previous);
    const baseline = sum(entries.filter(e => e.type === type && e.date.startsWith(previous) && number(e.date) <= through));
    const comparable = current ? sum(rows.filter(e => number(e.date) <= through)) : total;
    if (baseline && comparable) comparison = {
      change:Math.round(100*(comparable-baseline)/baseline),
      range:prefix(previous) + ' 1–' + through,
    };
  }
  return { total, rows, intervals, selected, subtotal, breakdown, comparison, dates:dates + ', ' + year,
    heading:annual ? year : MONTH_NAMES[Number(month.slice(5))-1],
    intervalLabel:selected && (annual ? '' : prefix(month) + ' ') + selected.label };
}
