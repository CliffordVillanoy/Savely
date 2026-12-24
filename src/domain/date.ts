// Dates are "2026-12-22" and months "2026-12", so both compare and sort as text.
export const FIRST_YEAR = 2000;
export const LAST_YEAR = 2100;
export const FIRST_MONTH = `${FIRST_YEAR}-01`;
export const LAST_MONTH = `${LAST_YEAR}-12`;

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const two = (n: number) => String(n).padStart(2, '0');

export const toMonth = (year: number, monthIndex: number) => `${year}-${two(monthIndex + 1)}`;
export const monthOf = (date: string) => date.slice(0, 7);

/** The calendar day where the phone is, not in UTC. */
export const toIsoDate = (d: Date) => `${toMonth(d.getFullYear(), d.getMonth())}-${two(d.getDate())}`;
export const today = () => toIsoDate(new Date());

export function fromIsoDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** February 30 becomes March 2, so only a real day comes back the same. */
export const isRealDate = (date: string) => toIsoDate(fromIsoDate(date)) === date;

export function addMonths(month: string, count: number): string {
  const [year, number] = month.split('-').map(Number);
  const index = year * 12 + number - 1 + count;
  const next = toMonth(Math.floor(index / 12), index % 12);
  return next < FIRST_MONTH ? FIRST_MONTH : next > LAST_MONTH ? LAST_MONTH : next;
}

export function monthName(month: string): string {
  const [year, number] = month.split('-').map(Number);
  return `${MONTH_NAMES[number - 1]} ${year}`;
}

export function dayHeading(date: string): string {
  const d = fromIsoDate(date);
  return `${DAY_NAMES[d.getDay()]}, ${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`;
}

/** 28 to 31. */
export function lastDay(month: string): number {
  const [year, number] = month.split('-').map(Number);
  return new Date(year, number, 0).getDate();
}

/** Whole days from one date to another. Negative when `to` comes first. */
export const daysBetween = (from: string, to: string) =>
  Math.round((fromIsoDate(to).getTime() - fromIsoDate(from).getTime()) / 86_400_000); // rounded: a clock change makes a day shorter

/** The date a new entry starts on while `month` is open. */
export const startDate = (month: string, todayDate: string) =>
  monthOf(todayDate) === month ? todayDate : `${month}-01`;

export function fullDate(date: string): string {
  const d = fromIsoDate(date);
  return `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function shortDate(date: string): string {
  const d = fromIsoDate(date);
  return `${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
}
