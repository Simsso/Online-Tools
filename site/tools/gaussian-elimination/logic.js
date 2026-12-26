// Gauss–Jordan elimination on an augmented matrix [A | b] with exact rational arithmetic (BigInt fractions),
// so results like 1/3 are exact instead of 0.33333333333333337.

const babs = (v) => (v < 0n ? -v : v);
const gcd = (a, b) => { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; };

export class Fraction {
  constructor(n, d = 1n) {
    if (d === 0n) throw new Error('division by zero');
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d) || 1n;
    this.n = n / g;
    this.d = d / g;
  }
  static ZERO = new Fraction(0n);
  static ONE = new Fraction(1n);
  add(o) { return new Fraction(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Fraction(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Fraction(this.n * o.n, this.d * o.d); }
  div(o) { return new Fraction(this.n * o.d, this.d * o.n); }
  neg() { return new Fraction(-this.n, this.d); }
  isZero() { return this.n === 0n; }
  // |this| compared with |o|: -1, 0, 1
  cmpAbs(o) { const l = babs(this.n) * o.d, r = babs(o.n) * this.d; return l < r ? -1 : l > r ? 1 : 0; }
  toNumber() { return Number(this.n) / Number(this.d); }
  isInteger() { return this.d === 1n; }
  toString() { return this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`; }
  // decimal approximation with up to 10 significant digits, e.g. "0.3333333333"
  toDecimal() {
    const v = this.toNumber();
    return Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(10)));
  }
}

// Parses "-1.5", ".5", "2e3", "1/3", "−4" (Unicode minus) into a Fraction; null if invalid.
export function parseNumber(token) {
  const t = token.replace(/\u2212/g, '-');
  const frac = /^([+-]?\d+)\/(\d+)$/.exec(t);
  if (frac) return frac[2] === '0' || /^0+$/.test(frac[2]) ? null : new Fraction(BigInt(frac[1]), BigInt(frac[2]));
  const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(t);
  if (!m || (!m[2] && !m[3])) return null;
  const [, sign, int, dec = '', exp = '0'] = m;
  let n = BigInt((int || '0') + dec) * (sign === '-' ? -1n : 1n);
  let d = 10n ** BigInt(dec.length);
  const e = Number(exp);
  if (Math.abs(e) > 400) return null;
  if (e > 0) n *= 10n ** BigInt(e); else d *= 10n ** BigInt(-e);
  return new Fraction(n, d);
}

export class MatrixError extends Error {}

// Rows are lines (blank lines ignored), columns are separated by spaces, tabs, commas or semicolons.
// A "|" separating coefficients from the right-hand side is allowed. The last column is the right-hand side.
export function parseMatrix(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) throw new MatrixError('Enter a matrix: one equation per line, the last value of each line being the right-hand side.');
  const rows = lines.map((line, i) => line.split(/[\s,;|]+/).filter(Boolean).map((tok) => {
    const v = parseNumber(tok);
    if (!v) throw new MatrixError(`"${tok}" in row ${i + 1} is not a number.`);
    return v;
  }));
  rows.forEach((r, i) => {
    if (r.length !== rows[0].length) throw new MatrixError(`Row ${i + 1} has ${r.length} values, but row 1 has ${rows[0].length}. All rows need the same number of values.`);
  });
  if (rows[0].length < 2) throw new MatrixError('Each row needs at least two values: the coefficients and the right-hand side.');
  return rows;
}

// Reduced row echelon form (Gauss–Jordan with partial pivoting). Returns { rref, pivots } (pivot column per pivot row).
export function rref(matrix) {
  const m = matrix.map((r) => [...r]);
  const rows = m.length, vars = m[0].length - 1, pivots = [];
  let r = 0;
  for (let c = 0; c < vars && r < rows; c++) {
    let best = r;
    for (let i = r + 1; i < rows; i++) if (m[i][c].cmpAbs(m[best][c]) > 0) best = i;
    if (m[best][c].isZero()) continue;
    [m[r], m[best]] = [m[best], m[r]];
    const p = m[r][c];
    m[r] = m[r].map((v) => v.div(p));
    for (let i = 0; i < rows; i++) {
      if (i === r || m[i][c].isZero()) continue;
      const f = m[i][c];
      m[i] = m[i].map((v, j) => v.sub(f.mul(m[r][j])));
    }
    pivots.push(c);
    r++;
  }
  return { rref: m, pivots };
}

// Solves [A | b]. Returns
//   { type: 'unique', values: Fraction[], rref }
//   { type: 'infinite', pivots, free: number[], expressions: [{ variable, constant, terms: [{ coefficient, variable }] }], rref }
//   { type: 'none', rref }
export function solve(matrix) {
  const { rref: m, pivots } = rref(matrix);
  const vars = m[0].length - 1;
  const inconsistent = m.some((row) => row.slice(0, vars).every((v) => v.isZero()) && !row[vars].isZero());
  if (inconsistent) return { type: 'none', rref: m };
  if (pivots.length === vars) return { type: 'unique', values: pivots.map((_, i) => m[i][vars]), rref: m };
  const free = [...Array(vars).keys()].filter((c) => !pivots.includes(c));
  const expressions = pivots.map((c, i) => ({
    variable: c,
    constant: m[i][vars],
    terms: free.filter((f) => !m[i][f].isZero()).map((f) => ({ coefficient: m[i][f].neg(), variable: f })),
  }));
  return { type: 'infinite', pivots, free, expressions, rref: m };
}
