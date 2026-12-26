import { getMinMax, roundTex, solve, signed } from '../../assets/js/interpolation-core.js';

// Coefficients [c_{n-1}, ..., c_1, c_0] of the unique polynomial of degree n-1 through n points
// (Vandermonde system solved with math.js BigNumbers).
export function polynomialInterpolation(points, math) {
  const n = points.length;
  const m = points.map((p) => [
    ...Array.from({ length: n }, (_, col) => math.pow(math.bignumber(p.x), n - col - 1)),
    math.bignumber(p.y),
  ]);
  return solve(m, math);
}

// Horner's method
export const evaluate = (coefficients, x) => coefficients.reduce((y, c) => y * x + c, 0);

// Coefficients with |c| <= 1e-30 are treated as zero and omitted.
export function equationTex(coefficients) {
  const n = coefficients.length;
  const terms = [];
  coefficients.forEach((c, i) => {
    if (Math.abs(c) <= 1e-30) return;
    const power = n - i - 1;
    terms.push(roundTex(c) + (power === 1 ? ' \\cdot x' : power > 1 ? ` \\cdot x^{${power}}` : ''));
  });
  const rhs = terms.length ? terms.join(' + ').replace(/\+ -/g, '- ') : '0';
  return `f(x) = ${rhs}`;
}

export function compute(points, math) {
  const coefficients = polynomialInterpolation(points, math);
  const { minX, maxX } = getMinMax(points);
  const n = coefficients.length;
  return {
    coefficients,
    tex: equationTex(coefficients),
    evaluate: (x) => evaluate(coefficients, x),
    latexPlots: [`\\addplot [domain=${minX}:${maxX}] {${coefficients.map((c, i) => `${signed(c)}*x^${n - i - 1}`).join(' ')}};`],
  };
}
