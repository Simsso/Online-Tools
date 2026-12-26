// International Morse code, plus the extra Latin letters of the original tool.
export const MORSE_CODE = {
  a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---',
  k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-',
  u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
  'à': '.--.-', 'å': '.--.-', 'ä': '.-.-', 'è': '.-..-', 'é': '..-..', 'ö': '---.', 'ü': '..--', 'ß': '...--..', 'ñ': '--.--',
  '.': '.-.-.-', ',': '--..--', ':': '---...', ';': '-.-.-.', '?': '..--..', '-': '-....-', _: '..--.-',
  '(': '-.--.', ')': '-.--.-', "'": '.----.', '=': '-...-', '+': '.-.-.', '/': '-..-.', '@': '.--.-.',
  ' ': '/',
};

/**
 * Text → Morse code. Letters are separated by a space, a space between words becomes " / ".
 * Characters without a Morse code are kept as they are (e.g. line breaks).
 */
export function textToMorseCode(text) {
  const chars = [...text]; // code points, so emoji are not split into surrogate halves
  let output = '';
  for (let i = 0; i < chars.length; i++) {
    if (i !== 0) output += ' ';
    if (chars[i - 1] === ' ' && chars[i] === ' ') output += ' ';
    output += MORSE_CODE[chars[i].toLowerCase()] ?? chars[i];
  }
  return output;
}

// Characters of the input that have no Morse code (shown as a hint), without whitespace.
export function unsupportedChars(text) {
  return [...new Set([...text].filter((ch) => !/\s/.test(ch) && !(ch.toLowerCase() in MORSE_CODE)))];
}
