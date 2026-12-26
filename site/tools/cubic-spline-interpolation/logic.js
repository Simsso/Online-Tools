import { evaluatePiecewise, piecewiseTex, roundTex, solve, signed } from '../../assets/js/interpolation-core.js';

export const BOUNDARIES = [
  ['natural', 'Natural'],
  ['quadratic', 'Quadratic'],
  ['notaknot', 'Not-a-knot'],
  ['periodic', 'Periodic'],
];

// Some boundary conditions need more points than given; they then reduce to an equivalent, solvable one.
// Returns { boundary, notice? }.
export function effectiveBoundary(boundary, pointCount) {
  if (boundary === 'notaknot' && pointCount === 3) {
    return { boundary: 'quadratic', notice: 'A not-a-knot spline needs at least four points. With three points it is the parabola through all of them, which is what is shown.' };
  }
  if ((boundary === 'notaknot' || boundary === 'quadratic') && pointCount === 2) {
    const name = boundary === 'notaknot' ? 'not-a-knot' : 'quadratic';
    return { boundary: 'natural', notice: `A ${name} spline needs at least three points. With two points the spline is the straight line through them, which is what is shown.` };
  }
  return { boundary: BOUNDARIES.some(([b]) => b === boundary) ? boundary : 'natural' };
}

// Cubic spline f_i(x) = a·x³ + b·x² + c·x + d. Pieces pass through neighboring points, first and second
// derivatives are continuous, and two boundary equations close the system:
//   natural: f'' = 0 at both ends; quadratic: first and last piece quadratic (a = 0);
//   notaknot: f''' continuous at the second and second-to-last point; periodic: f' and f'' equal at both ends.
// Details: https://timodenk.com/blog/cubic-spline-interpolation/
export function cubicSplineInterpolation(p, boundaryName, math) {
  const { boundary } = effectiveBoundary(boundaryName, p.length);
  const n = p.length - 1; // pieces
  const sol = 4 * n; // index of the right-hand side column
  const big = (v) => math.bignumber(v);
  const m = Array.from({ length: sol }, () => Array(sol + 1).fill(0));
  const x = p.map((q) => big(q.x));
  let row = 0;

  for (let i = 0; i < n; i++) { // through the points
    for (const k of [i, i + 1]) {
      m[row][4 * i] = math.pow(x[k], 3);
      m[row][4 * i + 1] = math.pow(x[k], 2);
      m[row][4 * i + 2] = x[k];
      m[row][4 * i + 3] = 1;
      m[row][sol] = big(p[k].y);
      row++;
    }
  }
  for (let i = 0; i < n - 1; i++, row++) { // first derivative continuous
    const xi = x[i + 1];
    m[row][4 * i] = math.multiply(3, math.pow(xi, 2));
    m[row][4 * i + 1] = math.multiply(2, xi);
    m[row][4 * i + 2] = 1;
    m[row][4 * i + 4] = math.multiply(-3, math.pow(xi, 2));
    m[row][4 * i + 5] = math.multiply(-2, xi);
    m[row][4 * i + 6] = -1;
  }
  for (let i = 0; i < n - 1; i++, row++) { // second derivative continuous
    const xi = x[i + 1];
    m[row][4 * i] = math.multiply(6, xi);
    m[row][4 * i + 1] = 2;
    m[row][4 * i + 4] = math.multiply(-6, xi);
    m[row][4 * i + 5] = -2;
  }

  const last = sol - 4; // first column of the last piece
  switch (boundary) {
    case 'quadratic':
      m[row++][0] = 1;
      m[row][last] = 1;
      break;
    case 'notaknot':
      m[row][0] = 1; m[row++][4] = -1;
      m[row][last - 4] = 1; m[row][last] = -1;
      break;
    case 'periodic': {
      // entries are added, not assigned: with a single piece the first and last piece share their columns
      const add = (col, v) => { m[row][col] = math.add(m[row][col], v); };
      add(0, math.multiply(3, math.pow(x[0], 2)));
      add(1, math.multiply(2, x[0]));
      add(2, 1);
      add(last, math.multiply(-3, math.pow(x[n], 2)));
      add(last + 1, math.multiply(-2, x[n]));
      add(last + 2, -1);
      row++;
      add(0, math.multiply(6, x[0]));
      add(1, 2);
      add(last, math.multiply(-6, x[n]));
      add(last + 1, -2);
      break;
    }
    default: // natural
      m[row][0] = math.multiply(6, x[0]);
      m[row++][1] = 2;
      m[row][last] = math.multiply(6, x[n]);
      m[row][last + 1] = 2;
  }

  const c = solve(m, math);
  return Array.from({ length: n }, (_, i) => ({
    a: c[4 * i], b: c[4 * i + 1], c: c[4 * i + 2], d: c[4 * i + 3],
    range: { xmin: p[i].x, xmax: p[i + 1].x },
  }));
}

export const evaluate = (pieces, x) => evaluatePiecewise(pieces, x, (q, t) => ((q.a * t + q.b) * t + q.c) * t + q.d);

export function compute(points, boundary, math) {
  const pieces = cubicSplineInterpolation(points, boundary, math);
  let { notice } = effectiveBoundary(boundary, points.length);
  if (boundary === 'periodic' && points[0].y !== points[points.length - 1].y) {
    notice = 'The first and last point have different y-values, so the curve is not truly periodic: only the first and second derivatives match at both ends.';
  }
  return {
    pieces,
    notice,
    tex: piecewiseTex(pieces, (q) => `${roundTex(q.a)} \\cdot x^3 + ${roundTex(q.b)} \\cdot x^2 + ${roundTex(q.c)} \\cdot x + ${roundTex(q.d)}`),
    evaluate: (x) => evaluate(pieces, x),
    latexPlots: pieces.map((q) => `\\addplot [domain=${q.range.xmin}:${q.range.xmax}] {${signed(q.a)}*x^3 ${signed(q.b)}*x^2 ${signed(q.c)}*x ${signed(q.d)}};`),
  };
}
