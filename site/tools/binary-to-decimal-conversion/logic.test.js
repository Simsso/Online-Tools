import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { binaryToDecimal } from './logic.js';

const legacy = vm.createContext({});
vm.runInContext(readFileSync(new URL('../../../tests/legacy/binary-to-decimal-conversion.js', import.meta.url), 'utf8'), legacy);

test('matches the original for ordinary integers', () => {
  for (const b of ['0', '1', '10', '101', '11111111', '1000000000', '-101']) {
    assert.equal(binaryToDecimal(b), String(legacy.binaryToDecimal(b)), b);
  }
});

test('is exact beyond 2^53', () => {
  assert.equal(binaryToDecimal('1' + '0'.repeat(64)), (2n ** 64n).toString());
  assert.equal(binaryToDecimal('1'.repeat(100)), (2n ** 100n - 1n).toString());
});

test('prefix, separators, sign, fractions', () => {
  assert.equal(binaryToDecimal('0b1010'), '10');
  assert.equal(binaryToDecimal('1111 0000'), '240');
  assert.equal(binaryToDecimal('1_0000_0000'), '256');
  assert.equal(binaryToDecimal('+11'), '3');
  assert.equal(binaryToDecimal('101.01'), '5.25');
  assert.equal(binaryToDecimal('.1'), '0.5');
  assert.equal(binaryToDecimal('0.001'), '0.125');
  assert.equal(binaryToDecimal('-0'), '0');
  assert.equal(binaryToDecimal('1.000'), '1');
});

test('rejects anything that is not binary (the original parsed "123" as 1)', () => {
  for (const s of ['', ' ', '123', '2', '10a', '1.2', '.', '-', '0x1', '1e5', '1.0.1']) assert.equal(binaryToDecimal(s), null, s);
});
