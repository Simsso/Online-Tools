import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parseTimestamp, looksLikeMilliseconds, unixToTimeString, toIso, relativeTime } from './logic.js';

const legacy = vm.createContext({ Date });
vm.runInContext(readFileSync(new URL('../../../tests/legacy/unix-to-normal-time.js', import.meta.url), 'utf8'), legacy);

test('local format matches the original implementation', () => {
  for (const ts of [0, 1, 86399, 1798298160, -1234567890, 2147483647, 4102444800]) {
    assert.equal(unixToTimeString(ts), legacy.unixToTimeString(ts), String(ts));
  }
});

test('UTC and ISO output', () => {
  assert.equal(unixToTimeString(0, { utc: true }), '01. Jan 1970 00:00:00');
  assert.equal(unixToTimeString(1798298160, { utc: true }), '26. Dec 2026 15:16:00');
  assert.equal(toIso(1798298160), '2026-12-26T15:16:00Z');
  assert.equal(toIso(-1), '1969-12-31T23:59:59Z');
});

test('parsing', () => {
  assert.equal(parseTimestamp('1798298160'), 1798298160);
  assert.equal(parseTimestamp(' -5 '), -5);
  assert.equal(parseTimestamp('12.9'), 12);
  assert.equal(parseTimestamp('1.7e9'), 1700000000);
  assert.equal(parseTimestamp('1 798 298 160'), 1798298160);
  for (const bad of ['', 'abc', '12a', '1e20', '--1']) assert.equal(parseTimestamp(bad), null, bad);
});

test('millisecond detection', () => {
  assert.equal(looksLikeMilliseconds(1798298160), false);
  assert.equal(looksLikeMilliseconds(1798298160000), true);
});

test('relative time', () => {
  assert.equal(relativeTime(1000, 1000), 'now');
  assert.equal(relativeTime(1000 - 3 * 3600, 1000), '3 hours ago');
  assert.equal(relativeTime(1000 + 2 * 86400, 1000), 'in 2 days');
  assert.equal(relativeTime(1000 - 45, 1000), '45 seconds ago');
});
