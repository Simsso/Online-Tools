// Texas Hold'em basics shared by the poker tools: card encoding, 7-card hand evaluator and a fast PRNG.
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
