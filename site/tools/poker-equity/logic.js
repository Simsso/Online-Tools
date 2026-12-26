// Texas Hold'em equity for 2–9 players with known cards or hand ranges, on any board.
// A player's possible holdings are a list of combos ([card, card]); the deal is uniform over all
// combinations of holdings that don't share cards, and the board is completed from the rest.
import { evaluate, rng, parseCard, cardCode } from '../../assets/js/poker.js';

export const RANK_CHARS = '23456789TJQKA';
export const MAX_PLAYERS = 9;
const CAT_DIV = 16 ** 5;

// ---- hand classes ("AKs", "TT", "QJo") ----

export const pairClass = (r) => ({ hi: r, lo: r, kind: 'pair' });
export function className({ hi, lo, kind }) {
  const s = RANK_CHARS[hi] + RANK_CHARS[lo];
  return kind === 'pair' ? s : s + kind;
}

// All combos of a class, optionally excluding cards.
export function classCombos({ hi, lo, kind }) {
  const out = [];
  for (let s1 = 0; s1 < 4; s1++) {
    for (let s2 = 0; s2 < 4; s2++) {
      if (kind === 'pair' ? s2 <= s1 : kind === 's' ? s2 !== s1 : s2 === s1) continue;
      out.push([hi * 4 + s1, lo * 4 + s2]);
    }
  }
  return out;
}

export function allCombos() {
  const out = [];
  for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) out.push([b, a]);
  return out;
}

const rankIndex = (ch) => RANK_CHARS.indexOf(ch.toUpperCase());

// Parses one class token without modifiers: "AA", "AK", "AKs", "AKo". Returns a list of classes.
function parseClassToken(tok) {
  const m = /^([2-9TJQKA])([2-9TJQKA])([so]?)$/i.exec(tok);
  if (!m) return null;
  let a = rankIndex(m[1]), b = rankIndex(m[2]);
  const suffix = m[3].toLowerCase();
  if (a === b) return suffix ? null : [pairClass(a)];
  if (a < b) [a, b] = [b, a];
  const kinds = suffix ? [suffix] : ['s', 'o'];
  return kinds.map((kind) => ({ hi: a, lo: b, kind }));
}

// Parses a range like "QQ+, AKs, A5s-A2s, KQo, AsKd, As, random".
// Returns { combos } (deduplicated, as [high card, low card]) or { error }.
export function parseRange(text) {
  const tokens = text.split(/[\s,;]+/).filter(Boolean);
  if (!tokens.length || tokens.some((t) => /^(random|any|\*|\?\??|xx)$/i.test(t))) return { combos: allCombos() };
  const seen = new Set();
  const combos = [];
  const add = (c) => {
    const [x, y] = c[0] > c[1] ? c : [c[1], c[0]];
    const key = x * 52 + y;
    if (!seen.has(key)) { seen.add(key); combos.push([x, y]); }
  };
  const addClasses = (classes) => classes.forEach((cl) => classCombos(cl).forEach(add));
  for (const raw of tokens) {
    const tok = raw.replace(/10/g, 'T');
    let m;
    // specific combo "AsKd"
    if ((m = /^([2-9TJQKA][cdhs])([2-9TJQKA][cdhs])$/i.exec(tok))) {
      const a = parseCard(m[1]), b = parseCard(m[2]);
      if (a === b) return { error: `"${raw}" uses the same card twice.` };
      add([a, b]);
      continue;
    }
    // single card "As": that card plus any other
    if ((m = /^([2-9TJQKA][cdhs])$/i.exec(tok))) {
      const a = parseCard(m[1]);
      for (let b = 0; b < 52; b++) if (b !== a) add([a, b]);
      continue;
    }
    // "QQ+", "ATs+"
    if ((m = /^(.+)\+$/.exec(tok))) {
      const base = parseClassToken(m[1]);
      if (!base) return { error: `"${raw}" is not a valid range.` };
      for (const cl of base) {
        if (cl.kind === 'pair') for (let r = cl.hi; r <= 12; r++) addClasses([pairClass(r)]);
        else for (let r = cl.lo; r < cl.hi; r++) addClasses([{ ...cl, lo: r }]);
      }
      continue;
    }
    // "99-66", "A5s-A2s", "KQo-KTo"
    if ((m = /^(.+)-(.+)$/.exec(tok))) {
      const from = parseClassToken(m[1]), to = parseClassToken(m[2]);
      if (!from || !to || from.length !== to.length) return { error: `"${raw}" is not a valid range.` };
      for (let i = 0; i < from.length; i++) {
        const a = from[i], b = to[i];
        if (a.kind !== b.kind) return { error: `"${raw}" mixes different hand types.` };
        if (a.kind === 'pair') {
          for (let r = Math.min(a.hi, b.hi); r <= Math.max(a.hi, b.hi); r++) addClasses([pairClass(r)]);
        } else {
          if (a.hi !== b.hi) return { error: `"${raw}": both ends need the same high card.` };
          for (let r = Math.min(a.lo, b.lo); r <= Math.max(a.lo, b.lo); r++) addClasses([{ ...a, lo: r }]);
        }
      }
      continue;
    }
    const cls = parseClassToken(tok);
    if (!cls) return { error: `"${raw}" is not a valid hand or range.` };
    addClasses(cls);
  }
  return { combos };
}

