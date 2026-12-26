// Text statistics. All functions take the raw textarea content.

const words = (s) => s.trim().split(/\s+/).filter(Boolean);

// Words are runs of non-whitespace characters (spaces, tabs and newlines all separate words).
export const countWords = (s) => words(s).length;

// Characters as the user perceives them: code points, so an emoji counts as one.
export const countChars = (s) => [...s].length;

export const countCharsWithoutSpaces = (s) => [...s.replace(/\s/g, '')].length;

// Distinct words, ignoring case and punctuation around a word ("Word," and "word" are the same).
export function countUniqueWords(s) {
  const set = new Set();
  for (const w of words(s)) {
    const clean = w.toLowerCase().replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, '');
    if (clean) set.add(clean);
  }
  return set.size;
}

// A sentence ends with . ! or ? (optionally followed by a quote), or at the end of the text.
export function countSentences(s) {
  const m = s.trim().match(/[^.!?\s][^.!?]*(?:[.!?](?!['"]?\s|$)[^.!?]*)*[.!?]?['"]?(?=\s|$)/g);
  return m ? m.length : 0;
}

// Paragraphs are non-empty lines (as in the original tool): a line break starts a new paragraph,
// and blank lines between paragraphs are not counted.
export const countParagraphs = (s) => s.split(/\r?\n/).filter((line) => line.trim()).length;

// Reading time in minutes at 238 words per minute (average adult silent reading speed).
export const readingMinutes = (s) => countWords(s) / 238;

export const plural = (n, word) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

export function formatReadingTime(minutes) {
  if (minutes === 0) return '0 sec';
  const sec = Math.max(1, Math.round(minutes * 60));
  if (sec < 60) return `${sec} sec`;
  const m = Math.floor(sec / 60), r = sec % 60;
  return r ? `${m} min ${r} sec` : `${m} min`;
}
