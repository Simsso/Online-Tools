import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalTimeToUnix, nowParts } from './logic.js';

const legacy = vm.createContext({ Date });
vm.runInContext(readFileSync(new URL('../../../tests/legacy/normal-time-to-unix.js', import.meta.url), 'utf8'), legacy);

test('local time matches the original implementation (as parsed by V8)', () => {
  for (const [d, t] of [['2026-12-26', '15:16:00'], ['1970-01-01', '00:00:00'], ['2000-02-29', '23:59:59'], ['2026-07-01', '12:00:00'], ['1969-06-15', '08:30:15']]) {
    assert.equal(normalTimeToUnix(d, t), legacy.normalTimeToUnix(`${d} ${t}`), `${d} ${t}`);
  }
});

test('missing time means midnight; HH:MM works', () => {
  assert.equal(normalTimeToUnix('2026-12-26', ''), normalTimeToUnix('2026-12-26', '00:00:00'));
  assert.equal(normalTimeToUnix('2026-12-26', '15:16'), normalTimeToUnix('2026-12-26', '15:16:00'));
});

test('UTC', () => {
  assert.equal(normalTimeToUnix('1970-01-01', '00:00:00', { utc: true }), 0);
  assert.equal(normalTimeToUnix('2026-12-26', '15:16:00', { utc: true }), 1798298160);
  assert.equal(normalTimeToUnix('1969-12-31', '23:59:59', { utc: true }), -1);
  assert.equal(new Date(normalTimeToUnix('0050-01-01', '', { utc: true }) * 1000).getUTCFullYear(), 50);
});

test('invalid input', () => {
  for (const [d, t] of [['', ''], ['2026-13-01', ''], ['2026-02-30', ''], ['2026-12-26', '25:00'], ['26.12.2026', ''], ['2026-12-26', 'noon']]) {
    assert.equal(normalTimeToUnix(d, t, { utc: true }), null, `${d} ${t}`);
  }
});

test('nowParts', () => {
  assert.deepEqual(nowParts(new Date(Date.UTC(2026, 11, 26, 5, 6, 7)), { utc: true }), { date: '2026-12-26', time: '05:06:07' });
});
