import test from 'node:test';
import assert from 'node:assert/strict';
import { TypingSpeed, isCountedKey } from './logic.js';

test('rate uses n − 1 intervals', () => {
  const s = new TypingSpeed();
  s.add(0);
  assert.equal(s.perSecond(), null);
  s.add(500);
  assert.equal(s.perSecond(), 2);
  s.add(1000);
  assert.equal(s.perSecond(), 2, 'three keys in one second at a steady pace is 2 per second');
});

test('needs a time span', () => {
  const s = new TypingSpeed();
  s.add(10); s.add(10);
  assert.equal(s.available(), false);
});

test('modifier keys are not counted', () => {
  assert.equal(isCountedKey('Shift'), false);
  assert.equal(isCountedKey('a'), true);
  assert.equal(isCountedKey('Backspace'), true);
});
