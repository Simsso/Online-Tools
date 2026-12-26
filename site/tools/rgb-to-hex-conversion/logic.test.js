import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parseChannel, rgbToHex, parseRgbTriple, hexToChannels } from './logic.js';

const legacy = vm.createContext({});
vm.runInContext(readFileSync(new URL('../../../tests/legacy/rgb-to-hex-conversion.js', import.meta.url), 'utf8'), legacy);

test('matches the original implementation for valid colors', () => {
  for (let i = 0; i < 500; i++) {
    const [r, g, b] = [0, 0, 0].map(() => Math.floor(Math.random() * 256));
    assert.equal(rgbToHex(r, g, b), legacy.rgbToHex(r, g, b));
  }
  assert.equal(rgbToHex(0, 51, 255), '#0033FF');
});

test('rejects what the original turned into broken hex', () => {
  assert.equal(legacy.rgbToHex(300, 0, -1), '#12C00-1'); // the old bug
  assert.equal(rgbToHex(300, 0, -1), null);
  assert.equal(rgbToHex(1.5, 0, 0), null);
});

test('channel parsing', () => {
  assert.equal(parseChannel('0'), 0);
  assert.equal(parseChannel(' 255 '), 255);
  for (const bad of ['', '256', '-1', '1.5', 'a', '1000']) assert.equal(parseChannel(bad), null, bad);
});

test('pasted triples', () => {
  assert.deepEqual(parseRgbTriple('rgb(0, 51, 255)'), [0, 51, 255]);
  assert.deepEqual(parseRgbTriple('0 51 255'), [0, 51, 255]);
  assert.deepEqual(parseRgbTriple('0,51,255'), [0, 51, 255]);
  assert.equal(parseRgbTriple('42'), null);
  assert.equal(parseRgbTriple('0 51 300'), null);
  assert.deepEqual(hexToChannels('#0033ff'), [0, 51, 255]);
});
