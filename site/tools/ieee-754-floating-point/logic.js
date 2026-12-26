// IEEE 754 binary32 (float) and binary64 (double) encoding helpers. Bit strings are MSB first.

export const FORMATS = {
  float: { bits: 32, exponentBits: 8, mantissaBits: 23, bias: 127 },
  double: { bits: 64, exponentBits: 11, mantissaBits: 52, bias: 1023 },
};

export function floatToBits(f) {
  const view = new DataView(new ArrayBuffer(4));
  view.setFloat32(0, f);
  return view.getUint32(0).toString(2).padStart(32, '0');
}

export function doubleToBits(d) {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, d);
  return view.getBigUint64(0).toString(2).padStart(64, '0');
}

export function bitsToFloat(bits) {
  const view = new DataView(new ArrayBuffer(4));
  view.setUint32(0, parseInt(bits, 2));
  return view.getFloat32(0);
}

export function bitsToDouble(bits) {
  const view = new DataView(new ArrayBuffer(8));
  view.setBigUint64(0, BigInt('0b' + bits));
  return view.getFloat64(0);
}

export const toBits = (format, value) => (format === 'float' ? floatToBits(value) : doubleToBits(value));
export const fromBits = (format, bits) => (format === 'float' ? bitsToFloat(bits) : bitsToDouble(bits));

export function bitsToHex(bits) {
  return '0x' + BigInt('0b' + bits).toString(16).toUpperCase().padStart(bits.length / 4, '0');
}

// Role of bit i (0 = most significant): 'sign' | 'exponent' | 'mantissa'
export function bitRole(format, i) {
  if (i === 0) return 'sign';
  return i <= FORMATS[format].exponentBits ? 'exponent' : 'mantissa';
}

// Exact decimal value of the number encoded by the bits (every finite float has a finite decimal expansion).
export function exactDecimal(format, bits) {
  const { exponentBits, mantissaBits, bias } = FORMATS[format];
  const sign = bits[0] === '1' ? '-' : '';
  const e = parseInt(bits.slice(1, 1 + exponentBits), 2);
  const m = BigInt('0b' + bits.slice(1 + exponentBits));
  if (e === (1 << exponentBits) - 1) return m === 0n ? `${sign}Infinity` : 'NaN';
  // value = significand * 2^power
  const significand = e === 0 ? m : m + (1n << BigInt(mantissaBits));
  const power = (e === 0 ? 1 - bias : e - bias) - mantissaBits;
  if (significand === 0n) return `${sign}0`;
  if (power >= 0) return sign + (significand << BigInt(power)).toString();
  const k = -power; // significand / 2^k = significand * 5^k / 10^k
  const digits = (significand * 5n ** BigInt(k)).toString().padStart(k + 1, '0');
  const int = digits.slice(0, digits.length - k), frac = digits.slice(digits.length - k).replace(/0+$/, '');
  return sign + int + (frac ? '.' + frac : '');
}

// Sign, exponent and mantissa fields of an encoding.
export function decode(format, bits) {
  const { exponentBits, mantissaBits, bias } = FORMATS[format];
  const sign = Number(bits[0]);
  const exponentField = bits.slice(1, 1 + exponentBits);
  const mantissaField = bits.slice(1 + exponentBits);
  const rawExponent = parseInt(exponentField, 2);
  const mantissaZero = !mantissaField.includes('1');
  let kind;
  if (rawExponent === (1 << exponentBits) - 1) kind = mantissaZero ? 'infinity' : 'nan';
  else if (rawExponent === 0) kind = mantissaZero ? 'zero' : 'subnormal';
  else kind = 'normal';
  const exponent = kind === 'normal' ? rawExponent - bias : kind === 'subnormal' ? 1 - bias : null;
  return { sign, exponentField, rawExponent, exponent, mantissaField, mantissaBits, kind, hex: bitsToHex(bits), exact: exactDecimal(format, bits) };
}

// Which entry of the special-value select matches a number.
export function classify(value) {
  if (Number.isNaN(value)) return 'nan';
  if (Object.is(value, 0)) return 'positive-0';
  if (Object.is(value, -0)) return 'negative-0';
  if (value === Infinity) return 'positive-inf';
  if (value === -Infinity) return 'negative-inf';
  return 'number';
}

export const SPECIAL_VALUES = {
  'positive-0': 0, 'negative-0': -0, 'positive-inf': Infinity, 'negative-inf': -Infinity, nan: NaN,
};

// Text shown in the input for a value (keeps the sign of zero visible).
export const formatValue = (value) => (Object.is(value, -0) ? '-0' : String(value));

// Like parseFloat (as the original tool), but also understands the Unicode minus sign, "inf" and "∞".
export function parseInput(text) {
  const s = text.trim().replace(/\u2212/g, '-').replace(/∞/g, 'Infinity').replace(/^([+-]?)inf(inity)?$/i, '$1Infinity');
  return parseFloat(s);
}
