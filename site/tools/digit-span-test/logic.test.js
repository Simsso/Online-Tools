import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { DigitSpanTest, targetSequence, generateSequence } from './logic.js';

const legacy = vm.createContext({ document: {} });
vm.runInContext(readFileSync(new URL('../../../tests/legacy/digit-span-test.js', import.meta.url), 'utf8') + ';this.DigitSpanTest = DigitSpanTest;', legacy);

test('target order per mode matches the original', () => {
  const t = new legacy.DigitSpanTest({ startingLength: 6 });
  const seq = t.getSequence();
  const M = legacy.DigitSpanTest.modes;
  assert.deepEqual(targetSequence(seq, 'forward'), [...t.getTargetSequence(M.DEFAULT)]);
  assert.deepEqual(targetSequence(seq, 'reversed'), [...t.getTargetSequence(M.REVERSED)]);
  assert.deepEqual(targetSequence(seq, 'ordered'), [...t.getTargetSequence(M.ORDERED)]);
  assert.deepEqual(targetSequence(['1', '5', '3', '2'], 'reversed'), ['2', '3', '5', '1']);
  assert.deepEqual(targetSequence(['1', '5', '3', '2'], 'ordered'), ['1', '2', '3', '5']);
  assert.throws(() => targetSequence(['1'], 'nope'));
});

test('starting length and next()', () => {
  const t = new DigitSpanTest({ length: 4 });
  assert.equal(t.sequence.length, 4);
  t.next();
  assert.equal(t.sequence.length, 5);
  assert.ok(t.sequence.every((s) => /^\d$/.test(s)));
});

test('enter() ignores non-symbols, detects wrong and complete', () => {
  let i = 0;
  const seq = [0.15, 0.55, 0.35, 0.25]; // -> 1 5 3 2
  const t = new DigitSpanTest({ length: 4, random: () => seq[i++] });
  assert.deepEqual(t.sequence, ['1', '5', '3', '2']);
  assert.equal(t.enter('x', 'reversed'), 'ignored');
  assert.equal(t.enter('2', 'reversed'), 'correct');
  assert.equal(t.enter('3', 'reversed'), 'correct');
  assert.equal(t.enter('5', 'reversed'), 'correct');
  assert.equal(t.enter('1', 'reversed'), 'complete');
  t.newSequence();
  assert.equal(t.enter(t.sequence[0] === '9' ? '8' : '9', 'forward'), 'wrong');
});

test('generateSequence uses all symbols', () => {
  const seen = new Set(generateSequence(2000));
  assert.equal(seen.size, 10);
});
