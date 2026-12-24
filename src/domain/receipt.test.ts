import assert from 'node:assert/strict';
import { test } from 'node:test';
import { amountsOn, frameOnPhoto, wordsIn, type Word } from './receipt.ts';

/** Each string is a printed line. Words are 10 wide per letter, and the last one stands at the right edge. */
const receipt = (...lines: string[]) => tilted(1, ...lines);

const tilted = (angle: number, ...lines: string[]): Word[] =>
  lines.flatMap((line, row) => {
    let x = 0;
    const words = line.split(' ');
    return words.map((text, i) => {
      const width = text.length * 10;
      const left = i === words.length - 1 && i > 0 ? 400 - width : x;
      x += width + 10;
      return { text, x: left, y: row * 30 + left * Math.tan((angle * Math.PI) / 180), width, height: 20, angle };
    });
  });
const cents = (...lines: string[]) => amountsOn(receipt(...lines)).map((one) => one.cents);

test('takes the total and offers two other amounts, largest first', () => {
  assert.deepEqual(
    cents('CORNER GROCERY', 'December 22, 2026 09:58', 'Rice 5 kg 320.00', 'Milk 210.00', 'TOTAL 845.50', 'CASH 1,000.00', 'CHANGE 154.50'),
    [84550, 100000, 32000],
  );
});

test('marks the place of the number, also when words come in any order', () => {
  const words = receipt('Milk 210.00', 'TOTAL 845.50').reverse();
  const [{ x, width }] = amountsOn(words);
  assert.deepEqual([x, width], [340, 60]);
});

test('knows the ways to write a total and skips the lines around it', () => {
  assert.equal(cents('Subtotal 900.00', 'Discount 100.00', 'Total 800.00', 'VAT 96.00')[0], 80000);
  assert.equal(cents('Total 900.00', 'Less 100.00', 'AMOUNT DUE 800.00', 'Cash 1,000.00')[0], 80000);
  assert.equal(cents('Sub Total 900.00', 'Grand Total: ₱950.00', 'Total VAT 96.00')[0], 95000);
  assert.equal(cents('TOTAL DUE (VAT INCL) P1,234.50', 'TOTAL SAVINGS 9,000.00')[0], 123450);
  assert.equal(cents('TOTAL ITEMS 12', 'TOTAL PHP 75.00')[0], 7500);
});

test('reads the line after a total without a number, but not the cash', () => {
  assert.equal(cents('TOTAL', '845.50', 'CASH 1,000.00')[0], 84550);
  assert.equal(cents('Rice 320.00', 'TOTAL', 'CASH 1,000.00')[0], 100000); // then the largest one
});

test('reads a receipt that is held askew', () => {
  const lines = ['Milk 210.00', 'SUBTOTAL 900.00', 'TOTAL 845.50', 'CASH 1,000.00', 'CHANGE 154.50'];
  for (const angle of [-8, -4, 4, 8]) assert.equal(amountsOn(tilted(angle, ...lines))[0].cents, 84550, `${angle} degrees`);
});

test('takes a whole number only from the total itself', () => {
  assert.deepEqual(cents('Rice 320', 'TOTAL 846', 'TIN 123-456-789'), [84600]);
  assert.deepEqual(cents('Tel 09171234567', '12/22/2026', 'Table 12'), []);
});

test('takes the largest amount without a total, and each amount once', () => {
  assert.deepEqual(cents('Coffee 120.00V', 'Cake 95.00', 'Coffee 120.00', 'Tea 80.00', 'Pie 70.00'), [12000, 9500, 8000]);
});

test('leaves out amounts that Savely cannot store', () => {
  assert.deepEqual(cents('TOTAL 0.00', 'Ref 10,000,000.00', 'Fee 9,999,999.99'), [999999999]);
  assert.deepEqual(cents(), []);
});

test('keeps only the words inside the frame, for a photo that fills the screen', () => {
  // A photo of 1000 x 1000 on a screen of 100 x 200: scaled by 0.2, with 50 cut off at both sides.
  const frame = frameOnPhoto({ width: 1000, height: 1000 }, { width: 100, height: 200 }, { x: 10, y: 40, width: 80, height: 120 });
  assert.deepEqual(frame, { x: 300, y: 200, width: 400, height: 600 });
  const word = (text: string, x: number, y: number): Word => ({ text, x, y, width: 0, height: 0, angle: 0 });
  const words = [word('in', 500, 500), word('cut off', 100, 500), word('above', 500, 100)];
  assert.deepEqual(wordsIn(frame, words).map(({ text }) => text), ['in']);
});

test('reads an amount after a peso sign that was read as another letter', () => {
  assert.deepEqual(cents('TOTAL F845.50', 'Less -900.00'), [84550]);
});
