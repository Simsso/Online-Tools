import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { decimalToBinary } from './logic.js';

const legacy = vm.createContext({});
vm.runInContext(readFileSync(new URL('../../../tests/legacy/decimal-to-binary-conversion.js', import.meta.url), 'utf8'), legacy);

test('matches the original for ordinary integers', () => {
  for (const d of ['0', '1', '2', '42', '255', '1024', '-5', '123456789']) {
    assert.equal(decimalToBinary(d).binary, legacy.decimalToBinary(d), d);
  }
});

test('is exact beyond 2^53', () => {
  const big = 2n ** 80n + 1n;
  assert.equal(decimalToBinary(big.toString()).binary, big.toString(2));
  assert.equal(decimalToBinary('9007199254740993').binary, (9007199254740993n).toString(2));
});

test('fractions', () => {
  assert.deepEqual(decimalToBinary('5.25'), { binary: '101.01', exact: true });
  assert.deepEqual(decimalToBinary('.5'), { binary: '0.1', exact: true });
  assert.deepEqual(decimalToBinary('-0.125'), { binary: '-0.001', exact: true });
  const tenth = decimalToBinary('0.1', 8);
  assert.deepEqual(tenth, { binary: '0.00011001', exact: false });
  assert.deepEqual(decimalToBinary('3.000'), { binary: '11', exact: true });
});

test('separators and sign', () => {
  assert.equal(decimalToBinary('1 000').binary, (1000).toString(2));
  assert.equal(decimalToBinary('+7').binary, '111');
  assert.equal(decimalToBinary('-0').binary, '0');
});

test('rejects non-numbers', () => {
  for (const s of ['', 'abc', '1e3', '12a', '.', '-', '1.2.3', '0x10']) assert.equal(decimalToBinary(s), null, s);
});
