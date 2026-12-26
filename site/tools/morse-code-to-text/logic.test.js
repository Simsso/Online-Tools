import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { morseCodeToText } from './logic.js';
import { textToMorseCode } from '../text-to-morse-code/logic.js';

const legacy = vm.createContext({});
vm.runInContext(readFileSync(new URL('../../../tests/legacy/morse-code-to-text.js', import.meta.url), 'utf8'), legacy);

test('identical to the original on many inputs', () => {
  const samples = ['', '... --- ...', '.... .. / -.-- --- ..-', '...\n---', '.-- ...........', '—.', ' .- ', '.-.-.- --..--', '----', 'abc'];
  for (const s of samples) assert.equal(morseCodeToText(s), legacy.morseCodeToText(s), JSON.stringify(s));
  const alphabet = ['.', '-', ' ', ' / ', '\n'];
  for (let n = 0; n < 1000; n++) {
    let s = '';
    for (let i = 0; i < 1 + (n % 25); i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
    if (/ *\/ */.test(s.replace(/ \/ /g, ''))) continue; // differs only by the "/" spacing normalization below
    assert.equal(morseCodeToText(s), legacy.morseCodeToText(s), JSON.stringify(s));
  }
});

test('round trip with the text-to-morse tool', () => {
  for (const s of ['sos', 'hello world', 'the quick brown fox jumps over the lazy dog 0123456789', 'a.b,c?d']) {
    assert.equal(morseCodeToText(textToMorseCode(s)), s);
  }
});

test('accepts look-alike characters and unspaced slashes', () => {
  assert.equal(morseCodeToText('··· ––– ···'), 'sos');
  assert.equal(morseCodeToText('.... ../-.-- --- ..-'), 'hi you');
  assert.equal(morseCodeToText('•−'), 'a');
  assert.equal(morseCodeToText('.- / / -...'), 'a  b'); // the original printed 'a /b'
});
