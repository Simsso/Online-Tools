// Pure encoders/decoders. Everything goes through UTF-8 bytes, so any Unicode text round-trips.

export const MODES = {
  base64: 'Base64',
  base64url: 'Base64URL',
  'url-component': 'URL component',
  url: 'Full URL',
  form: 'Form (+ for spaces)',
  html: 'HTML entities',
  hex: 'Hex (UTF-8 bytes)',
};

export class CodecError extends Error {}

const utf8 = new TextEncoder();
export const toBytes = (text) => utf8.encode(text);

// Decodes UTF-8 bytes. Returns { text, valid }; invalid sequences become U+FFFD and valid is false.
export function fromBytes(bytes) {
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), valid: true };
  } catch {
    return { text: new TextDecoder('utf-8').decode(bytes), valid: false };
  }
}

// ---- Base64 ----
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_INDEX = new Map([...B64].map((c, i) => [c, i]));

export function bytesToBase64(bytes, { url = false } = {}) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const left = bytes.length - i;
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (left > 1 ? B64[(n >> 6) & 63] : '=') + (left > 2 ? B64[n & 63] : '=');
  }
  return url ? out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : out;
}

// Accepts standard and URL-safe alphabets, missing padding, whitespace/line breaks and a data: URL prefix.
export function base64ToBytes(input) {
  let s = String(input).trim();
  const data = /^data:[^,]*;base64,/i.exec(s);
  if (data) s = s.slice(data[0].length);
  s = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = /=*$/.exec(s)[0].length;
  const body = s.slice(0, s.length - pad);
  if (pad > 2) throw new CodecError('Too much "=" padding.');
  const bad = [...body].findIndex((c) => !B64_INDEX.has(c));
  if (bad >= 0) throw new CodecError(`Invalid Base64 character "${body[bad]}" at position ${bad + 1}.`);
  if (body.length % 4 === 1) throw new CodecError('Invalid Base64 length: one character too many or too few.');
  if (pad && (body.length + pad) % 4 !== 0) throw new CodecError('Wrong amount of "=" padding.');
  const bytes = new Uint8Array(Math.floor((body.length * 3) / 4));
  let j = 0;
  for (let i = 0; i < body.length; i += 4) {
    const c = [0, 1, 2, 3].map((k) => B64_INDEX.get(body[i + k]) ?? 0);
    const n = (c[0] << 18) | (c[1] << 12) | (c[2] << 6) | c[3];
    bytes[j++] = (n >> 16) & 255;
    if (i + 2 < body.length) bytes[j++] = (n >> 8) & 255;
    if (i + 3 < body.length) bytes[j++] = n & 255;
  }
  return bytes;
}

// "data:image/png;base64,...." → "image/png"
export function dataUrlMime(input) {
  const m = /^data:([^;,]*)[;,]/i.exec(String(input).trim());
  return m ? m[1] || 'text/plain' : null;
}

// ---- Hex ----
export const bytesToHex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join(' ');

export function hexToBytes(input) {
  const s = String(input).replace(/0x/gi, '').replace(/[\s:,\-]+/g, '');
  const bad = /[^0-9a-f]/i.exec(s);
  if (bad) throw new CodecError(`Invalid hex character "${bad[0]}".`);
  if (s.length % 2) throw new CodecError('Odd number of hex digits.');
  return Uint8Array.from(s.match(/../g) ?? [], (h) => parseInt(h, 16));
}

// ---- URL ----
function urlDecode(fn, s) {
  try {
    return fn(s);
  } catch {
    const bad = /%(?![0-9a-f]{2})/i.exec(s);
    if (bad) throw new CodecError(`Malformed escape "${s.slice(bad.index, bad.index + 3)}" at position ${bad.index + 1}: "%" must be followed by two hex digits.`);
    throw new CodecError('Malformed percent encoding: the escaped bytes are not valid UTF-8.');
  }
}

