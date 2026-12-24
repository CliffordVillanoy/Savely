import { addMonths, lastDay } from './date.ts';
import type { Entry } from './entry.ts';

/** An expense that comes back every month. `filled` is the last month it was added to, "2026-12". */
export type NewBill = { label: string; cents: number; day: number; filled: string };
export type Bill = NewBill & { id: number };

/** Day 31 becomes the last day of a shorter month. */
export const billDate = (month: string, day: number) =>
  `${month}-${String(Math.min(day, lastDay(month))).padStart(2, '0')}`;

/** Every month after `filled`, up to and including `now`. */
export function monthsToFill(filled: string, now: string): string[] {
  const months: string[] = [];
  for (let month = addMonths(filled, 1); month <= now && month > (months.at(-1) ?? filled); month = addMonths(month, 1))
    months.push(month);
  return months;
}

/** The bill's own day, also when a short month moved this entry to an earlier one. */
export const dayOfBill = (date: string, was?: Entry) =>
  was?.billDay && date === was.date ? was.billDay : Number(date.slice(8));

export function billNote(day: number): string {
  const ending = day > 3 && day < 21 ? 'th' : (['th', 'st', 'nd', 'rd'][day % 10] ?? 'th');
  return `Savely adds it every month, dated the ${day}${ending}. You can change any month.`;
}

