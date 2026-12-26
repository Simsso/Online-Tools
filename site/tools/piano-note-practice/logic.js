// Piano note practice: which note sits at which staff position, and picking the next note.

export const NOTES = ['c', 'd', 'e', 'f', 'g', 'a', 'b'];
// Staff positions 0 (top, two ledger lines above) … 18 (bottom, two ledger lines below); 3 … 16 are practiced.
export const MIN_POS = 3;
export const MAX_POS = 16;

// Note name at a staff position for the bass (true) or treble (false) clef.
export function noteAt(bass, pos) {
  const bottomUp = 18 - pos;
  return NOTES[(bottomUp + (bass ? 6 : 4)) % NOTES.length];
}

// Picks the next clef and position. The same note is never shown twice in a row.
// Returns { clef: 'bass' | 'treble' | 'blank', pos }.
export function nextNote({ prevClef = null, prevPos = null, bass = true, treble = true, random = Math.random }) {
  let clef;
  if (bass && treble) clef = random() < 0.5 ? 'bass' : 'treble';
  else if (!bass && !treble) clef = 'blank';
  else clef = bass ? 'bass' : 'treble';

  let pos;
  if (prevClef === clef && prevPos != null) {
    pos = Math.floor(random() * (MAX_POS - MIN_POS)) + MIN_POS;
    if (pos >= prevPos) pos += 1;
  } else {
    pos = Math.floor(random() * (MAX_POS + 1 - MIN_POS)) + MIN_POS;
  }
  return { clef, pos };
}

// Normalizes an answer: case-insensitive, trimmed; "h" (German/Central European naming) means b.
export function parseAnswer(text) {
  const v = text.trim().toLowerCase();
  return v === 'h' ? 'b' : v;
}

export function isCorrect(answer, clef, pos) {
  if (clef !== 'bass' && clef !== 'treble') return false;
  return parseAnswer(answer) === noteAt(clef === 'bass', pos);
}
