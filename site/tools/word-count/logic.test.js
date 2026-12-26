import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as wc from './logic.js';

const legacy = vm.createContext({});
vm.runInContext(readFileSync(new URL('../../../tests/legacy/word-count.js', import.meta.url), 'utf8'), legacy);

test('matches the original on simple single-line text', () => {
  for (const s of ['Hello world.', 'One two three four. Five six!', 'a b c', 'Is this it? Yes. "Quoted."']) {
    assert.equal(wc.countWords(s), legacy.countWords(s), s);
    assert.equal(wc.countSentences(s), legacy.countSentences(s), s);
    assert.equal(wc.countChars(s), legacy.countChars(s), s);
  }
});

test('words: newlines, tabs, repeated whitespace, whitespace only', () => {
  assert.equal(wc.countWords(''), 0);
  assert.equal(wc.countWords('   \n\t '), 0); // original said 1
  assert.equal(wc.countWords('a\nb\nc'), 3); // original said 2
  assert.equal(wc.countWords('a\tb  c\n\n d'), 4);
});

test('characters count code points', () => {
  assert.equal(wc.countChars('a😀b'), 3);
  assert.equal(wc.countCharsWithoutSpaces('a b\nc'), 3);
});

test('unique words ignore case and surrounding punctuation', () => {
  assert.equal(wc.countUniqueWords('The cat, the CAT. "the" dog!'), 3);
  assert.equal(wc.countUniqueWords('--- ...'), 0);
  assert.equal(wc.countUniqueWords("don't dont"), 2);
});

test('sentences and paragraphs', () => {
  assert.equal(wc.countSentences(''), 0);
  assert.equal(wc.countSentences('   '), 0);
  assert.equal(wc.countSentences('Hi. How are you? Fine'), 3);
  assert.equal(wc.countSentences('Pi is 3.14 roughly.'), 1);
  assert.equal(wc.countParagraphs(''), 0);
  assert.equal(wc.countParagraphs('a\nb'), 2);
  assert.equal(wc.countParagraphs('a\n\n\n\nb\n  \n'), 2);
});

test('formatting', () => {
  assert.equal(wc.plural(1, 'word'), '1 word');
  assert.equal(wc.plural(1200, 'word'), '1,200 words');
  assert.equal(wc.formatReadingTime(0), '0 sec');
  assert.equal(wc.formatReadingTime(1 / 238), '1 sec');
  assert.equal(wc.formatReadingTime(2.5), '2 min 30 sec');
});
