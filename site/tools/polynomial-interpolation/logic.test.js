import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as math from 'mathjs';
import { polynomialInterpolation, compute, equationTex } from './logic.js';
import { processPoints } from '../../assets/js/interpolation-core.js';

const legacy = vm.createContext({ math });
vm.runInContext(readFileSync(new URL('../../../tests/legacy/polynomial-interpolation.js', import.meta.url), 'utf8'), legacy);

const sets = [
  [[-1.5, -1.2], [-0.2, 0], [1, 0.5], [5, 1], [10, 1.2]],
  [[0, 0], [1, 1]],
  [[1, 2], [2, 4], [3, 6]],
  [[-3, 9], [0, 0], [3, 9]],
  [[-10, 3], [-3, -2], [0, 0], [0.5, 4], [8, 8], [20, -1], [21, 0]],
].map((s) => s.map(([x, y]) => ({ x, y })));

const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

test('matches the original implementation', () => {
  for (const set of sets) {
    const ours = polynomialInterpolation(processPoints(set), math);
    const theirs = legacy.polynomialInterpolation(legacy.processPoints(set.map((p) => ({ ...p })))).map((c) => Number(c.toString()));
    assert.equal(ours.length, theirs.length);
    ours.forEach((c, i) => assert.ok(close(c, theirs[i]), `${c} vs ${theirs[i]}`));
  }
});

test('passes through all points and is defined everywhere', () => {
  for (const set of sets) {
    const pts = processPoints(set);
    const { evaluate } = compute(pts, math);
    for (const p of pts) assert.ok(Math.abs(evaluate(p.x) - p.y) < 1e-6, `${evaluate(p.x)} vs ${p.y}`);
    assert.ok(Number.isFinite(evaluate(1000)));
  }
});

test('equation omits zero coefficients', () => {
  assert.equal(equationTex([1, 0, 0]), 'f(x) = 1.0000 \\cdot x^{2}');
  assert.equal(equationTex([0, 2, 0]), 'f(x) = 2.0000 \\cdot x');
  assert.equal(equationTex([0, 0, 0]), 'f(x) = 0');
  assert.equal(equationTex([1, -3, 1e-40]), 'f(x) = 1.0000 \\cdot x^{2} - 3.0000 \\cdot x');
});

test('LaTeX plot uses proper signs', () => {
  const { latexPlots } = compute(processPoints(sets[3]), math);
  assert.equal(latexPlots.length, 1);
  assert.match(latexPlots[0], /^\\addplot \[domain=-3:3\] \{\+1\*x\^2 [+-]0\*x\^1 [+-]0\*x\^0\};$/);
});
