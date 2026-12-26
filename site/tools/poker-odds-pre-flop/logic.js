// Texas Hold'em heads-up pre-flop odds: card encoding, 7-card hand evaluator and Monte Carlo simulation.
// A card is an integer 0…51: rank = card >> 2 (0 = deuce … 12 = ace), suit = card & 3.

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 't', 'j', 'q', 'k', 'a'];
export const RANK_LABELS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King', 'Ace'];
export const RANK_SHORT = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUITS = ['c', 'd', 'h', 's'];
export const SUIT_SYMBOLS = { c: '♣', d: '♦', h: '♥', s: '♠' };

export const card = (rank, suit) => RANKS.indexOf(rank) * 4 + SUITS.indexOf(suit);
export const rankOf = (c) => RANKS[c >> 2];
export const suitOf = (c) => SUITS[c & 3];
export const cardLabel = (c) => `${RANK_SHORT[c >> 2]}${SUIT_SYMBOLS[suitOf(c)]}`;

// "As" / "Td" / "10h" -> card
export function parseCard(text) {
  const m = /^(10|[2-9tjqka])([cdhs])$/i.exec(text.trim());
  if (!m) return null;
  return card(m[1] === '10' ? 't' : m[1].toLowerCase(), m[2].toLowerCase());
}
export const cardCode = (c) => `${rankOf(c).toUpperCase()}${suitOf(c)}`;

