// Conversions from Unix timestamps (seconds since 1970-01-01T00:00:00Z) to readable strings.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MAX_MS = 8.64e15; // range of the JavaScript Date object
const pad = (n) => String(n).padStart(2, '0');

// Parses user input into whole seconds (decimals are truncated, like the original parseInt). null if invalid.
export function parseTimestamp(raw) {
  const s = String(raw).trim().replace(/\u2212/g, '-').replace(/[\s_']/g, '');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  const n = Math.trunc(Number(s));
  return Number.isFinite(n) && Math.abs(n * 1000) <= MAX_MS ? n : null;
}

// True for values that are most likely milliseconds (13+ digits, i.e. after the year 2001 when read as ms).
export function looksLikeMilliseconds(seconds) {
  return Math.abs(seconds) >= 1e12;
}

// "26. Dec 2026 15:16:00" in the local time zone (the format of the original tool), or in UTC.
export function unixToTimeString(seconds, { utc = false } = {}) {
  const d = new Date(seconds * 1000);
  const get = (local, u) => (utc ? d[u]() : d[local]());
  return `${pad(get('getDate', 'getUTCDate'))}. ${MONTHS[get('getMonth', 'getUTCMonth')]} ${get('getFullYear', 'getUTCFullYear')} `
    + `${pad(get('getHours', 'getUTCHours'))}:${pad(get('getMinutes', 'getUTCMinutes'))}:${pad(get('getSeconds', 'getUTCSeconds'))}`;
}

export function toIso(seconds) {
  return new Date(seconds * 1000).toISOString().replace('.000Z', 'Z');
}

// "3 hours ago", "in 2 days", "now".
export function relativeTime(seconds, nowSeconds = Date.now() / 1000) {
  const diff = seconds - nowSeconds;
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [unit, size] of units) {
    if (Math.abs(diff) >= size || unit === 'second') return rtf.format(Math.round(diff / size), unit);
  }
  return '';
}
