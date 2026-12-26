// Readable date/time → Unix timestamp. The Date is built from its components (not by parsing a
// string), which behaves identically in every browser; Safari cannot parse "2026-12-26 15:16".

// date: "YYYY-MM-DD"; time: "HH:MM", "HH:MM:SS" or "" (midnight); utc: interpret in UTC instead of local time.
// Returns whole seconds, or null for invalid input.
export function normalTimeToUnix(date, time = '', { utc = false } = {}) {
  const dm = /^(-?\d{1,6})-(\d{2})-(\d{2})$/.exec(String(date).trim());
  const tm = /^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(String(time).trim() || '00:00');
  if (!dm || !tm) return null;
  const [y, mo, d] = dm.slice(1).map(Number);
  const [h, mi, s = 0] = tm.slice(1).map((v) => (v === undefined ? 0 : Number(v)));
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return null;
  const dt = new Date(0);
  if (utc) {
    dt.setUTCFullYear(y, mo - 1, d); // setFullYear keeps years 0–99 literal (the Date constructor maps them to 19xx)
    dt.setUTCHours(h, mi, s, 0);
    if (dt.getUTCDate() !== d) return null; // e.g. 31 February
  } else {
    dt.setFullYear(y, mo - 1, d);
    dt.setHours(h, mi, s, 0);
    if (dt.getDate() !== d && dt.getHours() === h) return null;
  }
  const ms = dt.getTime();
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : null;
}

const pad = (n, l = 2) => String(n).padStart(l, '0');

// Current date and time as input values: { date: "YYYY-MM-DD", time: "HH:MM:SS" }.
export function nowParts(d = new Date(), { utc = false } = {}) {
  const g = (local, u) => (utc ? d[u]() : d[local]());
  return {
    date: `${pad(g('getFullYear', 'getUTCFullYear'), 4)}-${pad(g('getMonth', 'getUTCMonth') + 1)}-${pad(g('getDate', 'getUTCDate'))}`,
    time: `${pad(g('getHours', 'getUTCHours'))}:${pad(g('getMinutes', 'getUTCMinutes'))}:${pad(g('getSeconds', 'getUTCSeconds'))}`,
  };
}
