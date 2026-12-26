import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeBmp, exToPx, SAMPLES } from './logic.js';

test('exToPx', () => {
  assert.equal(exToPx('10ex', 40), 200);
  assert.equal(exToPx('2.5ex', 20), 25);
  assert.throws(() => exToPx('10px', 40));
});

test('BMP header and bottom-up BGR rows with padding', () => {
  // 2x2: red, green / blue, transparent
  const rgba = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 0, 0, 0, 0]);
  const bmp = encodeBmp(rgba, 2, 2);
  const view = new DataView(bmp.buffer);
  assert.equal(String.fromCharCode(bmp[0], bmp[1]), 'BM');
  assert.equal(view.getUint32(2, true), 54 + 8 * 2); // row = 6 bytes padded to 8
  assert.equal(view.getInt32(18, true), 2);
  assert.equal(view.getUint16(28, true), 24);
  // first stored row is the bottom row: blue, then transparent → white
  assert.deepEqual([...bmp.slice(54, 60)], [255, 0, 0, 255, 255, 255]);
  // second stored row is the top row: red, green
  assert.deepEqual([...bmp.slice(62, 68)], [0, 0, 255, 0, 255, 0]);
});

test('the seven examples of the original tool', () => {
  assert.equal(SAMPLES.length, 7);
  assert.equal(SAMPLES[0], 'e^{i\\pi }+1=0');
});
