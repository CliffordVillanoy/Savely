import { inputToCents } from './amount-input.ts';
import { MAX_CENTS, MAX_LETTERS } from './backup.ts';
import { FIRST_YEAR, isRealDate, LAST_YEAR } from './date.ts';
import { DEFAULT_LABEL, type EntryType, type NewEntry } from './entry.ts';

const COLUMNS = ['Date', 'Type', 'Label', 'Amount'] as const;
type Column = (typeof COLUMNS)[number];
const TYPES: Record<string, EntryType> = { expense: 'expense', savings: 'savings', 'monthly budget': 'budget' };
const BYTE_ORDER_MARK = '\uFEFF';

// ---- Export ----

/** All entries, oldest first. The mark at the start tells Excel to show letters like ñ correctly. */
export function writeCsv(entries: readonly NewEntry[]): string {
  const rows = [...entries]
    .sort((a, b) => a.date.localeCompare(b.date)) // keeps the order of one day
    .map(({ date, type, label, cents }) => [date, DEFAULT_LABEL[type], safeLabel(label), (cents / 100).toFixed(2)]);
  return BYTE_ORDER_MARK + [COLUMNS, ...rows].map((row) => row.map(quote).join(',') + '\r\n').join('');
}

const quote = (value: string) => (/[",;\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

// Excel would run a label like "=1+1" as a formula. An apostrophe in front stops that.
const safeLabel = (label: string) => (/^'*[=+\-@]/.test(label) ? `'${label}` : label);
const plainLabel = (label: string) => (/^'+[=+\-@]/.test(label) ? label.slice(1) : label);

// ---- Import ----

export type BadRow = { row: number; reason: string };
export type Import = {
  /** Rows that are new and good, in the order of the file. */
  entries: NewEntry[];
  /** How many good rows Savely already has. */
  known: number;
  bad: BadRow[];
};
export type CsvResult =
  | { kind: 'rows'; result: Import }
  /** The dates can be read in two ways. `monthFirst` and `dayFirst` are the two readings of `text`. */
  | { kind: 'ask'; text: string; monthFirst: string; dayFirst: string }
  | { kind: 'problem'; title: string; note: string };
export type DateOrder = 'month first' | 'day first';

/** The text of a file from Excel, which may also use the older Windows letters. */
export function decodeCsv(bytes: Uint8Array): string {
  const text = new TextDecoder().decode(bytes);
  return text.includes('\uFFFD') ? Array.from(bytes, windowsLetter).join('') : text;
}

const WINDOWS_80_TO_9F = '€\uFFFD‚ƒ„…†‡ˆ‰Š‹Œ\uFFFDŽ\uFFFD\uFFFD‘’“”•–—˜™š›œ\uFFFDžŸ';
const windowsLetter = (byte: number) =>
  byte >= 0x80 && byte <= 0x9f ? WINDOWS_80_TO_9F[byte - 0x80] : String.fromCharCode(byte);

const UNREADABLE = {
  kind: 'problem',
  title: 'This file can’t be read',
  note: 'Choose a CSV file. In Excel, use “Save as” and pick CSV.',
} as const;
const NO_ROWS = {
  kind: 'problem',
  title: 'This file has no rows',
  note: 'Add one row for each entry, below Date, Type, Label and Amount.',
} as const;

/** Checks the whole file and changes nothing. `order` is the user's answer to 'ask'. */
export function readCsv(text: string, existing: readonly NewEntry[], order?: DateOrder): CsvResult {
  const content = text.replace(BYTE_ORDER_MARK, '');
  // Control characters and letters that cannot be read are never in a CSV file. JSON and web pages are other files.
  if (/[\u0000-\u0008\u000E-\u001F\uFFFD]/.test(content) || /^\s*[{[<]/.test(content)) return UNREADABLE;
  const firstLine = content.trimStart().split(/\r?\n|\r/, 1)[0];
  const separator = count(firstLine, ';') > count(firstLine, ',') ? ';' : ',';
  const records = parse(content, separator);
  if (!records) return UNREADABLE;

  // Excel counts empty rows too, so each row keeps its number.
  const rows = records.map((values, i) => ({ row: i + 1, values })).filter(({ values }) => values.some(Boolean));
  if (!rows.length) return NO_ROWS;
  const [{ values: header }, ...body] = rows;
  const names = header.map((name) => COLUMNS.find((column) => column.toLowerCase() === name.toLowerCase()));
  const problem = headerProblem(header, names);
  if (problem) return problem;
  if (!body.length) return NO_ROWS;

  const get = (values: string[], column: Column) => values[names.indexOf(column)] ?? '';
  const known = order ?? dateOrder(body.map(({ values }) => get(values, 'Date')));
  if (typeof known === 'object') return known;

  const left = new Map<string, number>(); // how often Savely has each entry
  for (const entry of existing) left.set(keyOf(entry), (left.get(keyOf(entry)) ?? 0) + 1);
  const result: Import = { entries: [], known: 0, bad: [] };
  for (const { row, values } of body) {
    if (values.slice(header.length).some(Boolean)) {
      result.bad.push({ row, reason: `Extra ${separator === ';' ? 'semicolon' : 'comma'} in this row` });
      continue;
    }
    const checks = [
      readDate(get(values, 'Date'), known),
      readType(get(values, 'Type')),
      readAmount(get(values, 'Amount')),
      readLabel(get(values, 'Label')),
    ] as const;
    const reasons = checks.flatMap((check) => ('reason' in check ? [check.reason] : []));
    const [date, type, cents, label] = checks;
    if ('reason' in date || 'reason' in type || 'reason' in cents || 'reason' in label) {
      const [first, ...others] = reasons;
      result.bad.push({ row, reason: [first, ...others.map((text) => text[0].toLowerCase() + text.slice(1))].join(', ') });
      continue;
    }
    const entry = { type: type.good, cents: cents.good, label: label.good || DEFAULT_LABEL[type.good], date: date.good };
    const copies = left.get(keyOf(entry)) ?? 0;
    if (copies) {
      left.set(keyOf(entry), copies - 1);
      result.known++;
    } else result.entries.push(entry);
  }
  return { kind: 'rows', result };
}

const count = (text: string, letter: string) => text.split(letter).length - 1;
const keyOf = ({ type, cents, label, date }: NewEntry) => JSON.stringify([type, cents, label, date]);

/** Splits text into rows of values. Null when a quote is never closed: the rest of the file would become one value. */
function parse(text: string, separator: string): string[][] | null {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  const endValue = () => {
    row.push(value.trim());
    value = '';
  };
  const endRow = () => {
    endValue();
    rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const letter = text[i];
    if (quoted) {
      if (letter !== '"') value += letter;
      else if (text[i + 1] === '"') value += text[++i];
      else quoted = false;
    } else if (letter === '"' && !value.trim()) {
      quoted = true;
      value = '';
    } else if (letter === separator) endValue();
    else if (letter === '\n' || letter === '\r') {
      if (letter === '\r' && text[i + 1] === '\n') i++;
      endRow();
    } else value += letter;
  }
  if (quoted) return null;
  if (value || row.length) endRow();
  return rows;
}

function headerProblem(header: string[], names: (Column | undefined)[]): CsvResult | null {
  const missing = COLUMNS.filter((column) => !names.includes(column));
  if (missing.length === COLUMNS.length) {
    const found = header.filter(Boolean).slice(0, 3).map(short);
    if (found.length < 2) return UNREADABLE; // plain text, not a table
    return {
      kind: 'problem',
      title: 'No budget entries in this file',
      note: `Its columns are ${list(found)}. Savely needs Date, Type, Label and Amount.`,
    };
  }
  if (missing.length)
    return {
      kind: 'problem',
      title: `The ${list(missing)} ${missing.length > 1 ? 'columns are' : 'column is'} missing`,
      note: 'The first row needs Date, Type, Label and Amount. Export a file from Savely to see an example.',
    };
  const twice = (['Date', 'Type', 'Amount'] as const).find((column) => names.indexOf(column) !== names.lastIndexOf(column));
  return twice
    ? { kind: 'problem', title: `There are two ${twice} columns`, note: 'Keep one and choose the file again.' }
    : null;
}

const list = (names: readonly string[]) =>
  names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
const short = (text: string) => (text.length > 20 ? `${text.slice(0, 20)}…` : text);
const iso = (year: string, month: string, day: string) => `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;

const YEAR_FIRST = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/;
const YEAR_LAST = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/;

/** Looks for a date that can be read in only one way, such as 25/12/2025. Without one, the user has to say it. */
function dateOrder(dates: string[]): DateOrder | Extract<CsvResult, { kind: 'ask' }> {
  const unclear = dates.flatMap((text) => {
    const [, first, second, year] = YEAR_LAST.exec(text) ?? [];
    return year ? [{ text, first, second, year }] : [];
  });
  const dayFirst = unclear.some(({ first, second }) => +first > 12 && +second <= 12);
  const monthFirst = unclear.some(({ first, second }) => +second > 12 && +first <= 12);
  if (dayFirst !== monthFirst) return dayFirst ? 'day first' : 'month first';
  const example = unclear.find(
    ({ first, second, year }) => +first !== +second && isDate(iso(year, first, second)) && isDate(iso(year, second, first)),
  );
  if (!example) return 'month first'; // every date reads the same both ways
  const { text, first, second, year } = example;
  return { kind: 'ask', text, monthFirst: iso(year, first, second), dayFirst: iso(year, second, first) };
}

const isDate = (date: string) => {
  const [, month, day] = date.split('-').map(Number);
  return month >= 1 && month <= 12 && day >= 1 && isRealDate(date);
};

type Checked<T> = { good: T } | { reason: string };

function readDate(text: string, order: DateOrder): Checked<string> {
  if (!text) return { reason: 'No date' };
  const yearFirst = YEAR_FIRST.exec(text);
  const yearLast = YEAR_LAST.exec(text);
  if (!yearFirst && !yearLast) return { reason: `Not a date: ${short(text)}` };
  let [year, month, day] = ['', '', ''];
  if (yearFirst) [, year, month, day] = yearFirst;
  else if (order === 'month first') [, month, day, year] = yearLast!;
  else [, day, month, year] = yearLast!;
  if (+year < FIRST_YEAR || +year > LAST_YEAR) return { reason: `Year must be ${FIRST_YEAR} to ${LAST_YEAR}` };
  const date = iso(year, month, day);
  return isDate(date) ? { good: date } : { reason: `No such date: ${text}` };
}

function readType(text: string): Checked<EntryType> {
  if (!text) return { reason: 'No type' };
  const type = Object.hasOwn(TYPES, text.toLowerCase()) ? TYPES[text.toLowerCase()] : undefined;
  return type ? { good: type } : { reason: `Unknown type: ${short(text)}` };
}

function readAmount(text: string): Checked<number> {
  if (!text) return { reason: 'No amount' };
  // "-500", "−₱500" and Excel's "(500)" are all negative.
  const [, minus, digits] = /^([-−(]?)([\d,.]+)\)?$/.exec(text.replace(/[₱\s]/g, '')) ?? [];
  // A thousands comma needs three digits after it: "500,00" may mean ₱500 or ₱50,000.
  if (!digits || !/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(digits)) return { reason: `Not an amount: ${short(text)}` };
  const cents = inputToCents(digits.replaceAll(',', ''));
  if (minus || !cents) return { reason: 'Amount must be more than ₱0' };
  return cents > MAX_CENTS ? { reason: 'Amount is over ₱9,999,999.99' } : { good: cents };
}

function readLabel(text: string): Checked<string> {
  const label = plainLabel(text);
  return label.length > MAX_LETTERS ? { reason: `Label is over ${MAX_LETTERS} characters` } : { good: label };
}

// ---- Words for the import sheet ----

const rowsOf = (count: number) => `${count} ${count === 1 ? 'row' : 'rows'}`;

export function importWords({ entries, known, bad }: Import) {
  const total = entries.length + known + bad.length;
  const none = !entries.length;
  const already = `${known} more ${known === 1 ? 'row is' : 'rows are'} already in Savely.`;
  return {
    summary: none
      ? `None of the ${rowsOf(total)} can be added`
      : entries.length < total
        ? `${entries.length} of ${rowsOf(total)} will be added`
        : total === 1
          ? '1 row will be added'
          : `All ${rowsOf(total)} will be added`,
    problems: none ? 'Problems in this file' : `${rowsOf(bad.length)} can’t be added`,
    note: [
      known ? already : '',
      none
        ? 'Nothing was changed. Fix the rows in Excel, save the file as CSV and choose it again.'
        : bad.length
          ? 'You can fix the file and import it again: nothing is added twice.'
          : '',
    ]
      .filter(Boolean)
      .join(' '),
  };
}

export const nothingNew = (known: number) =>
  known === 1 ? 'The row is already in Savely.' : `All ${known} rows are already in Savely.`;
