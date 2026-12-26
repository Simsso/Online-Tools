import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPoints, normalize } from './logic.js';

const defaults = { separator: ';', decimals: 5, idOffset: 0, showId: true, parentheses: true };
const pts = [{ x: 0.1, y: 0.25 }, { x: 0.5, y: 1 }];

test('default format matches the original tool', () => {
  assert.equal(formatPoints(pts, defaults), '(0;0.10000;0.25000)\n(1;0.50000;1.00000)');
});

test('settings', () => {
  assert.equal(formatPoints(pts, { ...defaults, showId: false, parentheses: false, separator: ', ', decimals: 2 }), '0.10, 0.25\n0.50, 1.00');
  assert.equal(formatPoints(pts, { ...defaults, idOffset: 1, decimals: 0 }), '(1;0;0)\n(2;1;1)');
  assert.equal(formatPoints(pts, { ...defaults, yUp: true, decimals: 2 }), '(0;0.10;0.75)\n(1;0.50;0.00)');
  assert.equal(formatPoints(pts, { ...defaults, decimals: NaN, idOffset: NaN }), formatPoints(pts, defaults));
  assert.equal(formatPoints([], defaults), '');
});

test('normalize uses the displayed canvas size (scaled canvas on mobile)', () => {
  assert.deepEqual(normalize(100, 50, 200, 200), { x: 0.5, y: 0.25 });
  assert.deepEqual(normalize(-3, 250, 200, 200), { x: 0, y: 1 });
});
