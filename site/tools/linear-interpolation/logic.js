import { evaluatePiecewise, piecewiseTex, roundTex } from '../../assets/js/interpolation-core.js';

// One line f(x) = a·x + b per pair of neighboring points. points: sorted by x, distinct x.
export function linearInterpolation(points) {
  const pieces = [];
  for (let i = 1; i < points.length; i++) {
    const { x: xm, y: ym } = points[i - 1], { x: xn, y: yn } = points[i];
    pieces.push({
      a: ym / (xm - xn) - yn / (xm - xn),
      b: (xm * yn) / (xm - xn) - (xn * ym) / (xm - xn),
      range: { xmin: xm, xmax: xn },
    });
  }
  return pieces;
}

export const evaluate = (pieces, x) => evaluatePiecewise(pieces, x, (p, t) => p.a * t + p.b);

export function compute(points) {
  const pieces = linearInterpolation(points);
  return {
    pieces,
    tex: piecewiseTex(pieces, (p) => `${roundTex(p.a)} \\cdot x + ${roundTex(p.b)}`),
    evaluate: (x) => evaluate(pieces, x),
    latexPlots: pieces.map((p) => `\\addplot [domain=${p.range.xmin}:${p.range.xmax}] {${p.a}*x + ${p.b}};`),
  };
}
