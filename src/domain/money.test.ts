import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatPeso } from './money.ts';

test('groups thousands and leaves out empty centavos', () => {
  assert.equal(formatPeso(0), '₱0');
  assert.equal(formatPeso(1740000), '₱17,400');
  assert.equal(formatPeso(999999999), '₱9,999,999.99');
});

test('shows two centavo digits when there are some', () => {
  assert.equal(formatPeso(9950), '₱99.50');
  assert.equal(formatPeso(5), '₱0.05');
});

test('puts a real minus sign before the peso sign', () => {
  assert.equal(formatPeso(-160000), '−₱1,600');
});