// ---- 13×13 grid <-> range text ----

// Grid cell (row, col), both 0 = ace … 12 = deuce. Diagonal = pairs, above = suited, below = offsuit.
export function cellClass(row, col) {
  const a = 12 - row, b = 12 - col;
  if (a === b) return pairClass(a);
  return a > b ? { hi: a, lo: b, kind: 's' } : { hi: b, lo: a, kind: 'o' };
}

// Compact text for a set of class names, e.g. {AA, KK, QQ, AKs, AQs} -> "QQ+, AQs+".
export function classesToText(names) {
  const has = (cl) => names.has(className(cl));
  const parts = [];
  // pairs: runs from high to low
  let r = 12;
  while (r >= 0) {
    if (!has(pairClass(r))) { r--; continue; }
    const top = r;
    while (r - 1 >= 0 && has(pairClass(r - 1))) r--;
    const bottom = r;
    const t = RANK_CHARS[top] + RANK_CHARS[top], b = RANK_CHARS[bottom] + RANK_CHARS[bottom];
    parts.push(top === bottom ? t : top === 12 ? `${b}+` : `${t}-${b}`);
    r--;
  }
  for (const kind of ['s', 'o']) {
    for (let hi = 12; hi >= 1; hi--) {
      let lo = hi - 1;
      while (lo >= 0) {
        if (!has({ hi, lo, kind })) { lo--; continue; }
        const top = lo;
        while (lo - 1 >= 0 && has({ hi, lo: lo - 1, kind })) lo--;
        const bottom = lo;
        const n = (x) => className({ hi, lo: x, kind });
        parts.push(top === bottom ? n(top) : top === hi - 1 ? `${n(bottom)}+` : `${n(top)}-${n(bottom)}`);
        lo--;
      }
    }
  }
  return parts.join(', ');
}

// Set of class names fully contained in a combo list (for showing a typed range on the grid).
export function combosToClassNames(combos) {
  const keys = new Set(combos.map(([a, b]) => (a > b ? a * 52 + b : b * 52 + a)));
  const names = new Set();
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 13; col++) {
      const cl = cellClass(row, col);
      if (classCombos(cl).every(([a, b]) => keys.has(a > b ? a * 52 + b : b * 52 + a))) names.add(className(cl));
    }
  }
  return names;
}

// ---- player specs ----

// A spec is the text stored per player: "" (random hand), "As", "AsKd" (known cards) or a range.
export const CARDS_SPEC = /^(?:[2-9TJQKA][cdhs]){0,2}$/i;
export const specCards = (spec) => (spec.match(/../g) ?? []).map(parseCard);

// Combos for a player spec, excluding dead cards (board and other players' known cards).
export function playerCombos(spec, dead) {
  let combos;
  if (CARDS_SPEC.test(spec)) {
    const known = specCards(spec);
    if (known.length === 2) combos = [known];
    else if (known.length === 1) combos = Array.from({ length: 52 }, (_, b) => [known[0], b]).filter(([a, b]) => a !== b);
    else combos = allCombos();
  } else {
    const r = parseRange(spec);
    if (r.error) return r;
    combos = r.combos;
  }
  return { combos: combos.filter(([a, b]) => !dead.has(a) && !dead.has(b)) };
}

