import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parseMatrix, parseNumber, solve, Fraction } from './logic.js';

const legacy = vm.createContext({});
vm.runInContext(readFileSync(new URL('../../../tests/legacy/gaussian-elimination.js', import.meta.url), 'utf8'), legacy);

const str = (fs) => fs.map(String);

test('example from the original tool', () => {
  const r = solve(parseMatrix('1 2 3\n4 5 6'));
  assert.equal(r.type, 'unique');
  assert.deepEqual(str(r.values), ['-1', '2']);
});

test('matches the original solver on regular systems', () => {
  const systems = [
    '2 1 -1 8\n-3 -1 2 -11\n-2 1 2 -3',
    '0 1 2\n1 0 3', // needs a row swap
    '1 1 1 6\n0 2 5 -4\n2 5 -1 27',
    '4 -2 1 11\n-2 4 -2 -16\n1 -2 4 17',
  ];
  for (const s of systems) {
    const ours = solve(parseMatrix(s)).values.map((v) => v.toNumber());
    const theirs = legacy.solveMatrix(s.split('\n').map((l) => l.split(' ').map(Number)));
    ours.forEach((v, i) => assert.ok(Math.abs(v - theirs[i]) < 1e-9, `${s}: ${v} vs ${theirs[i]}`));
  }
});

test('exact fractions', () => {
  const r = solve(parseMatrix('3 1\n'));
  assert.deepEqual(str(r.values), ['1/3']);
  assert.equal(r.values[0].toDecimal(), '0.3333333333');
  assert.deepEqual(str(solve(parseMatrix('0.1 0.2 0.3\n0.4 0.5 0.6')).values), ['-1', '2']);
});

test('singular systems: none and infinitely many solutions', () => {
  assert.equal(solve(parseMatrix('1 1 2\n2 2 5')).type, 'none');
  const inf = solve(parseMatrix('1 1 2\n2 2 4'));
  assert.equal(inf.type, 'infinite');
  assert.deepEqual(inf.free, [1]);
  assert.equal(String(inf.expressions[0].constant), '2');
  assert.equal(String(inf.expressions[0].terms[0].coefficient), '-1');
  assert.equal(solve(parseMatrix('0 0 0\n0 0 0')).type, 'infinite');
});

test('non-square systems', () => {
  assert.deepEqual(str(solve(parseMatrix('1 0 1\n0 1 2\n1 1 3')).values), ['1', '2']); // overdetermined, consistent
  assert.equal(solve(parseMatrix('1 0 1\n0 1 2\n1 1 4')).type, 'none');
  assert.equal(solve(parseMatrix('1 2 3 4')).type, 'infinite'); // underdetermined
});

test('input parsing', () => {
  assert.deepEqual(parseMatrix('  1   2  3 \n\n 4\t5 6\n').map(str), [['1', '2', '3'], ['4', '5', '6']]);
  assert.deepEqual(parseMatrix('1, 2 | 3').map(str), [['1', '2', '3']]);
  assert.equal(String(parseNumber('−1.5')), '-3/2');
  assert.equal(String(parseNumber('2e3')), '2000');
  assert.equal(String(parseNumber('.25')), '1/4');
  assert.equal(String(parseNumber('1/3')), '1/3');
  for (const bad of ['abc', '1/0', '.', '-', '1e', '1..2']) assert.equal(parseNumber(bad), null, bad);
  assert.throws(() => parseMatrix('1 2 3\n4 5'), /Row 2 has 2 values/);
  assert.throws(() => parseMatrix('1 x 3'), /"x" in row 1/);
  assert.throws(() => parseMatrix('5\n6'), /at least two values/);
  assert.throws(() => parseMatrix('  \n '), /Enter a matrix/);
});

test('Fraction normalizes signs and reduces', () => {
  const f = new Fraction(4n, -6n);
  assert.equal(String(f), '-2/3');
  assert.equal(String(f.add(new Fraction(2n, 3n))), '0');
});
