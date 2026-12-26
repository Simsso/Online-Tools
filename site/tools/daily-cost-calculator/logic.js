export const DAYS_PER_YEAR = 365; // the original divided by 356 (typo)

// Parses an amount field. Empty → 0. Returns NaN for garbage.
// Accepts "2799", "2,799", "2.799,50", "1,000,000.5", "12,5" (decimal comma) and "1.000.000".
// A comma followed by groups of exactly three digits (or repeated dots) is a thousands separator; a single dot is always decimal.
export function parseAmount(raw) {
  let s = String(raw).trim().replace(/[\s'_]/g, '');
  if (s === '') return 0;
  const lastDot = s.lastIndexOf('.'), lastComma = s.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    // both present: the later one is the decimal separator
    const [thousands, decimal] = lastComma > lastDot ? [/\./g, ','] : [/,/g, '.'];
    s = s.replace(thousands, '').replace(decimal, '.');
  } else if (lastDot >= 0 || lastComma >= 0) {
    const sep = lastDot >= 0 ? '.' : ',';
    const parts = s.split(sep);
    const grouped = /^[-+]?\d{1,3}$/.test(parts[0]) && parts.slice(1).every((p) => /^\d{3}$/.test(p));
    if (grouped && !(sep === '.' && parts.length === 2)) s = parts.join(''); // "2.799" stays a decimal
    else if (parts.length === 2) s = parts.join('.');
    else return NaN;
  }
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}

// years: lifetime (> 0, may be fractional); oneTime: payment at the start; annual/monthly: recurring expenses.
// Returns the cost per day, month, year and in total over the lifetime, or null if the input is invalid.
export function dailyCost({ years, oneTime = 0, annual = 0, monthly = 0 }) {
  if (![years, oneTime, annual, monthly].every(Number.isFinite) || years <= 0) return null;
  const recurringPerYear = annual + monthly * 12;
  const total = oneTime + recurringPerYear * years;
  const perYear = total / years;
  return { perDay: perYear / DAYS_PER_YEAR, perMonth: perYear / 12, perYear, total };
}

export const EXAMPLES = [
  { id: 'mac', label: 'MacBook Pro', years: 4, oneTime: 2799, annual: 0, monthly: 0 },
  { id: 'shoes', label: 'Male leather shoes', years: 2, oneTime: 140, annual: 0, monthly: 0 },
  { id: 'house', label: 'Single-family house', years: 50, oneTime: 800000, annual: 0, monthly: 500 },
];
