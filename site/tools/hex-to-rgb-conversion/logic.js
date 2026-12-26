// Parses "#03F", "03f", "#0033FF" (case-insensitive). Returns { r, g, b } or null.
export function hexToRgb(hex) {
  const full = hex.trim().replace(/^#?([a-f\d])([a-f\d])([a-f\d])$/i, (m, r, g, b) => r + r + g + g + b + b);
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(full);
  return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : null;
}

// "#0033FF" from any accepted input (expanded, upper case).
export function normalizeHex(hex) {
  const c = hexToRgb(hex);
  return c ? '#' + [c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase() : null;
}
