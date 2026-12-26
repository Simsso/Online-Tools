import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { floatToBits, doubleToBits, bitsToFloat, bitsToDouble, bitsToHex, decode, exactDecimal, classify, parseInput, formatValue, bitRole } from './logic.js';

const legacy = vm.createContext({});
vm.runInContext(readFileSync(new URL('../../../tests/legacy/ieee-754-floating-point.js', import.meta.url), 'utf8'), legacy);

const samples = [0, -0, 1, -1, 0.1, 1 / 3, 3.14159, 1e-40, 5e-324, 1.7976931348623157e308, 123456789, Infinity, -Infinity, NaN, 2 ** -126, -2.5];

test('bit strings match the original implementation', () => {
  for (const v of samples) {
    assert.equal(floatToBits(v), legacy.floatToIEEE(v), `float ${v}`);
    if (!Number.isNaN(v)) assert.equal(doubleToBits(v), legacy.doubleToIEEE(v), `double ${v}`); // NaN payload byte order may differ
  }
});

test('known encodings', () => {
  assert.equal(floatToBits(1), '00111111100000000000000000000000');
  assert.equal(bitsToHex(floatToBits(1)), '0x3F800000');
  assert.equal(bitsToHex(doubleToBits(-2)), '0xC000000000000000');
  assert.equal(bitsToHex(doubleToBits(0.1)), '0x3FB999999999999A');
});

test('round trip', () => {
  for (const v of samples) {
    if (Number.isNaN(v)) continue;
    assert.ok(Object.is(bitsToDouble(doubleToBits(v)), v));
    assert.ok(Object.is(bitsToFloat(floatToBits(v)), Math.fround(v)));
  }
});

test('decode fields', () => {
  const d = decode('float', floatToBits(-6.5));
  assert.equal(d.sign, 1);
  assert.equal(d.exponent, 2);
  assert.equal(d.kind, 'normal');
  assert.equal(decode('double', doubleToBits(5e-324)).kind, 'subnormal');
  assert.equal(decode('double', doubleToBits(-0)).kind, 'zero');
  assert.equal(decode('float', floatToBits(Infinity)).kind, 'infinity');
  assert.equal(decode('float', floatToBits(NaN)).kind, 'nan');
});

test('exact decimal expansion', () => {
  assert.equal(exactDecimal('float', floatToBits(0.1)), '0.100000001490116119384765625');
  assert.equal(exactDecimal('double', doubleToBits(0.5)), '0.5');
  assert.equal(exactDecimal('double', doubleToBits(-3)), '-3');
  assert.equal(exactDecimal('double', doubleToBits(2 ** 70)), (2n ** 70n).toString());
  assert.equal(exactDecimal('double', doubleToBits(-0)), '-0');
  assert.match(exactDecimal('double', doubleToBits(5e-324)), /^0\.0{323}4940656458412/);
});

test('roles, classify, parse, format', () => {
  assert.deepEqual([0, 1, 8, 9].map((i) => bitRole('float', i)), ['sign', 'exponent', 'exponent', 'mantissa']);
  assert.deepEqual([0, 11, 12].map((i) => bitRole('double', i)), ['sign', 'exponent', 'mantissa']);
  assert.deepEqual([NaN, 0, -0, Infinity, -Infinity, 2].map(classify), ['nan', 'positive-0', 'negative-0', 'positive-inf', 'negative-inf', 'number']);
  assert.ok(Object.is(parseInput('−0'), -0));
  assert.equal(parseInput('-inf'), -Infinity);
  assert.equal(parseInput('1.5abc'), 1.5);
  assert.ok(Number.isNaN(parseInput('abc')));
  assert.equal(formatValue(-0), '-0');
});
