import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describeKey } from './logic.js';

const legacy = vm.createContext({});
vm.runInContext(readFileSync(new URL('../../../tests/legacy/key-code.js', import.meta.url), 'utf8'), legacy);

const ev = { key: 'A', keyCode: 65, code: 'KeyA', location: 0, shiftKey: true, ctrlKey: true, altKey: false, metaKey: false, repeat: false };

test('key and keyCode as in the original', () => {
  const d = describeKey(ev);
  assert.equal(d.key, legacy.getKey(ev));
  assert.equal(d.keyCode, legacy.getKeyCode(ev));
});

test('code, location, modifiers and combo', () => {
  assert.deepEqual(describeKey(ev), { key: 'A', keyCode: 65, code: 'KeyA', location: 'standard', modifiers: ['Ctrl', 'Shift'], repeat: false, combo: 'Ctrl + Shift + A' });
  assert.equal(describeKey({ key: 'Shift', keyCode: 16, code: 'ShiftRight', location: 2, shiftKey: true }).combo, 'Shift');
  assert.equal(describeKey({ key: 'Shift', keyCode: 16, code: 'ShiftRight', location: 2, shiftKey: true }).location, 'right');
  assert.equal(describeKey({ key: ' ', keyCode: 32, code: 'Space', location: 0 }).combo, 'Space');
  assert.equal(describeKey({ key: '1', keyCode: 97, code: 'Numpad1', location: 3 }).location, 'numpad');
});