// Known cards of a spec that are fixed for every deal (so other players can't hold them).
export function fixedCards(spec) {
  return CARDS_SPEC.test(spec) ? specCards(spec) : [];
}

// ---- equity computation ----

export const emptyResult = (n) => ({
  deals: 0,
  win: new Array(n).fill(0),
  tie: new Array(n).fill(0),
  equity: new Array(n).fill(0), // sum of shares (1/winners)
  cats: Array.from({ length: n }, () => new Array(9).fill(0)),
});

export function mergeResult(into, r) {
  into.deals += r.deals;
  for (let i = 0; i < into.win.length; i++) {
    into.win[i] += r.win[i]; into.tie[i] += r.tie[i]; into.equity[i] += r.equity[i];
    for (let c = 0; c < 9; c++) into.cats[i][c] += r.cats[i][c];
  }
  return into;
}

// Scores one showdown. hands: per player an array [h0, h1, b0..b4] (board already filled in).
function showdown(hands, scores, res) {
  const n = hands.length;
  let best = -1, winners = 0;
  for (let i = 0; i < n; i++) {
    const s = evaluate(hands[i]);
    scores[i] = s;
    res.cats[i][Math.floor(s / CAT_DIV)]++;
    if (s > best) { best = s; winners = 1; } else if (s === best) winners++;
  }
  const share = 1 / winners;
  for (let i = 0; i < n; i++) {
    if (scores[i] !== best) continue;
    if (winners === 1) res.win[i]++; else res.tie[i]++;
    res.equity[i] += share;
  }
  res.deals++;
}

const choose = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return Math.round(r); };

// Prepares a situation. specs: player spec strings; board: known board cards.
// Returns { ranges, board } or { error }.
export function prepare(specs, board) {
  if (specs.length < 2) return { error: 'At least two players are needed.' };
  const known = [...board];
  for (const s of specs) known.push(...fixedCards(s));
  if (new Set(known).size !== known.length) return { error: 'A card is used more than once.' };
  const ranges = [];
  for (let i = 0; i < specs.length; i++) {
    const dead = new Set(board);
    specs.forEach((s, j) => { if (j !== i) fixedCards(s).forEach((c) => dead.add(c)); });
    const r = playerCombos(specs[i], dead);
    if (r.error) return { error: `Player ${i + 1}: ${r.error}` };
    if (!r.combos.length) return { error: `Player ${i + 1}: no hand in the range is possible with the cards already in use.` };
    ranges.push(r.combos);
  }
  return { ranges, board: [...board] };
}

// Upper bound on the number of hand evaluations an exact enumeration needs.
export function exactCostBound({ ranges, board }) {
  const k = 5 - board.length;
  const rest = 52 - board.length - 2 * ranges.length;
  return ranges.reduce((p, r) => p * r.length, 1) * choose(rest, k) * ranges.length;
}

// Monte Carlo: n random deals. Returns a result, or { error } if no valid deal can be found.
export function simulate({ ranges, board }, n, random = rng()) {
  const players = ranges.length;
  const res = emptyResult(players);
  const hands = ranges.map(() => new Array(7));
  const scores = new Array(players);
  const used = new Uint8Array(52);
  let failures = 0;
  for (let t = 0; t < n; t++) {
    used.fill(0);
    for (const c of board) used[c] = 1;
    let ok = true;
    for (let i = 0; i < players && ok; i++) {
      const r = ranges[i];
      const [a, b] = r[Math.floor(random() * r.length)];
      if (used[a] || used[b]) { ok = false; break; }
      used[a] = used[b] = 1;
      hands[i][0] = a; hands[i][1] = b;
    }
    if (!ok) {
      // rejection keeps the deal uniform over all non-conflicting combinations
      if (++failures > 20000 && res.deals === 0) return { error: 'The ranges conflict: no deal is possible where all players hold different cards.' };
      t--;
      continue;
    }
    for (let j = 0; j < 5; j++) {
      let c;
      if (j < board.length) c = board[j];
      else { do c = Math.floor(random() * 52); while (used[c]); used[c] = 1; }
      for (let i = 0; i < players; i++) hands[i][2 + j] = c;
    }
    showdown(hands, scores, res);
  }
  return res;
}

