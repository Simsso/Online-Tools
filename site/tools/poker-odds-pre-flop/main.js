import { $, el } from '../../assets/js/ui.js';
import { RANKS, RANK_LABELS, RANK_SHORT, SUITS, SUIT_SYMBOLS, card, cardLabel, cardCode, parseCard, validSituation, summarize } from './logic.js';

const SUIT_ORDER = ['s', 'd', 'c', 'h'];
const TOTAL = 1_000_000; // boards per estimate
const BUDGET_MS = 4000;

// four card slots: hand 1 = slots 0,1; hand 2 = slots 2,3. Each slot: { rank, suit } (either may be null)
const slots = Array.from({ length: 4 }, () => ({ rank: null, suit: null }));
const slotCard = (i) => (slots[i].rank && slots[i].suit ? card(slots[i].rank, slots[i].suit) : null);
const buttons = []; // per slot: { ranks: Map, suits: Map }

for (const [h, picker] of [$('#starting-hand-1-picker'), $('#starting-hand-2-picker')].entries()) {
  for (let k = 0; k < 2; k++) {
    const slot = h * 2 + k;
    const ranks = new Map(), suits = new Map();
    const rankGroup = el('div', { class: 'btn-group', role: 'group', 'aria-label': `Hand ${h + 1}, card ${k + 1}: rank` });
    RANKS.forEach((r, i) => {
      const b = el('button', { type: 'button', class: 'btn small', 'data-rank': r, 'aria-pressed': 'false', title: RANK_LABELS[i], 'data-label': RANK_LABELS[i] }, RANK_SHORT[i]);
      b.addEventListener('click', () => { slots[slot].rank = r; changed(); });
      ranks.set(r, b);
      rankGroup.append(b);
    });
    const suitGroup = el('div', { class: 'btn-group', role: 'group', 'aria-label': `Hand ${h + 1}, card ${k + 1}: suit` });
    for (const s of SUIT_ORDER) {
      const name = { s: 'spades', d: 'diamonds', c: 'clubs', h: 'hearts' }[s];
      const b = el('button', { type: 'button', class: `btn small${s === 'd' || s === 'h' ? ' red' : ''}`, 'data-suit': s, 'aria-pressed': 'false', 'aria-label': name, title: name, 'data-label': name }, SUIT_SYMBOLS[s]);
      b.addEventListener('click', () => { slots[slot].suit = s; changed(); });
      suits.set(s, b);
      suitGroup.append(b);
    }
    buttons[slot] = { ranks, suits };
    picker.append(el('div', { class: 'card-row' }, el('span', { class: 'label' }, `Card ${k + 1}`), el('div', { class: 'card-pick' }, rankGroup, suitGroup)));
  }
}

function summaryHtml(i, j) {
  return [i, j].map((s) => {
    const c = slotCard(s);
    if (c == null) return '<span class="muted">?</span>';
    return `<span class="${'dh'.includes(slots[s].suit) ? 'red' : ''}">${cardLabel(c)}</span>`;
  }).join(' ');
}

// ---- simulation ----
let worker = null;
function stopWorker() { worker?.terminate(); worker = null; }

function showResult(counts, finished, { exact = false, progress = 0 } = {}) {
  const s = summarize(counts);
  const fmt = (pct, n) => `${pct.toFixed(2)}% (${n.toLocaleString('en-US')})`;
  $('#out-win').textContent = fmt(s.win, counts.win);
  $('#out-split').textContent = fmt(s.split, counts.split);
  $('#out-loss').textContent = fmt(s.loss, counts.loss);
  $('#bar-win').style.width = `${s.win}%`;
  $('#bar-split').style.width = `${s.split}%`;
  $('#bar-loss').style.width = `${s.loss}%`;
  if (exact) {
    $('#out-meta').textContent = finished
      ? `Exact: all ${s.n.toLocaleString('en-US')} possible boards evaluated.`
      : `Computing exact odds… ${Math.round(progress * 100)}% (${s.n.toLocaleString('en-US')} boards so far, not yet representative)`;
  } else {
    $('#out-meta').textContent = `${finished ? 'Estimated from' : 'Simulating…'} ${s.n.toLocaleString('en-US')} random boards · win ±${s.margin.toFixed(2)} percentage points (95% confidence)`;
  }
  $('#exact-btn').hidden = !(finished && !exact);
  $('#odds').dataset.state = finished ? 'done' : 'running';
}

