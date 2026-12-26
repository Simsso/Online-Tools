// Morse code → text, using the code table of the original tool (".--.-" decodes to "å", "----" to "ch").
export const MORSE_TABLE = {
  '.-': 'a', '-...': 'b', '-.-.': 'c', '-..': 'd', '.': 'e', '..-.': 'f', '--.': 'g', '....': 'h', '..': 'i', '.---': 'j',
  '-.-': 'k', '.-..': 'l', '--': 'm', '-.': 'n', '---': 'o', '.--.': 'p', '--.-': 'q', '.-.': 'r', '...': 's', '-': 't',
  '..-': 'u', '...-': 'v', '.--': 'w', '-..-': 'x', '-.--': 'y', '--..': 'z',
  '-----': '0', '.----': '1', '..---': '2', '...--': '3', '....-': '4', '.....': '5', '-....': '6', '--...': '7', '---..': '8', '----.': '9',
  '.--.-': 'å', '.-.-': 'ä', '----': 'ch', '.-..-': 'è', '..-..': 'é', '---.': 'ö', '..--': 'ü', '...--..': 'ß', '--.--': 'ñ',
  '.-.-.-': '.', '--..--': ',', '---...': ':', '-.-.-.': ';', '..--..': '?', '-....-': '-', '..--.-': '_',
  '-.--.': '(', '-.--.-': ')', '.----.': "'", '-...-': '=', '.-.-.': '+', '-..-.': '/', '.--.-.': '@',
};

/**
 * Normalizes look-alike characters people paste: middle dots/bullets → ".", dashes and minus signs → "-",
 * em dash → "--" (as in the original), and a "/" between letters gets spaces around it.
 */
export function normalizeMorse(morse) {
  return morse
    .replace(/\u2014/g, '--')
    .replace(/[\u00b7\u2022\u2219\u22c5]/g, '.')
    .replace(/[\u2012\u2013\u2212]/g, '-')
    .replace(/ *\/ */g, ' / ');
}

/**
 * Letters are separated by spaces, words by " / ". Line breaks are kept.
 * Unknown codes are copied to the output unchanged.
 */
export function morseCodeToText(morse) {
  morse = normalizeMorse(morse).replace(/\n/g, ' \n ');
  let output = '';
  const words = morse.split(' / ');
  for (let i = 0; i < words.length; i++) {
    if (i !== 0) output += ' ';
    if (words[i].length === 0) continue;
    for (const ch of words[i].split(' ')) output += MORSE_TABLE[ch] ?? ch;
  }
  return output;
}
