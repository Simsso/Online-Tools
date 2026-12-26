import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { noteAt, nextNote, parseAnswer, isCorrect, MIN_POS, MAX_POS } from './logic.js';

// configToNote() from the original page script, extracted verbatim.
const adapter = readFileSync(new URL('../../../tests/legacy/piano-note-practice.adapter.js', import.meta.url), 'utf8');
const body = adapter.slice(adapter.indexOf('function configToNote'), adapter.indexOf('// state'));
const legacyConfigToNote = new Function(`const notes = ['c', 'd', 'e', 'f', 'g', 'a', 'b']; ${body}; return configToNote;`)();

test('note names match the original for every position and clef', () => {
  for (let pos = 0; pos <= 18; pos++) {
    for (const bass of [true, false]) assert.equal(noteAt(bass, pos), legacyConfigToNote(bass, pos), `${bass} ${pos}`);
  }
});

test('known staff positions', () => {
  // treble clef: bottom line (pos 13) is E, middle line (pos 9) is B, top line (pos 5) is F
  assert.equal(noteAt(false, 13), 'e');
  assert.equal(noteAt(false, 9), 'b');
  assert.equal(noteAt(false, 5), 'f');
  // bass clef: bottom line is G, top line is A
  assert.equal(noteAt(true, 13), 'g');
  assert.equal(noteAt(true, 5), 'a');
});

test('nextNote stays in range and never repeats the same note', () => {
  let prev = { clef: null, pos: null };
  for (let i = 0; i < 2000; i++) {
    const n = nextNote({ prevClef: prev.clef, prevPos: prev.pos });
    assert.ok(n.pos >= MIN_POS && n.pos <= MAX_POS, String(n.pos));
    if (n.clef === prev.clef) assert.notEqual(n.pos, prev.pos);
    prev = n;
  }
  assert.equal(nextNote({ bass: false, treble: false }).clef, 'blank');
  assert.equal(nextNote({ bass: true, treble: false }).clef, 'bass');
  assert.equal(nextNote({ bass: false, treble: true }).clef, 'treble');
});

test('answers', () => {
  assert.equal(parseAnswer(' H '), 'b');
  assert.equal(parseAnswer('C'), 'c');
  assert.ok(isCorrect('E', 'treble', 13));
  assert.ok(isCorrect('h', 'treble', 9)); // treble middle line is B
  assert.ok(!isCorrect('e', 'blank', 13));
});
