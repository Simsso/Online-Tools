// Pure helpers shared by the interpolation tools (linear, quadratic, polynomial, cubic spline).
// No DOM access, so they can be unit-tested in Node.

export const ERROR_MESSAGES = {
  ParseError: 'The input could not be parsed. Enter one point per line, x and y separated by spaces (e.g. "1.5 -2").',
  NotEnoughPoints: 'Not enough points given. At least two points with different x-values are required.',
  SameXDifferentY: 'Two points share the same x-value but have different y-values.',
  Singular: 'The equation system has no unique solution for these points.',
};

// Number formatting (4 decimals in exponential form), e.g. 1.2340 \cdot 10^{-3}.
export const round = (x) => Number(x).toExponential(4);
export function roundTex(x) {
  let str = round(x).replace('e+0', '').replace('e+', 'e');
  if (str.includes('e')) str = str.replace('e', ' \\cdot 10^{') + '}';
  return str;
}

// "+0.5" / "-0.5" for building sums in LaTeX/pgfplots expressions (full precision).
export const signed = (c) => (c < 0 || Object.is(c, -0) ? `-${-c}` : `+${c}`);

export class InterpolationError extends Error {
  constructor(code, detail) {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

// "x y" per line; whitespace (or a semicolon) separates x and y. Commas are rejected so "1,5" is not misread. Accepts the Unicode minus sign.
export function parsePoints(text) {
  const rows = text.trim().split(/\s*\n+\s*/).filter(Boolean);
  if (!rows.length) throw new InterpolationError('ParseError');
  return rows.map((row, i) => {
    const parts = row.replace(/\u2212/g, '-').split(/[\s;]+/).filter(Boolean);
    const nums = parts.map(Number);
    if (parts.length !== 2 || nums.some((n) => !Number.isFinite(n))) {
      throw new InterpolationError('ParseError', `line ${i + 1}: "${row}"`);
    }
    return { x: nums[0], y: nums[1] };
  });
}

// Sorts by x, removes exact duplicates, rejects conflicting duplicates and too few points.
export function processPoints(points) {
  const sorted = [...points].sort((a, b) => a.x - b.x);
  const out = [];
  for (const p of sorted) {
    const prev = out[out.length - 1];
    if (prev && prev.x === p.x) {
      if (prev.y === p.y) continue;
      throw new InterpolationError('SameXDifferentY', `x = ${p.x}`);
    }
    out.push({ x: p.x, y: p.y });
  }
  if (out.length < 2) throw new InterpolationError('NotEnoughPoints');
  return out;
}

export function getMinMax(points) {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

// Graph bounding box [left, top, right, bottom] with 20% padding. keepAspectRatio makes both axes span the same range.
export function boundingBox({ minX, maxX, minY, maxY }, keepAspectRatio) {
  let dx = maxX - minX, dy = maxY - minY;
  if (dy === 0) { minY -= 1; maxY += 1; dy = 2; } // all points on one horizontal line
  if (dx === 0) { minX -= 1; maxX += 1; dx = 2; }
  let padX = dx * 0.2, padY = dy * 0.2;
  if (keepAspectRatio) {
    const max = Math.max(dx, dy), offset = (max - Math.min(dx, dy)) / 2;
    if (dx === max) { minY -= offset; maxY += offset; } else { minX -= offset; maxX += offset; }
    padX = padY = max * 0.2;
  }
  return [minX - padX, maxY + padY, maxX + padX, minY - padY];
}

// Reduced row echelon form of an augmented matrix, computed with math.js BigNumbers for precision.
// Based on https://rosettacode.org/wiki/Reduced_row_echelon_form. Throws Singular if there is no unique solution.
export function rref(mat, math) {
  const rows = mat.length, cols = mat[0].length;
  const m = mat.map((r) => r.map((v) => math.bignumber(v)));
  let lead = 0;
  for (let r = 0; r < rows; r++) {
    if (lead >= cols - 1) throw new InterpolationError('Singular');
    let i = r;
    while (math.isZero(m[i][lead])) {
      i++;
      if (i === rows) {
        i = r;
        lead++;
        if (lead >= cols - 1) throw new InterpolationError('Singular');
      }
    }
    [m[i], m[r]] = [m[r], m[i]];
    const pivot = m[r][lead];
    for (let j = 0; j < cols; j++) m[r][j] = math.divide(m[r][j], pivot);
    for (let k = 0; k < rows; k++) {
      if (k === r) continue;
      const f = m[k][lead];
      if (math.isZero(f)) continue;
      for (let j = 0; j < cols; j++) m[k][j] = math.subtract(m[k][j], math.multiply(f, m[r][j]));
    }
    lead++;
  }
  // a unique solution needs the left part to be the identity
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const expected = r === c ? 1 : 0;
      if (!math.equal(m[r][c], expected)) throw new InterpolationError('Singular');
    }
  }
  return m;
}

// Solution column of rref as plain numbers.
export function solve(mat, math) {
  return rref(mat, math).map((row) => Number(row[row.length - 1].toString()));
}

// Evaluates a piecewise function [{ range: { xmin, xmax }, ... }] with fn(piece, x); undefined outside.
export function evaluatePiecewise(pieces, x, fn) {
  const piece = pieces.find((p) => p.range.xmin <= x && x <= p.range.xmax);
  return piece ? fn(piece, x) : undefined;
}

// "f(x) = \begin{cases} ... \end{cases}" for piecewise functions; term(piece) gives the TeX of one piece.
export function piecewiseTex(pieces, term) {
  const lines = pieces.map((p, i) => `${term(p)}, & \\text{if } x \\in ${i === 0 ? '[' : '('}${p.range.xmin}, ${p.range.xmax}]`);
  return `f(x) = \\begin{cases}${lines.join(', \\\\ ')}.\\end{cases}`.replace(/\+ -/g, '- ');
}

export function pointsTex(points) {
  return points.map((p, i) => `P_{${i}}(${p.x}|${p.y})`).join('; \\ ');
}

// Standalone LaTeX document (pgfplots) that draws the points and the given \addplot commands.
export function latexDocument(points, plots) {
  const table = points.map((p) => `${p.x} ${p.y}`).join('\n');
  return `\\documentclass[11pt]{article}

% graphics
\\usepackage{tikz}
\\usepackage{pgfplots}
\\pgfplotsset{compat=1.12}

\\begin{document}
	\\begin{tikzpicture}
		\\begin{axis}[
			scale only axis,
			xlabel=$x$,
			ylabel=$y$,
			samples=100,
		]
			\\addplot [only marks] table {
${table}
			};
${plots.map((p) => `			${p}`).join('\n')}
		\\end{axis}
	\\end{tikzpicture}
\\end{document}
`;
}