// All valid holdings assignments (one combo per player, no shared cards), capped.
export function assignments({ ranges }, cap = Infinity) {
  const out = [];
  const used = new Uint8Array(52);
  const cur = new Array(ranges.length);
  const rec = (i) => {
    if (out.length > cap) return;
    if (i === ranges.length) { out.push(cur.slice()); return; }
    for (const combo of ranges[i]) {
      if (used[combo[0]] || used[combo[1]]) continue;
      used[combo[0]] = used[combo[1]] = 1;
      cur[i] = combo;
      rec(i + 1);
      used[combo[0]] = used[combo[1]] = 0;
    }
  };
  rec(0);
  return out;
}

// Exact enumeration, split into work units so callers can report progress and stay responsive.
// Returns { total, units, run(unit) } where run(unit) returns a partial result; or null if > cap evaluations.
export function exactPlan(sit, capEvaluations = Infinity) {
  const { ranges, board } = sit;
  const players = ranges.length;
  const k = 5 - board.length;
  const rest = 52 - board.length - 2 * players;
  const perAssignment = choose(rest, k);
  const as = assignments(sit, Math.floor(capEvaluations / (perAssignment * players)));
  if (as.length * perAssignment * players > capEvaluations) return null;
  if (!as.length) return { total: 0, units: [], run: () => emptyResult(players) };
  // a unit = one assignment and (if cards are missing) one choice of the lowest new board card
  const units = [];
  for (let a = 0; a < as.length; a++) {
    if (k === 0) units.push([a, -1]);
    else for (let f = 0; f <= rest - k; f++) units.push([a, f]);
  }
  const run = ([ai, first]) => {
    const res = emptyResult(players);
    const hands = Array.from({ length: players }, () => new Array(7));
    const scores = new Array(players);
    const used = new Uint8Array(52);
    for (const c of board) used[c] = 1;
    as[ai].forEach(([a, b], i) => { hands[i][0] = a; hands[i][1] = b; used[a] = used[b] = 1; });
    const deck = [];
    for (let c = 0; c < 52; c++) if (!used[c]) deck.push(c);
    const set = (j, c) => { for (let i = 0; i < players; i++) hands[i][2 + j] = c; };
    board.forEach((c, j) => set(j, c));
    if (k === 0) { showdown(hands, scores, res); return res; }
    set(board.length, deck[first]);
    // remaining k-1 cards from deck[first+1 …]
    const rec = (pos, from) => {
      if (pos === 5) { showdown(hands, scores, res); return; }
      for (let x = from; x <= deck.length - (5 - pos); x++) { set(pos, deck[x]); rec(pos + 1, x + 1); }
    };
    rec(board.length + 1, first + 1);
    return res;
  };
  return { total: as.length * perAssignment, units, run };
}

export function exact(sit) {
  const plan = exactPlan(sit);
  const res = emptyResult(sit.ranges.length);
  for (const u of plan.units) mergeResult(res, plan.run(u));
  return res;
}

// Percentages per player plus the 95% confidence half-width of each equity (Monte Carlo only).
export function summarize(res) {
  const n = res.deals || 1;
  return res.win.map((_, i) => {
    const eq = res.equity[i] / n;
    return {
      equity: eq * 100,
      win: (res.win[i] / n) * 100,
      tie: (res.tie[i] / n) * 100,
      margin: 196 * Math.sqrt((eq * (1 - eq)) / n),
      cats: res.cats[i].map((c) => (c / n) * 100),
    };
  });
}

// ---- URL state: #p=AsKd&p=QQ%2B%2CAKs&p=&b=Ah7c2d ----

export function encodeState(specs, board) {
  const q = new URLSearchParams();
  for (const s of specs) q.append('p', s);
  if (board.length) q.set('b', board.map(cardCode).join(''));
  return q.toString();
}

export function decodeState(hash) {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const specs = q.getAll('p').slice(0, MAX_PLAYERS);
  const b = q.get('b') ?? '';
  const board = /^(?:[2-9TJQKA][cdhs]){0,5}$/i.test(b) ? specCards(b) : [];
  return { specs, board };
}