// ---- HTML entities ----
// HTML 4 named entities for Latin-1 (160–255) plus the most common others.
const LATIN1 = 'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml'.split(' ');
export const NAMED = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
  ...Object.fromEntries(LATIN1.map((n, i) => [n, String.fromCodePoint(160 + i)])),
  OElig: 'Œ', oelig: 'œ', Scaron: 'Š', scaron: 'š', Yuml: 'Ÿ', fnof: 'ƒ', circ: 'ˆ', tilde: '˜',
  ensp: '\u2002', emsp: '\u2003', thinsp: '\u2009', zwnj: '\u200c', zwj: '\u200d', lrm: '\u200e', rlm: '\u200f',
  ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', sbquo: '‚', ldquo: '“', rdquo: '”', bdquo: '„',
  dagger: '†', Dagger: '‡', bull: '•', hellip: '…', permil: '‰', prime: '′', Prime: '″', lsaquo: '‹', rsaquo: '›',
  oline: '‾', frasl: '⁄', euro: '€', trade: '™', larr: '←', uarr: '↑', rarr: '→', darr: '↓', harr: '↔', crarr: '↵',
  lArr: '⇐', rArr: '⇒', hArr: '⇔', forall: '∀', part: '∂', exist: '∃', empty: '∅', nabla: '∇', isin: '∈', notin: '∉',
  sum: '∑', prod: '∏', minus: '−', lowast: '∗', radic: '√', prop: '∝', infin: '∞', and: '∧', or: '∨', cap: '∩', cup: '∪',
  int: '∫', asymp: '≈', ne: '≠', equiv: '≡', le: '≤', ge: '≥', sub: '⊂', sup: '⊃', sdot: '⋅', loz: '◊',
  spades: '♠', clubs: '♣', hearts: '♥', diams: '♦',
  Alpha: 'Α', Beta: 'Β', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', iota: 'ι', kappa: 'κ',
  lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', omicron: 'ο', pi: 'π', rho: 'ρ', sigmaf: 'ς', sigma: 'σ', tau: 'τ',
  upsilon: 'υ', phi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
};
const NAME_OF = new Map(Object.entries(NAMED).map(([k, v]) => [v, k]));
const SPECIAL = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

// scope: 'special' escapes only & < > " ' (enough for HTML text and attributes);
// 'all' additionally escapes every non-ASCII character, by name when one exists, else numerically.
export function encodeHtml(text, { scope = 'special' } = {}) {
  let out = '';
  for (const ch of text) {
    if (SPECIAL[ch]) out += SPECIAL[ch];
    else if (scope === 'all' && ch.codePointAt(0) > 126) out += NAME_OF.has(ch) ? `&${NAME_OF.get(ch)};` : `&#x${ch.codePointAt(0).toString(16).toUpperCase()};`;
    else out += ch;
  }
  return out;
}

// Decodes named (from the table above), decimal and hex references. Unknown names stay as they are,
// as in browsers; they are reported in `unknown`.
export function decodeHtml(text) {
  const unknown = new Set();
  const out = text.replace(/&(#[xX][0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);?/g, (m, ref) => {
    if (ref[0] === '#') {
      const cp = ref[1] === 'x' || ref[1] === 'X' ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10);
      return cp > 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff) ? String.fromCodePoint(cp) : '\ufffd';
    }
    if (Object.hasOwn(NAMED, ref) && m.endsWith(';')) return NAMED[ref];
    if (m.endsWith(';')) unknown.add(m);
    return m;
  });
  return { text: out, unknown: [...unknown] };
}

