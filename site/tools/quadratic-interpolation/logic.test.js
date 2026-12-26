import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as math from 'mathjs';
import { quadraticInterpolation, compute } from './logic.js';
import { processPoints } from '../../assets/js/interpolation-core.js';

// The original implementation, for comparison.
const legacy = vm.createContext({ math });
vm.runInContext(readFileSync(new URL('../../../tests/legacy/quadratic-interpolation.js', import.meta.url), 'utf8'), legacy);

const sets = [
  [[-1.5, -1.2], [-0.2, 0], [1, 0.1], [5, 1], [7, 0], [10, 1.2]],
  [[0, 0], [1, 1]],
  [[0, 1], [2, 5], [3, 2]],
  [[-10, 3], [-3, -2], [0, 0], [0.5, 4], [8, 8], [20, -1]],
].map((s) => s.map(([x, y]) => ({ x, y })));

const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

test('matches the original implementation', () => {
  for (const set of sets) {
    const ours = quadraticInterpolation(processPoints(set), math);
    const theirs = legacy.quadraticInterpolation(legacy.processPoints(set.map((p) => ({ ...p }))));
    assert.equal(ours.length, theirs.length);
    ours.forEach((p, i) => {
      for (const k of ['a', 'b', 'c']) assert.ok(close(p[k], theirs[i][k]), `${k}: ${p[k]} vs ${theirs[i][k]}`);
      assert.deepEqual(p.range, { ...theirs[i].range });
    });
  }
});

test('passes through all points, first piece is linear, derivative is continuous', () => {
  for (const set of sets) {
    const pts = processPoints(set);
    const { pieces, evaluate } = compute(pts, math);
    for (const p of pts) assert.ok(close(evaluate(p.x), p.y));
    assert.ok(Math.abs(pieces[0].a) < 1e-12);
    for (let i = 1; i < pieces.length; i++) {
      const x = pieces[i].range.xmin, l = pieces[i - 1], r = pieces[i];
      assert.ok(close(2 * l.a * x + l.b, 2 * r.a * x + r.b));
    }
    assert.equal(evaluate(pts[0].x - 1), undefined);
  }
});

test('LaTeX plots use proper signs', () => {
  const { latexPlots } = compute(processPoints(sets[2]), math);
  for (const p of latexPlots) assert.doesNotMatch(p, /\+-|--/);
});
