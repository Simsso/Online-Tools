import test from 'node:test';
import assert from 'node:assert/strict';
import { hexToRgb, normalizeHex } from './logic.js';

test('full and shorthand notation, with and without #', () => {
  assert.deepEqual(hexToRgb('#0033FF'), { r: 0, g: 51, b: 255 });
  assert.deepEqual(hexToRgb('0033ff'), { r: 0, g: 51, b: 255 });
  assert.deepEqual(hexToRgb('03F'), { r: 0, g: 51, b: 255 });
  assert.deepEqual(hexToRgb(' #fff '), { r: 255, g: 255, b: 255 });
});

test('invalid input', () => {
  for (const s of ['', '#', '12', '12345', '#ggg', '#1234567']) assert.equal(hexToRgb(s), null, s);
});

test('normalizeHex', () => {
  assert.equal(normalizeHex('03f'), '#0033FF');
  assert.equal(normalizeHex('nope'), null);
});