// ---- dispatch ----
// Returns { output, warning?, bytes? } (bytes: the decoded bytes for Base64/hex, for downloading).
export function encode(mode, text, { htmlScope = 'special' } = {}) {
  switch (mode) {
    case 'base64': return { output: bytesToBase64(toBytes(text)) };
    case 'base64url': return { output: bytesToBase64(toBytes(text), { url: true }) };
    case 'url-component': return { output: encodeURIComponent(text) };
    case 'url': return { output: encodeURI(text) };
    case 'form': return { output: encodeURIComponent(text).replace(/%20/g, '+') };
    case 'html': return { output: encodeHtml(text, { scope: htmlScope }) };
    case 'hex': return { output: bytesToHex(toBytes(text)) };
    default: throw new CodecError(`Unknown mode ${mode}`);
  }
}

export function decode(mode, text) {
  switch (mode) {
    case 'base64':
    case 'base64url':
    case 'hex': {
      const bytes = mode === 'hex' ? hexToBytes(text) : base64ToBytes(text);
      const { text: output, valid } = fromBytes(bytes);
      return { output, bytes, warning: valid ? null : `The decoded ${bytes.length} bytes are not UTF-8 text (probably a binary file). Use “Download as file”.` };
    }
    case 'url-component': return { output: urlDecode(decodeURIComponent, text) };
    case 'url': return { output: urlDecode(decodeURI, text) };
    case 'form': return { output: urlDecode(decodeURIComponent, text.replace(/\+/g, ' ')) };
    case 'html': {
      const r = decodeHtml(text);
      return { output: r.text, warning: r.unknown.length ? `Unknown entities left as they are: ${r.unknown.slice(0, 5).join(' ')}` : null };
    }
    default: throw new CodecError(`Unknown mode ${mode}`);
  }
}

// Guesses whether the input is already encoded, and how. Returns a mode or null.
export function detect(text) {
  const s = text.trim();
  if (s.length < 4) return null;
  if (/&(#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]*);/i.test(s) && decodeHtml(s).text !== s) return 'html';
  if (/%[0-9a-f]{2}/i.test(s) && !/\s/.test(s)) {
    try { decodeURIComponent(s); return /^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? 'url' : 'url-component'; } catch { /* not valid */ }
  }
  if (/^data:[^,]*;base64,/i.test(s)) return 'base64';
  const compact = s.replace(/\s+/g, '');
  if (/^([0-9a-f]{2}[\s:]?)+$/i.test(s) && /\s|:/.test(s) && compact.length >= 4) {
    try { if (fromBytes(hexToBytes(s)).valid) return 'hex'; } catch { /* no */ }
  }
  if (compact.length >= 8 && /^[A-Za-z0-9+/\-_]+=*$/.test(compact) && /[0-9+/=\-_]|[A-Z].*[a-z]|[a-z].*[A-Z]/.test(compact)) {
    try {
      const bytes = base64ToBytes(compact);
      const { text: t, valid } = fromBytes(bytes);
      // only suggest when the result looks like text (mostly printable)
      if (valid && t.length && [...t].filter((c) => /[\p{L}\p{N}\p{P}\p{Zs}\n\r\t\p{S}]/u.test(c)).length / [...t].length > 0.9) {
        return /[-_]/.test(compact) ? 'base64url' : 'base64';
      }
    } catch { /* not base64 */ }
  }
  return null;
}

// URL hash state: #mode=base64&dir=decode&text=...
export function parseState(hash) {
  const p = new URLSearchParams(String(hash).replace(/^#/, ''));
  const mode = Object.hasOwn(MODES, p.get('mode')) ? p.get('mode') : null;
  const dir = ['encode', 'decode'].includes(p.get('dir')) ? p.get('dir') : null;
  const html = ['special', 'all'].includes(p.get('html')) ? p.get('html') : null;
  return { mode, dir, html, text: p.get('text') };
}

export const MAX_HASH_TEXT = 2000;
export function serializeState({ mode, dir, html, text }) {
  const p = new URLSearchParams({ mode, dir });
  if (mode === 'html' && dir === 'encode' && html !== 'special') p.set('html', html);
  if (text && text.length <= MAX_HASH_TEXT) p.set('text', text);
  return p.toString();
}