function showWorkerError() {
  stopWorker();
  $('#error-msg').hidden = false;
  $('#odds').dataset.state = 'error';
}

let currentHands = null;
function run(h1, h2, { exact = false } = {}) {
  currentHands = [h1, h2];
  $('#error-msg').hidden = true;
  $('#exact-btn').hidden = true;
  stopWorker();
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    showResult(data, data.finished, data);
    if (data.finished) stopWorker();
  };
  worker.onerror = () => showWorkerError();
  worker.postMessage({ h1, h2, total: TOTAL, budgetMs: BUDGET_MS, exact });
}

// A card already used by another slot can't be picked: its button is disabled. If the current
// selection itself is a duplicate (e.g. from an edited URL), it stays enabled but is flagged.
function setTaken(b, taken, pressed) {
  b.disabled = taken && !pressed;
  b.classList.toggle('conflict', taken && pressed);
  b.title = taken ? `${b.dataset.label} (already in use)` : b.dataset.label;
}

function changed({ updateHash = true } = {}) {
  stopWorker();
  const cards = slots.map((_, i) => slotCard(i));
  // buttons: pressed state, and flag cards already used by another slot
  slots.forEach((slot, i) => {
    const others = new Set(cards.filter((c, j) => j !== i && c != null));
    for (const [r, b] of buttons[i].ranks) {
      b.setAttribute('aria-pressed', String(slot.rank === r));
      setTaken(b, slot.suit != null && others.has(card(r, slot.suit)), slot.rank === r);
    }
    for (const [s, b] of buttons[i].suits) {
      b.setAttribute('aria-pressed', String(slot.suit === s));
      setTaken(b, slot.rank != null && others.has(card(slot.rank, s)), slot.suit === s);
    }
  });
  $('#hand-1-summary').innerHTML = summaryHtml(0, 1);
  $('#hand-2-summary').innerHTML = summaryHtml(2, 3);

  const complete = cards.every((c) => c != null);
  const h1 = cards.slice(0, 2), h2 = cards.slice(2);
  const valid = complete && validSituation(h1, h2);
  $('#hint-msg').hidden = complete;
  $('#invalid-msg').hidden = !complete || valid;
  $('#odds').hidden = !valid;
  if (updateHash) history.replaceState(null, '', valid ? `#${h1.map(cardCode).join('')}-${h2.map(cardCode).join('')}` : location.pathname);
  if (valid) run(h1, h2);
}

function setCards(cards) {
  cards.forEach((c, i) => { slots[i].rank = RANKS[c >> 2]; slots[i].suit = SUITS[c & 3]; });
}

$('#exact-btn').addEventListener('click', () => currentHands && run(...currentHands, { exact: true }));

$('#random-btn').addEventListener('click', () => {
  const picked = new Set();
  while (picked.size < 4) picked.add(Math.floor(Math.random() * 52));
  setCards([...picked]);
  changed();
});
$('#clear-btn').addEventListener('click', () => {
  for (const s of slots) { s.rank = null; s.suit = null; }
  changed();
});

// restore #AsAh-KcKd
const m = /^#((?:[2-9TJQKA][cdhs]){2})-((?:[2-9TJQKA][cdhs]){2})$/i.exec(location.hash);
if (m) {
  const cards = (m[1] + m[2]).match(/../g).map(parseCard);
  if (cards.every((c) => c != null)) setCards(cards);
}
changed({ updateHash: false });
