import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeCsv, importWords, readCsv, writeCsv, type DateOrder } from './csv.ts';
import type { NewEntry } from './entry.ts';

const HEAD = 'Date,Type,Label,Amount\r\n';
const food: NewEntry = { type: 'expense', cents: 50000, label: 'Food', date: '2026-12-10' };

function rows(text: string, existing: NewEntry[] = [], order?: DateOrder) {
  const read = readCsv(text, existing, order);
  assert.equal(read.kind, 'rows', JSON.stringify(read));
  return read.kind === 'rows' ? read.result : null!;
}
const reason = (line: string) => rows(HEAD + line).bad[0]?.reason;
const title = (text: string) => {
  const read = readCsv(text, []);
  return read.kind === 'problem' ? `${read.title}. ${read.note}` : read.kind;
};

test('writes the entries oldest first, in the form that Excel opens', () => {
  const text = writeCsv([food, { type: 'budget', cents: 1050, label: 'Monthly budget', date: '2026-01-02' }]);
  assert.equal(text, '\uFEFFDate,Type,Label,Amount\r\n2026-01-02,Monthly budget,Monthly budget,10.50\r\n2026-12-10,Expense,Food,500.00\r\n');
});

test('reads back every label that it wrote, and gives Excel no formula', () => {
  const labels = ['Niño’s “₱”', 'a,b;c', '"x"', 'two\nlines', '=1+1', '+1', '-1', '@a', "'=1", "''-1", "'ok", 'x'.repeat(40)];
  const entries = labels.map((label) => ({ ...food, label }));
  const text = writeCsv(entries);
  assert.deepEqual(rows(text).entries, entries);
  assert.ok(!/(^|,|")[=+\-@]/m.test(text));
  assert.equal(rows(text, entries).known, labels.length);
});

test('says for every bad row what is wrong, and adds none of them', () => {
  const wrong: [string, string][] = [
    [',Expense,Food,5', 'No date'],
    ['Dec,Expense,Food,5', 'Not a date: Dec'],
    ['10/12/26,Expense,Food,5', 'Not a date: 10/12/26'],
    ['2025-11-31,Expense,Food,5', 'No such date: 2025-11-31'],
    ['2025-13-01,Expense,Food,5', 'No such date: 2025-13-01'],
    ['2025-00-10,Expense,Food,5', 'No such date: 2025-00-10'],
    ['1999-12-31,Expense,Food,5', 'Year must be 2000 to 2100'],
    ['2026-12-10,,Food,5', 'No type'],
    ['2026-12-10,Bills,Food,5', 'Unknown type: Bills'],
    ['2026-12-10,toString,Food,5', 'Unknown type: toString'],
    ['2026-12-10,Expense,Food,', 'No amount'],
    ['2026-12-10,Expense,Food', 'No amount'],
    ['2026-12-10,Expense,Food,"1,2OO"', 'Not an amount: 1,2OO'],
    ['2026-12-10,Expense,Food,"500,00"', 'Not an amount: 500,00'],
    ['2026-12-10,Expense,Food,1.234', 'Not an amount: 1.234'],
    ['2026-12-10,Expense,Food,0', 'Amount must be more than ₱0'],
    ['2026-12-10,Expense,Food,-5', 'Amount must be more than ₱0'],
    ['2026-12-10,Expense,Food,(5.00)', 'Amount must be more than ₱0'],
    ['2026-12-10,Expense,Food,10000000', 'Amount is over ₱9,999,999.99'],
    [`2026-12-10,Expense,${'x'.repeat(41)},5`, 'Label is over 40 characters'],
    ['2026-12-10,Expense,Food,1,200', 'Extra comma in this row'],
    [',Expense,Food,', 'No date, no amount'],
    ['aaaaaaaaaaaaaaaaaaaaaaaaa,Expense,Food,5', 'Not a date: aaaaaaaaaaaaaaaaaaaa…'],
  ];
  for (const [line, expected] of wrong) assert.equal(reason(line), expected, line);
  assert.equal(rows(HEAD + wrong.map(([line]) => line).join('\n')).entries.length, 0);
});

test('reads amounts with a peso sign and thousands commas', () => {
  const amounts = ['₱1,234.50', '1234.5', '"9,999,999.99"', '₱ 5'].map((text) => (text.startsWith('"') ? text : `"${text}"`));
  assert.deepEqual(
    rows(HEAD + amounts.map((text) => `2026-12-10,Expense,Food,${text}`).join('\n')).entries.map(({ cents }) => cents),
    [123450, 123450, 999999999, 500],
  );
});

test('takes columns in any order, other columns, capitals, semicolons and empty labels', () => {
  const { entries } = rows('AMOUNT;notes;date;label;TYPE\n5;hi;2026/1/2;;monthly BUDGET\n6;;2026-01-03;"a;b";savings;;\n');
  assert.deepEqual(entries, [
    { type: 'budget', cents: 500, label: 'Monthly budget', date: '2026-01-02' },
    { type: 'savings', cents: 600, label: 'a;b', date: '2026-01-03' },
  ]);
  assert.equal(rows('Date;Type;Label;Amount\n2026-01-02;Expense;a;1;2').bad[0].reason, 'Extra semicolon in this row');
});

test('counts rows as Excel does, and skips empty ones', () => {
  const { entries, bad } = rows(`${HEAD}2026-12-10,Expense,"two\nlines",5\n\n,,,\n,Expense,Food,5`);
  assert.equal(entries.length, 1);
  assert.deepEqual(bad.map(({ row }) => row), [5]);
});

test('asks how to read dates only when no date in the file tells', () => {
  const file = (...dates: string[]) => HEAD + dates.map((date) => `${date},Expense,Food,5`).join('\n');
  assert.deepEqual(readCsv(file('05/05/2025', '03/04/2025'), []), {
    kind: 'ask', text: '03/04/2025', monthFirst: '2025-03-04', dayFirst: '2025-04-03',
  });
  assert.deepEqual(rows(file('03/04/2025', '25/12/2025')).entries.map(({ date }) => date), ['2025-04-03', '2025-12-25']);
  assert.deepEqual(rows(file('3/4/2025', '12/25/2025')).entries.map(({ date }) => date), ['2025-03-04', '2025-12-25']);
  assert.equal(rows(file('05/05/2025')).entries[0].date, '2025-05-05');
  assert.equal(rows(file('03/04/2025'), [], 'day first').entries[0].date, '2025-04-03');
  // Both ways in one file: the user says it, and what does not fit is refused.
  assert.equal(readCsv(file('25/12/2025', '12/25/2025', '03/04/2025'), []).kind, 'ask');
  assert.equal(rows(file('25/12/2025', '12/25/2025'), [], 'day first').bad[0].reason, 'No such date: 12/25/2025');
});

test('never adds a row twice, but keeps real copies', () => {
  const line = '2026-12-10,Expense,Food,500\n';
  assert.deepEqual([rows(HEAD + line + line, [food]).entries.length, rows(HEAD + line + line, [food]).known], [1, 1]);
  assert.equal(rows(HEAD + line, [food, food]).entries.length, 0);
  assert.equal(rows(HEAD + line, [{ ...food, label: 'food' }]).entries.length, 1);
});

test('explains why a whole file cannot be used', () => {
  const cannot = 'This file can’t be read. Choose a CSV file. In Excel, use “Save as” and pick CSV.';
  for (const text of ['PK\u0003\u0004\u0000', '{"app":"savely","a":1}', '<html>', 'hello', `${HEAD}2026-12-10,Expense,"Food,5\n`])
    assert.equal(title(text), cannot, text);
  const empty = 'This file has no rows. Add one row for each entry, below Date, Type, Label and Amount.';
  for (const text of ['', '\uFEFF', '\r\n\r\n', HEAD, `${HEAD},,,\n`]) assert.equal(title(text), empty, text);
  assert.match(title('Name,Phone,Email,Age\na,b,c,d'), /^No budget entries in this file\. Its columns are Name, Phone and Email\. Savely needs/);
  assert.match(title('Date,Type,Label\n'), /^The Amount column is missing\. The first row needs/);
  assert.match(title('Type,Label\n'), /^The Date and Amount columns are missing\./);
  assert.equal(title('Date,Type,Label,Amount,amount\n'), 'There are two Amount columns. Keep one and choose the file again.');
});

test('reads letters from Excel in the new and the old Windows form', () => {
  const text = `${HEAD}2026-12-10,Expense,Niño’s €,5`;
  assert.equal(rows(decodeCsv(new TextEncoder().encode('\uFEFF' + text))).entries[0].label, 'Niño’s €');
  const old = Uint8Array.from(text, (letter) => ({ '’': 0x92, '€': 0x80 })[letter] ?? letter.charCodeAt(0));
  assert.equal(rows(decodeCsv(old)).entries[0].label, 'Niño’s €');
});

test('sums up what will happen', () => {
  const bad = { row: 2, reason: 'No date' };
  assert.deepEqual(importWords({ entries: Array(18).fill(food), known: 3, bad: Array(4).fill(bad) }), {
    summary: '18 of 25 rows will be added',
    problems: '4 rows can’t be added',
    note: '3 more rows are already in Savely. You can fix the file and import it again: nothing is added twice.',
  });
  assert.equal(importWords({ entries: Array(18).fill(food), known: 0, bad: [] }).summary, 'All 18 rows will be added');
  assert.equal(importWords({ entries: [food], known: 0, bad: [] }).summary, '1 row will be added');
  assert.deepEqual(importWords({ entries: [], known: 0, bad: Array(12).fill(bad) }), {
    summary: 'None of the 12 rows can be added',
    problems: 'Problems in this file',
    note: 'Nothing was changed. Fix the rows in Excel, save the file as CSV and choose it again.',
  });
});
