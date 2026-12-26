// A color channel: a whole number 0–255 (as typed by the user). Returns the number or null.
export function parseChannel(raw) {
  const s = String(raw).trim();
  if (!/^\d{1,3}$/.test(s)) return null;
  const n = Number(s);
  return n <= 255 ? n : null;
}

const byteToHex = (b) => b.toString(16).padStart(2, '0');

// rgbToHex(0, 51, 255) → "#0033FF". Channels must be integers 0–255.
export function rgbToHex(r, g, b) {
  if (![r, g, b].every((v) => Number.isInteger(v) && v >= 0 && v <= 255)) return null;
  return `#${byteToHex(r)}${byteToHex(g)}${byteToHex(b)}`.toUpperCase();
}

// Extracts three channels from pasted text like "rgb(0, 51, 255)", "0 51 255" or "0,51,255". null otherwise.
export function parseRgbTriple(text) {
  const nums = String(text).match(/\d+(\.\d+)?/g);
  if (!nums || nums.length !== 3 || !/^\s*(rgba?\s*\()?\s*\d/i.test(text)) return null;
  const channels = nums.map(parseChannel);
  return channels.every((c) => c !== null) ? channels : null;
}

// "#0033ff" → [0, 51, 255] (for the color picker).
export function hexToChannels(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? m.slice(1).map((h) => parseInt(h, 16)) : null;
}
