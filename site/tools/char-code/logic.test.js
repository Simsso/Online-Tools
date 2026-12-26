import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { lastCharacter, codePointInfo, characterInfo } from './logic.js';

const legacy = vm.createContext({});
vm.runInContext(readFileSync(new URL('../../../tests/legacy/char-code.js', import.meta.url), 'utf8'), legacy);

test('BMP characters match the original charCodeAt result', () => {
  for (const c of ['a', 'A', ' ', '▼', 'ä', '€', '\u0000', '~']) {
    assert.equal(codePointInfo(c.codePointAt(0)).codePoint, legacy.getCharCode(c), c);
  }
});

test('astral characters: code point vs UTF-16 surrogate pair', () => {
  const info = codePointInfo('😀'.codePointAt(0));
  assert.equal(info.codePoint, 128512);
  assert.equal(info.unicode, 'U+1F600');
  assert.deepEqual(info.utf16, [0xd83d, 0xde00]);
  assert.deepEqual(info.utf8Hex, ['F0', '9F', '98', '80']);
  assert.equal(info.htmlDecimal, '&#128512;');
  assert.equal(info.htmlHex, '&#x1F600;');
  assert.equal(info.jsEscape, '\\u{1F600}');
});

test('last character keeps whole graphemes', () => {
  assert.equal(lastCharacter('abc'), 'c');
  assert.equal(lastCharacter('a😀'), '😀');
  assert.equal(lastCharacter('x👍🏽'), '👍🏽');
  assert.equal(lastCharacter(''), '');
  assert.equal(characterInfo('👍🏽').length, 2);
  assert.equal(codePointInfo(0x41).jsEscape, '\\u0041');
});
