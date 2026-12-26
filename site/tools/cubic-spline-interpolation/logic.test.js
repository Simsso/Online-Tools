import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as math from 'mathjs';
import { cubicSplineInterpolation, compute, effectiveBoundary } from './logic.js';
import { processPoints } from '../../assets/js/interpolation-core.js';

const legacy = vm.createContext({ math });
vm.runInContext(readFileSync(new URL('../../../tests/legacy/cubic-spline-interpolation.js', import.meta.url), 'utf8'), legacy);

const sets = [
  [[-1.5, -1.2], [-0.2, 0], [1, 0.5], [5, 1], [10, 1.2], [15, 2], [20, 1]],
  [[0, 0], [1, 1]],
  [[0, 1], [2, 5], [3, 2]],
  [[0, 0], [1, 1], [2, 0], [3, 1]],
  [[-10, 3], [-3, -2], [0, 0], [0.5, 4], [8, 8], [20, 3]],
].map((s) => s.map(([x, y]) => ({ x, y })));
const boundaries = ['natural', 'quadratic', 'notaknot', 'periodic'];
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

test('matches the original implementation where it was correct', () => {
  let compared = 0;
  for (const set of sets) {
    for (const b of boundaries) {
      // the original was wrong (2 points) or singular (3 points) for not-a-knot, singular for quadratic with 2 points,
      // and wrong for periodic with 2 points (boundary entries overwrote each other)
      if ((b === 'notaknot' && set.length < 4) || (b !== 'natural' && set.length < 3)) continue;
      const ours = cubicSplineInterpolation(processPoints(set), b, math);
      const theirs = legacy.cubicSplineInterpolation(legacy.processPoints(set.map((p) => ({ ...p }))), b);
      ours.forEach((q, i) => {
        for (const k of ['a', 'b', 'c', 'd']) assert.ok(close(q[k], theirs[i][k], 1e-7), `${b} ${k}: ${q[k]} vs ${theirs[i][k]}`);
      });
      compared++;
    }
  }
  assert.ok(compared >= 14);
});

test('spline properties hold for every boundary condition and point count', () => {
  for (const set of sets) {
    const pts = processPoints(set);
    for (const b of boundaries) {
      const { pieces, evaluate } = compute(pts, b, math);
      const d1 = (q, x) => 3 * q.a * x * x + 2 * q.b * x + q.c;
      const d2 = (q, x) => 6 * q.a * x + 2 * q.b;
      for (const p of pts) assert.ok(close(evaluate(p.x), p.y, 1e-8), `${b}: f(${p.x}) = ${evaluate(p.x)}`);
      for (let i = 1; i < pieces.length; i++) {
        const x = pieces[i].range.xmin;
        assert.ok(close(d1(pieces[i - 1], x), d1(pieces[i], x), 1e-7), `${b}: f' at ${x}`);
        assert.ok(close(d2(pieces[i - 1], x), d2(pieces[i], x), 1e-7), `${b}: f'' at ${x}`);
      }
      const first = pieces[0], last = pieces[pieces.length - 1], x0 = pts[0].x, xn = pts[pts.length - 1].x;
      const eff = effectiveBoundary(b, pts.length).boundary;
      if (eff === 'natural') { assert.ok(Math.abs(d2(first, x0)) < 1e-8); assert.ok(Math.abs(d2(last, xn)) < 1e-8); }
      if (eff === 'quadratic') { assert.ok(Math.abs(first.a) < 1e-10); assert.ok(Math.abs(last.a) < 1e-10); }
      if (eff === 'notaknot') { assert.ok(close(pieces[0].a, pieces[1].a)); assert.ok(close(last.a, pieces[pieces.length - 2].a)); }
      if (eff === 'periodic') { assert.ok(close(d1(first, x0), d1(last, xn), 1e-7)); assert.ok(close(d2(first, x0), d2(last, xn), 1e-7)); }
    }
  }
});

test('too few points fall back with a notice', () => {
  const two = processPoints(sets[1]), three = processPoints(sets[2]);
  const line = compute(two, 'notaknot', math);
  assert.match(line.notice, /at least three points/);
  assert.ok(close(line.evaluate(0.5), 0.5));
  assert.match(compute(two, 'quadratic', math).notice, /at least three points/);
  const parabola = compute(three, 'notaknot', math);
  assert.match(parabola.notice, /at least four points/);
  assert.ok(Math.abs(parabola.pieces[0].a) < 1e-12 && close(parabola.pieces[0].b, parabola.pieces[1].b));
  assert.equal(compute(processPoints(sets[3]), 'notaknot', math).notice, undefined);
  assert.match(compute(processPoints(sets[0]), 'periodic', math).notice, /not truly periodic/);
  const periodicLine = compute(two, 'periodic', math); // a single piece with equal end derivatives is a line
  assert.ok(Math.abs(periodicLine.pieces[0].a) < 1e-12 && Math.abs(periodicLine.pieces[0].b) < 1e-12);
});
