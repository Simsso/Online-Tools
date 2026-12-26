// Character → code information. Handles characters outside the Basic Multilingual Plane (emoji etc.),
// which occupy two UTF-16 code units (a surrogate pair).

// The last user-perceived character (grapheme) of a string, e.g. "👍🏽" as a whole.
export function lastCharacter(str) {
  if (!str) return '';
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const segments = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(str)];
    return segments[segments.length - 1].segment;
  }
  const cps = Array.from(str);
  return cps[cps.length - 1];
}

const hex = (n, width = 4) => n.toString(16).toUpperCase().padStart(width, '0');

export function utf8Bytes(cp) {
  return [...new TextEncoder().encode(String.fromCodePoint(cp))];
}

// Details of one code point.
export function codePointInfo(cp) {
  const char = String.fromCodePoint(cp);
  const units = [...Array(char.length)].map((_, i) => char.charCodeAt(i));
  return {
    char,
    codePoint: cp,
    unicode: `U+${hex(cp)}`,
    utf16: units,
    utf16Hex: units.map((u) => `0x${hex(u)}`),
    utf8Hex: utf8Bytes(cp).map((b) => hex(b, 2)),
    htmlDecimal: `&#${cp};`,
    htmlHex: `&#x${hex(cp, 1)};`,
    jsEscape: cp > 0xffff ? `\\u{${hex(cp, 1)}}` : `\\u${hex(cp)}`,
  };
}

// Info for every code point of a character (a grapheme can consist of several code points).
export const characterInfo = (character) => Array.from(character).map((c) => codePointInfo(c.codePointAt(0)));
