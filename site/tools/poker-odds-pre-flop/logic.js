// Texas Hold'em heads-up pre-flop odds: Monte Carlo simulation and exact enumeration.
// Card encoding and the hand evaluator live in the shared poker module.
import { evaluate, rng } from '../../assets/js/poker.js';

export * from '../../assets/js/poker.js';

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
