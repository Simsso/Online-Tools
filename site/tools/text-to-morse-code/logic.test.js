import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { textToMorseCode, unsupportedChars } from './logic.js';

const legacy = vm.createContext({});
vm.runInContext(readFileSync(new URL('../../../tests/legacy/text-to-morse-code.js', import.meta.url), 'utf8'), legacy);

const samples = [
  '', 'a', 'SOS', 'Hello World', 'hello  world', '  leading', 'trailing  ', 'Ünïcödé ßtraße', 'line1\nline2',
  'tab\there', '1+1=2 (yes)', "it's @ 3:45; ok?", 'émoji 😀 ok', 'àåäèéöüñ', 'a   b    c',
];

test('identical to the original on many strings', () => {
  // the original split emoji (astral characters) into lone surrogate halves; that is fixed and tested below
  for (const s of samples.filter((x) => ![...x].some((c) => c.codePointAt(0) > 0xffff))) {
    assert.equal(textToMorseCode(s), legacy.textToMorseCode(s), JSON.stringify(s));
  }
  // random strings from a mixed alphabet
  const alphabet = 'abcXYZ019 .,?!\n<>&äß';
  for (let n = 0; n < 500; n++) {
    let s = '';
    for (let i = 0; i < 1 + (n % 15); i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
    assert.equal(textToMorseCode(s), legacy.textToMorseCode(s), JSON.stringify(s));
  }
});

test('emoji are kept whole', () => {
  assert.equal(textToMorseCode('a😀b'), '.- 😀 -...');
});

test('known values', () => {
  assert.equal(textToMorseCode('SOS'), '... --- ...');
  assert.equal(textToMorseCode('hi you'), '.... .. / -.-- --- ..-');
});

test('unsupported characters', () => {
  assert.deepEqual(unsupportedChars('a!b<c a!'), ['!', '<']);
  assert.deepEqual(unsupportedChars('ok\n'), []);
});
