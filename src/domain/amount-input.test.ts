import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inputToCents, centsToInput, formatInput, pressKey } from './amount-input.ts';

const type = (keys: string, from = '') => [...keys].reduce(pressKey, from);

test('takes at most 7 digits before the point and 2 after it', () => {
  assert.equal(type('123456789'), '1234567');
  assert.equal(type('1234567.899'), '1234567.89');
});

test('takes one point, with a zero before it when it comes first', () => {
  assert.equal(type('.5'), '0.5');
  assert.equal(type('1..5'), '1.5');
});

test('replaces a leading zero', () => {
  assert.equal(type('05'), '5');
});

test('deletes the last character', () => {
  assert.equal(type('12⌫'), '1');
  assert.equal(type('⌫'), '');
});

test('turns input into whole centavos without rounding errors', () => {
  assert.equal(inputToCents('1.15'), 115);
  assert.equal(inputToCents('9999999.99'), 999999999);
  assert.equal(inputToCents('99.'), 9900);
  assert.equal(inputToCents(''), 0);
});

test('fills the pad from saved centavos', () => {
  assert.equal(centsToInput(10000), '100');
  assert.equal(centsToInput(9950), '99.50');
});

test('shows the input as it is typed', () => {
  assert.equal(formatInput(''), '₱0');
  assert.equal(formatInput('1234.'), '₱1,234.');
  assert.equal(formatInput('1234.5'), '₱1,234.5');
});
