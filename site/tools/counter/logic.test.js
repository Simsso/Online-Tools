import test from 'node:test';
import assert from 'node:assert/strict';
import { increment, decrement, reset, sanitize } from './logic.js';

test('increment, decrement, reset', () => {
  assert.equal(increment(0), 1);
  assert.equal(decrement(2), 1);
  assert.equal(decrement(0), 0, 'never negative');
  assert.equal(reset(), 0);
});

test('sanitize stored values', () => {
  assert.equal(sanitize(5), 5);
  for (const v of [null, -1, 1.5, '3', NaN, undefined]) assert.equal(sanitize(v), 0);
});
