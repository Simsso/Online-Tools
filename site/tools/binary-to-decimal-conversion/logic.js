// Exact binary → decimal conversion with BigInt. Accepts an optional sign, an optional "0b" prefix,
// a fractional part ("101.01") and spaces/underscores as digit separators.
// Returns the decimal string, or null if the input is not a binary number.
export function binaryToDecimal(input) {
  const s = String(input).trim().replace(/[\s_]/g, '');
  const m = /^([+-]?)(?:0b)?([01]*)(?:\.([01]*))?$/i.exec(s);
  if (!m || (!m[2] && !m[3])) return null;
  const [, sign, intBits, fracBits = ''] = m;
  const intPart = intBits ? BigInt('0b' + intBits) : 0n;
  let result = intPart.toString();
  const frac = fracBits.replace(/0+$/, '');
  if (frac) {
    // frac bits = N / 2^k = N * 5^k / 10^k  → exactly k decimal digits
    const k = frac.length;
    const digits = (BigInt('0b' + frac) * 5n ** BigInt(k)).toString().padStart(k, '0');
    result += '.' + digits;
  }
  const isZero = /^0(\.0*)?$/.test(result);
  return (sign === '-' && !isZero ? '-' : '') + result;
}
