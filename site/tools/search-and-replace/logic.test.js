import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { searchAndReplace } from './logic.js';

const legacy = vm.createContext({});
vm.runInContext(readFileSync(new URL('../../../tests/legacy/search-and-replace.js', import.meta.url), 'utf8'), legacy);

test('regex mode matches the original', () => {
  const cases = [
    ['hello world', 'o', '0'], ['a.b.c', '.', '-'], ['2024-01-05', '(\\d+)-(\\d+)-(\\d+)', '$3.$2.$1'],
    ['foo bar foo', 'foo', '$&!'], ['line1\nline2', '\\n', ' | '], ['aaa', 'a+', 'b'], ['Cat cat', 'cat', 'dog'],
  ];
  for (const [t, s, r] of cases) {
    const ours = searchAndReplace(t, s, r);
    assert.equal(ours.output, legacy.searchAndReplace(t, s, r), `${t} / ${s} / ${r}`);
    assert.equal(ours.error, null);
  }
});

test('counts matches', () => {
  assert.equal(searchAndReplace('a b a b a', 'a', 'x').count, 3);
  assert.equal(searchAndReplace('abc', 'z', 'x').count, 0);
});

test('empty search leaves text unchanged', () => {
  assert.deepEqual(searchAndReplace('abc', '', 'x'), { output: 'abc', count: 0, error: null });
});

test('invalid regex reports an error instead of throwing', () => {
  const r = searchAndReplace('abc', '(', 'x');
  assert.equal(r.output, 'abc');
  assert.match(r.error, /Unterminated group|missing \)/i);
});

test('literal mode and case-insensitivity', () => {
  assert.equal(searchAndReplace('1+1=2 and 1+1', '1+1', '$1', { regex: false }).output, '$1=2 and $1');
  assert.equal(searchAndReplace('Cat cat CAT', 'cat', 'dog', { caseSensitive: false }).output, 'dog dog dog');
  assert.equal(searchAndReplace('a.b', '.', '-', { regex: false }).output, 'a-b');
});

test('replacement keeps text that looks like HTML as text', () => {
  assert.equal(searchAndReplace('x', 'x', '<b>y</b>').output, '<b>y</b>');
});

test('lookarounds and anchors', () => {
  assert.deepEqual(searchAndReplace('ab ac', 'a(?=b)', 'X'), { output: 'Xb ac', count: 1, error: null });
  assert.equal(searchAndReplace('one\ntwo', '^', '> ').output, legacy.searchAndReplace('one\ntwo', '^', '> '));
});
