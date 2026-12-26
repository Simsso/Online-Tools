// Key signatures (number of sharps "s" or flats "f") and the notes they use.
// Note ids match the classes of the finger positions in the fingerboard SVG:
// "fs" = F sharp, "bf" = B flat; enharmonic positions carry both classes (e.g. "key-fs key-gf").

export const KEYS = [
  { id: '0s', major: 'C major', notes: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] },
  { id: '1s', major: 'G major', notes: ['a', 'b', 'c', 'd', 'e', 'fs', 'g'] },
  { id: '2s', major: 'D major', notes: ['a', 'b', 'cs', 'd', 'e', 'fs', 'g'] },
  { id: '3s', major: 'A major', notes: ['a', 'b', 'cs', 'd', 'e', 'fs', 'gs'] },
  { id: '4s', major: 'E major', notes: ['a', 'b', 'cs', 'ds', 'e', 'fs', 'gs'] },
  { id: '5s', major: 'B major', notes: ['as', 'b', 'cs', 'ds', 'e', 'fs', 'gs'] },
  { id: '6s', major: 'F-sharp major', notes: ['as', 'b', 'cs', 'ds', 'f', 'fs', 'gs'] },
  { id: '7s', major: 'C-sharp major', notes: ['as', 'c', 'cs', 'ds', 'f', 'fs', 'gs'] },
  { id: '0f', major: 'C major', notes: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] },
  { id: '1f', major: 'F major', notes: ['a', 'bf', 'c', 'd', 'e', 'f', 'g'] },
  { id: '2f', major: 'B-flat major', notes: ['a', 'bf', 'c', 'd', 'ef', 'f', 'g'] },
  { id: '3f', major: 'E-flat major', notes: ['af', 'bf', 'c', 'd', 'ef', 'f', 'g'] },
  { id: '4f', major: 'A-flat major', notes: ['af', 'bf', 'c', 'df', 'ef', 'f', 'g'] },
  { id: '5f', major: 'D-flat major', notes: ['af', 'bf', 'c', 'df', 'ef', 'f', 'gf'] },
  { id: '6f', major: 'G-flat major', notes: ['af', 'bf', 'b', 'df', 'ef', 'f', 'gf'] },
  { id: '7f', major: 'C-flat major', notes: ['af', 'bf', 'b', 'df', 'ef', 'e', 'gf'] },
];

// Key signatures that sound identical on the violin (same finger positions).
export const KEY_GROUPS = [['0s', '0f'], ['6s', '6f'], ['5s', '7f'], ['7s', '5f']];

export const keyById = (id) => KEYS.find((k) => k.id === id);

// All key ids that share their fingering with the given one (including itself).
export function equivalentKeys(id) {
  return KEY_GROUPS.find((g) => g.includes(id)) ?? [id];
}

// "1 sharp", "3 flats", "no accidentals"
export function signatureLabel(id) {
  const n = Number(id[0]);
  if (n === 0) return 'no sharps or flats';
  return `${n} ${id[1] === 's' ? 'sharp' : 'flat'}${n === 1 ? '' : 's'}`;
}

export const symbolLabel = (id) => (id[0] === '0' ? '♮' : `${id[0]}${id[1] === 's' ? '♯' : '♭'}`);
