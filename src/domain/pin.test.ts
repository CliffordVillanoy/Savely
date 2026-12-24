import assert from 'node:assert/strict';
import { test } from 'node:test';
import { afterWrongPin, awayTooLong, NO_TRIES, secondsLeft } from './pin.ts';

test('waits 30 seconds after five wrong tries', () => {
  let tries = NO_TRIES;
  for (let i = 0; i < 4; i++) tries = afterWrongPin(tries, 1000);
  assert.equal(secondsLeft(tries, 1000), 0);
  tries = afterWrongPin(tries, 1000);
  assert.deepEqual([1000, 1001, 30_999, 31_000].map((now) => secondsLeft(tries, now)), [30, 30, 1, 0]);
  assert.equal(secondsLeft(tries, -9_999_999), 30); // the clock was turned back
  assert.equal(secondsLeft(afterWrongPin(tries, 40_000), 40_000), 0); // five new tries
});

test('locks after a minute away, or when the clock was turned back', () => {
  assert.deepEqual([1000, 60_999, 61_000, 999].map((now) => awayTooLong(1000, now)), [false, false, true, true]);
});