export const CATEGORIES = ['High card', 'One pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];

// Highest straight in a 13-bit rank mask: returns the rank index of its top card, or -1. Handles the wheel (A-2-3-4-5).
function straightHigh(mask) {
  for (let top = 12; top >= 4; top--) {
    const run = 0b11111 << (top - 4);
    if ((mask & run) === run) return top;
  }
  return (mask & 0b1000000001111) === 0b1000000001111 ? 3 : -1;
}

// Top n set bits of a rank mask, highest first.
function topRanks(mask, n, out = []) {
  for (let r = 12; r >= 0 && out.length < n; r--) if (mask & (1 << r)) out.push(r);
  return out;
}

const score = (category, ranks) => {
  let s = category;
  for (let i = 0; i < 5; i++) s = s * 16 + (ranks[i] ?? 0);
  return s;
};

// Evaluates the best 5-card hand out of 5–7 cards. Higher score = better hand; equal score = split.
export function evaluate(cards) {
  const counts = new Array(13).fill(0);
  const suitMasks = [0, 0, 0, 0];
  const suitCounts = [0, 0, 0, 0];
  let mask = 0;
  for (const c of cards) {
    const r = c >> 2, s = c & 3;
    counts[r]++;
    suitMasks[s] |= 1 << r;
    suitCounts[s]++;
    mask |= 1 << r;
  }

  const flushSuit = suitCounts.findIndex((n) => n >= 5);
  if (flushSuit >= 0) {
    const sf = straightHigh(suitMasks[flushSuit]);
    if (sf >= 0) return score(8, [sf]);
  }

  const quads = [], trips = [], pairs = [];
  for (let r = 12; r >= 0; r--) {
    if (counts[r] === 4) quads.push(r);
    else if (counts[r] === 3) trips.push(r);
    else if (counts[r] === 2) pairs.push(r);
  }

  if (quads.length) return score(7, [quads[0], ...topRanks(mask & ~(1 << quads[0]), 1)]);
  if (trips.length && (trips.length > 1 || pairs.length)) {
    const pair = Math.max(trips[1] ?? -1, pairs[0] ?? -1);
    return score(6, [trips[0], pair]);
  }
  if (flushSuit >= 0) return score(5, topRanks(suitMasks[flushSuit], 5));
  const st = straightHigh(mask);
  if (st >= 0) return score(4, [st]);
  if (trips.length) return score(3, [trips[0], ...topRanks(mask & ~(1 << trips[0]), 2)]);
  if (pairs.length >= 2) return score(2, [pairs[0], pairs[1], ...topRanks(mask & ~(1 << pairs[0]) & ~(1 << pairs[1]), 1)]);
  if (pairs.length) return score(1, [pairs[0], ...topRanks(mask & ~(1 << pairs[0]), 3)]);
  return score(0, topRanks(mask, 5));
}

export const categoryOf = (s) => CATEGORIES[Math.floor(s / 16 ** 5)];

// Small fast seeded PRNG (sfc32) returning floats in [0, 1).
export function rng(seed = (Math.random() * 2 ** 32) >>> 0) {
  let a = 0x9e3779b9, b = 0x243f6a88, c = 0xb7e15162, d = seed >>> 0;
  const next = () => {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    const t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    const r = (t + d) | 0;
    c = (c + r) | 0;
    return (r >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next();
  return next;
}

// Checks two starting hands ([card, card] each): all four cards must be defined and distinct.
export function validSituation(h1, h2) {
  const all = [...h1, ...h2];
  return all.every((c) => Number.isInteger(c) && c >= 0 && c < 52) && new Set(all).size === 4;
}

// Simulates n random boards. Returns { win, split, loss } counts from hand 1's perspective.
export function simulate(h1, h2, n, random = rng()) {
  const deck = [];
  for (let c = 0; c < 52; c++) if (!h1.includes(c) && !h2.includes(c)) deck.push(c);
  const a = [h1[0], h1[1], 0, 0, 0, 0, 0];
  const b = [h2[0], h2[1], 0, 0, 0, 0, 0];
  const result = { win: 0, split: 0, loss: 0 };
  const len = deck.length;
  for (let i = 0; i < n; i++) {
    // partial Fisher–Yates: the last five slots become the board
    for (let k = 0; k < 5; k++) {
      const j = Math.floor(random() * (len - k));
      const last = len - 1 - k;
      const tmp = deck[j]; deck[j] = deck[last]; deck[last] = tmp;
      a[2 + k] = b[2 + k] = deck[last];
    }
    const sa = evaluate(a), sb = evaluate(b);
    if (sa > sb) result.win++;
    else if (sa < sb) result.loss++;
    else result.split++;
  }
  return result;
}

// Exact odds: evaluates every possible board. The work is split by the board's lowest card
// (index `first` into the 48 remaining cards) so callers can report progress; summing
// enumerateBoards(h1, h2, f) over f = 0..47 covers all C(48, 5) = 1,712,304 boards once.
export const REMAINING = 48;
export function enumerateBoards(h1, h2, first) {
  const deck = [];
  for (let c = 0; c < 52; c++) if (!h1.includes(c) && !h2.includes(c)) deck.push(c);
  const a = [h1[0], h1[1], deck[first], 0, 0, 0, 0];
  const b = [h2[0], h2[1], deck[first], 0, 0, 0, 0];
  const result = { win: 0, split: 0, loss: 0 };
  const n = deck.length;
  for (let i = first + 1; i < n; i++) {
    a[3] = b[3] = deck[i];
    for (let j = i + 1; j < n; j++) {
      a[4] = b[4] = deck[j];
      for (let k = j + 1; k < n; k++) {
        a[5] = b[5] = deck[k];
        for (let l = k + 1; l < n; l++) {
          a[6] = b[6] = deck[l];
          const sa = evaluate(a), sb = evaluate(b);
          if (sa > sb) result.win++;
          else if (sa < sb) result.loss++;
          else result.split++;
        }
      }
    }
  }
  return result;
}

// Percentages and the 95% confidence half-width (in percentage points) of the win probability.
export function summarize({ win, split, loss }) {
  const n = win + split + loss;
  const pct = (x) => (n ? (x / n) * 100 : 0);
  const p = n ? win / n : 0;
  return { n, win: pct(win), split: pct(split), loss: pct(loss), margin: n ? 196 * Math.sqrt((p * (1 - p)) / n) : 0 };
}
