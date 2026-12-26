import test from 'node:test';
import assert from 'node:assert/strict';
import * as math from 'mathjs';
import { parsePoints, processPoints, getMinMax, boundingBox, rref, solve, roundTex, signed, piecewiseTex, InterpolationError } from '../../site/assets/js/interpolation-core.js';

const code = (fn) => { try { fn(); } catch (e) { return e instanceof InterpolationError ? e.code : e.message; } return null; };

test('parsePoints', () => {
  assert.deepEqual(parsePoints(' 1 2\n\n -.5\t−3 \n4;5\n'), [{ x: 1, y: 2 }, { x: -0.5, y: -3 }, { x: 4, y: 5 }]);
  assert.equal(code(() => parsePoints('1,5')), 'ParseError'); // European decimal comma is not split into a point
  assert.equal(code(() => parsePoints('1 2 3')), 'ParseError');
  assert.equal(code(() => parsePoints('1 a')), 'ParseError');
  assert.equal(code(() => parsePoints('   ')), 'ParseError');
});

test('processPoints sorts, dedupes and validates', () => {
  assert.deepEqual(processPoints([{ x: 3, y: 1 }, { x: 1, y: 2 }, { x: 3, y: 1 }]), [{ x: 1, y: 2 }, { x: 3, y: 1 }]);
  assert.equal(code(() => processPoints([{ x: 1, y: 2 }, { x: 1, y: 3 }])), 'SameXDifferentY');
  assert.equal(code(() => processPoints([{ x: 1, y: 2 }, { x: 1, y: 2 }])), 'NotEnoughPoints');
});

test('boundingBox pads and handles flat data', () => {
  assert.deepEqual(boundingBox({ minX: 0, maxX: 10, minY: 0, maxY: 5 }, false), [-2, 6, 12, -1]);
  const [l, t, r, b] = boundingBox({ minX: 0, maxX: 10, minY: 2, maxY: 2 }, false);
  assert.ok(t > 2 && b < 2 && l < 0 && r > 10);
  const sq = boundingBox(getMinMax([{ x: 0, y: 0 }, { x: 10, y: 2 }]), true);
  assert.ok(Math.abs((sq[2] - sq[0]) - (sq[1] - sq[3])) < 1e-12);
});

test('rref solves and detects singular systems', () => {
  assert.deepEqual(solve([[1, 2, 3], [4, 5, 6]], math), [-1, 2]);
  assert.deepEqual(solve([[0, 1, 2], [1, 0, 3]], math), [3, 2]);
  assert.equal(code(() => rref([[1, 1, 2], [2, 2, 4]], math)), 'Singular');
  assert.equal(code(() => rref([[1, 1, 2], [2, 2, 5]], math)), 'Singular');
});

test('formatting helpers', () => {
  assert.equal(roundTex(1), '1.0000');
  assert.equal(roundTex(12345), '1.2345 \\cdot 10^{4}');
  assert.equal(roundTex(-0.00123), '-1.2300 \\cdot 10^{-3}');
  assert.equal(signed(2.5), '+2.5');
  assert.equal(signed(-2.5), '-2.5');
  assert.equal(piecewiseTex([{ range: { xmin: 0, xmax: 1 } }, { range: { xmin: 1, xmax: 2 } }], () => 'a + -b'),
    'f(x) = \\begin{cases}a - b, & \\text{if } x \\in [0, 1], \\\\ a - b, & \\text{if } x \\in (1, 2].\\end{cases}');
});
