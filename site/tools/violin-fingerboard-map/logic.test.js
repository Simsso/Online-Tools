import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KEYS, equivalentKeys, signatureLabel, symbolLabel } from './logic.js';

test('notes per key match the highlight CSS of the original page', () => {
  const css = readFileSync(new URL('../../../tests/legacy/violin-fingerboard-map.style.html', import.meta.url), 'utf8').split('</style>')[0];
  const original = {};
  for (const [, key, note] of css.matchAll(/#fbd\.key-(\w+) path\.key-(\w+)/g)) (original[key] ??= []).push(note);
  for (const k of KEYS) assert.deepEqual([...k.notes].sort(), [...original[k.id]].sort(), k.id);
  assert.equal(KEYS.length, 16);
});

test('every note id exists in the fingerboard SVG', () => {
  const svg = readFileSync(new URL('./tool.html', import.meta.url), 'utf8');
  for (const note of new Set(KEYS.flatMap((k) => k.notes))) assert.match(svg, new RegExp(`key-${note}[ "]`), note);
});

test('enharmonic groups', () => {
  assert.deepEqual(equivalentKeys('5s'), ['5s', '7f']);
  assert.deepEqual(equivalentKeys('2s'), ['2s']);
  const toSharp = { bf: 'as', af: 'gs', df: 'cs', ef: 'ds', gf: 'fs' };
  const positions = (id) => KEYS.find((k) => k.id === id).notes.map((n) => toSharp[n] ?? n).sort();
  for (const [a, b] of [['0s', '0f'], ['5s', '7f'], ['7s', '5f'], ['6s', '6f']]) assert.deepEqual(positions(a), positions(b), `${a} = ${b}`);
});

test('labels', () => {
  assert.equal(signatureLabel('1s'), '1 sharp');
  assert.equal(signatureLabel('3f'), '3 flats');
  assert.equal(symbolLabel('2f'), '2♭');
});
