// Exact decimal → binary conversion with BigInt. Accepts an optional sign, a fractional part ("5.25")
// and spaces/underscores as digit separators. Fractions that do not terminate in binary (e.g. 0.1)
// are cut after maxFractionBits bits.
// Returns { binary, exact } or null if the input is not a decimal number.
export function decimalToBinary(input, maxFractionBits = 64) {
  const s = String(input).trim().replace(/[\s_]/g, '');
  const m = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (!m[2] && !m[3])) return null;
  const [, sign, intDigits, fracDigits = ''] = m;
  let binary = BigInt(intDigits || '0').toString(2);
  let exact = true;
  const frac = fracDigits.replace(/0+$/, '');
  if (frac) {
    // fraction = n / 10^k; doubling it repeatedly yields one bit per step
    const denominator = 10n ** BigInt(frac.length);
    let n = BigInt(frac);
    let bits = '';
    while (n !== 0n && bits.length < maxFractionBits) {
      n *= 2n;
      if (n >= denominator) { bits += '1'; n -= denominator; } else bits += '0';
    }
    exact = n === 0n;
    binary += '.' + bits;
  }
  const isZero = /^0(\.0*)?$/.test(binary);
  return { binary: (sign === '-' && !isZero ? '-' : '') + binary, exact };
}
