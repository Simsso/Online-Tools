import { evaluatePiecewise, piecewiseTex, roundTex, solve, signed } from '../../assets/js/interpolation-core.js';

// Piecewise quadratic f_i(x) = a·x² + b·x + c through neighboring points with continuous first derivative.
// The missing condition is that the first piece is linear (a_0 = 0). math: math.js instance (BigNumber precision).
export function quadraticInterpolation(points, math) {
  const n = points.length - 1; // number of pieces
  const unknowns = 3 * n;
  const big = (v) => math.bignumber(v);
  const m = Array.from({ length: unknowns }, () => Array(unknowns + 1).fill(0));

  // each piece passes through its two points
  for (let j = 0, row = 0; j < n; j++, row += 2) {
    for (const [k, p] of [[0, points[j]], [1, points[j + 1]]]) {
      m[row + k][3 * j] = math.pow(big(p.x), 2);
      m[row + k][3 * j + 1] = big(p.x);
      m[row + k][3 * j + 2] = 1;
      m[row + k][unknowns] = big(p.y);
    }
  }
  // first derivatives of neighboring pieces agree at the inner points
  for (let j = 0, row = 2 * n; j < n - 1; j++, row++) {
    const x = big(points[j + 1].x);
    m[row][3 * j] = math.multiply(2, x);
    m[row][3 * j + 1] = 1;
    m[row][3 * j + 3] = math.multiply(-2, x);
    m[row][3 * j + 4] = -1;
  }
  // boundary condition: first piece is linear
  m[unknowns - 1][0] = 1;

  const c = solve(m, math);
  return Array.from({ length: n }, (_, j) => ({
    a: c[3 * j], b: c[3 * j + 1], c: c[3 * j + 2],
    range: { xmin: points[j].x, xmax: points[j + 1].x },
  }));
}

export const evaluate = (pieces, x) => evaluatePiecewise(pieces, x, (p, t) => p.a * t * t + p.b * t + p.c);

export function compute(points, math) {
  const pieces = quadraticInterpolation(points, math);
  return {
    pieces,
    tex: piecewiseTex(pieces, (p) => `${roundTex(p.a)} \\cdot x^2 + ${roundTex(p.b)} \\cdot x + ${roundTex(p.c)}`),
    evaluate: (x) => evaluate(pieces, x),
    latexPlots: pieces.map((p) => `\\addplot [domain=${p.range.xmin}:${p.range.xmax}] {${signed(p.a)}*x^2 ${signed(p.b)}*x ${signed(p.c)}};`),
  };
}
