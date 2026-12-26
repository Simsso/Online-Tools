import { $, el, debounce } from '../../assets/js/ui.js';
import { RANK_SHORT, SUIT_SYMBOLS, SUITS, CATEGORIES, cardLabel, cardCode, parseCard } from '../../assets/js/poker.js';
import {
  MAX_PLAYERS, CARDS_SPEC, specCards, parseRange, cellClass, className, classesToText, combosToClassNames,
  summarize, encodeState, decodeState,
} from './logic.js';

const PLAYER_COLORS = ['#2f6fb5', '#d0473e', '#2f9e5b', '#c98a12', '#8a4fc7', '#1d9aa8', '#c4487f', '#6b7a8f', '#7a8f2f'];
const isRed = (c) => (c & 3) === 1 || (c & 3) === 2;

// ---- state ----
const newPlayer = () => ({ mode: 'cards', cards: [null, null], range: '', grid: false });
let players = [newPlayer(), newPlayer()];
let board = [null, null, null, null, null];
let active = { p: 0, j: 0 }; // selected slot: { p: player, j } or { p: 'b', j }
let results = null; // latest summary per player

const slotCard = (s) => (s.p === 'b' ? board[s.j] : players[s.p].cards[s.j]);
const setSlot = (s, c) => { if (s.p === 'b') board[s.j] = c; else players[s.p].cards[s.j] = c; };
const sameSlot = (a, b) => a && b && a.p === b.p && a.j === b.j;

function allSlots() {
  const out = [];
  players.forEach((pl, p) => { if (pl.mode === 'cards') out.push({ p, j: 0 }, { p, j: 1 }); });
  for (let j = 0; j < 5; j++) out.push({ p: 'b', j });
  return out;
}

function usedCards(except) {
  const used = new Set();
  for (const s of allSlots()) if (!sameSlot(s, except) && slotCard(s) != null) used.add(slotCard(s));
  return used;
}

const specOf = (pl) => (pl.mode === 'cards' ? pl.cards.filter((c) => c != null).map(cardCode).join('') : pl.range.trim());
const boardCards = () => board.filter((c) => c != null);

// ---- rendering ----
const playersBox = $('#players');
const boardBox = $('#board');
const deckBox = $('#deck');

function slotButton(s, label) {
  const c = slotCard(s);
  const b = el('button', {
    type: 'button', class: `slot${c != null && isRed(c) ? ' red' : ''}${c == null ? ' empty' : ''}`,
    'aria-pressed': String(sameSlot(s, active)), 'aria-label': `${label}: ${c == null ? 'random' : cardLabel(c)}`,
  }, c == null ? '?' : cardLabel(c));
  b.addEventListener('click', () => { active = s; render({ focus: true }); });
  b.dataset.slot = `${s.p}-${s.j}`;
  return b;
}

// drag-to-paint state shared by all range grids (true = select, false = deselect)
let paint = null;
window.addEventListener('pointerup', () => { paint = null; });
window.addEventListener('pointercancel', () => { paint = null; });

function rangeGrid(pl, p) {
  const r = parseRange(pl.range);
  const names = pl.range.trim() && !r.error ? combosToClassNames(r.combos) : new Set();
  const grid = el('div', { class: 'range-grid', role: 'group', 'aria-label': `Player ${p + 1} range grid` });
  const toggle = (cell, value) => {
    const name = cell.dataset.cls;
    if (value) names.add(name); else names.delete(name);
    cell.setAttribute('aria-pressed', String(value));
    pl.range = classesToText(names);
    const input = playersBox.querySelector(`[data-range="${p}"]`);
    if (input) input.value = pl.range;
    changed({ debounced: true, rerender: false });
  };
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 13; col++) {
      const cl = cellClass(row, col);
      const name = className(cl);
      const cell = el('button', { type: 'button', class: `cell ${cl.kind}`, 'data-cls': name, 'aria-pressed': String(names.has(name)) }, name);
      cell.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        paint = !names.has(name);
        toggle(cell, paint);
      });
      cell.addEventListener('click', (e) => { if (e.detail === 0) toggle(cell, !names.has(name)); }); // keyboard
      grid.append(cell);
    }
  }
  // drag to paint (mouse and touch)
  grid.addEventListener('pointermove', (e) => {
    if (paint == null) return;
    const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.cell');
    if (cell && grid.contains(cell) && names.has(cell.dataset.cls) !== paint) toggle(cell, paint);
  });
  return grid;
}

function playerRow(pl, p) {
  const color = PLAYER_COLORS[p];
  const res = results?.[p];
  const row = el('div', { class: 'player', 'data-player': p, style: `--pc: ${color}` });
  const head = el('div', { class: 'p-head' });
  head.append(el('span', { class: 'p-label' }, el('span', { class: 'p-dot' }), `Player ${p + 1}`));
  const mode = el('div', { class: 'btn-group', role: 'group', 'aria-label': `Player ${p + 1} input` });
  for (const [m, label] of [['cards', 'Cards'], ['range', 'Range']]) {
    const b = el('button', { type: 'button', class: 'btn small', 'aria-pressed': String(pl.mode === m), 'data-mode': m }, label);
    b.addEventListener('click', () => {
      if (pl.mode === m) return;
      pl.mode = m;
      if (m === 'range' && !pl.range && pl.cards.some((c) => c != null)) pl.range = specOf({ ...pl, mode: 'cards' });
      if (m === 'cards' && active.p === p) active = { p: 'b', j: 0 };
      changed({});
    });
    mode.append(b);
  }
  head.append(mode);

  const input = el('div', { class: 'p-input' });
  if (pl.mode === 'cards') {
    input.append(el('div', { class: 'slots' }, slotButton({ p, j: 0 }, `Player ${p + 1}, card 1`), slotButton({ p, j: 1 }, `Player ${p + 1}, card 2`)));
  } else {
    const r = pl.range.trim() ? parseRange(pl.range) : null;
    const text = el('input', {
      type: 'text', class: 'range-input', value: pl.range, 'data-range': p, autocomplete: 'off', spellcheck: 'false',
      placeholder: 'e.g. QQ+, AKs, A5s-A2s', 'aria-label': `Player ${p + 1} range`, 'aria-invalid': String(Boolean(r?.error)),
    });
    text.addEventListener('input', () => { pl.range = text.value; changed({ debounced: true, rerender: false }); updateRangeInfo(p); });
    const gridBtn = el('button', { type: 'button', class: 'btn small', 'aria-pressed': String(pl.grid), 'aria-expanded': String(pl.grid) }, 'Grid');
    gridBtn.addEventListener('click', () => { pl.grid = !pl.grid; render(); });
    input.append(el('div', { class: 'range-line' }, text, gridBtn), el('span', { class: 'range-info muted small', 'data-range-info': p }));
  }
  head.append(input);

  const out = el('div', { class: 'p-result' });
  if (res) {
    out.append(
      el('span', { class: 'p-equity' }, `${res.equity.toFixed(2)}%`),
      el('span', { class: 'muted small' }, `win ${res.win.toFixed(2)}% · tie ${res.tie.toFixed(2)}%`),
    );
  }
  head.append(out);
  if (players.length > 2) {
    const rm = el('button', { type: 'button', class: 'btn ghost small remove', 'aria-label': `Remove player ${p + 1}`, title: 'Remove player' }, '×');
    rm.addEventListener('click', () => {
      players.splice(p, 1);
      active = { p: 'b', j: 0 };
      changed({});
    });
    head.append(rm);
  }
  row.append(head);
  row.append(el('div', { class: 'equity-bar', 'aria-hidden': 'true' }, el('div', { style: `width: ${res ? res.equity : 0}%` })));
  if (pl.mode === 'range' && pl.grid) row.append(rangeGrid(pl, p));
  return row;
}

function updateRangeInfo(p) {
  const info = playersBox.querySelector(`[data-range-info="${p}"]`);
  const input = playersBox.querySelector(`[data-range="${p}"]`);
  if (!info) return;
  const text = players[p].range.trim();
  if (!text) { info.textContent = 'Empty: any two cards'; input?.setAttribute('aria-invalid', 'false'); return; }
  const r = parseRange(text);
  input?.setAttribute('aria-invalid', String(Boolean(r.error)));
  info.textContent = r.error ?? `${r.combos.length} combos (${((r.combos.length / 1326) * 100).toFixed(1)}% of hands)`;
}

function renderDeck() {
  const used = usedCards(active);
  const mine = active ? slotCard(active) : null;
  deckBox.replaceChildren();
  for (const s of [3, 1, 0, 2].map((i) => SUITS[i])) { // ♠ ♦ ♣ ♥ rows
    for (let r = 12; r >= 0; r--) {
      const c = r * 4 + SUITS.indexOf(s);
      const b = el('button', {
        type: 'button', class: `deck-card${isRed(c) ? ' red' : ''}`, 'data-card': cardCode(c),
        'aria-label': cardLabel(c), 'aria-pressed': String(c === mine), disabled: used.has(c) || !active,
      }, el('span', {}, RANK_SHORT[r]), el('span', { class: 'suit' }, SUIT_SYMBOLS[s]));
      b.addEventListener('click', () => pick(c));
      deckBox.append(b);
    }
  }
}

function render({ focus = false } = {}) {
  // keep the active slot valid
  if (active && active.p !== 'b' && (active.p >= players.length || players[active.p].mode !== 'cards')) active = { p: 'b', j: 0 };
  playersBox.replaceChildren(...players.map(playerRow));
  players.forEach((pl, p) => { if (pl.mode === 'range') updateRangeInfo(p); });
  boardBox.replaceChildren(...board.map((_, j) => slotButton({ p: 'b', j }, ['Flop 1', 'Flop 2', 'Flop 3', 'Turn', 'River'][j])));
  renderDeck();
  $('#add-player').disabled = players.length >= MAX_PLAYERS;
  if (focus && active) document.querySelector(`[data-slot="${active.p}-${active.j}"]`)?.focus();
}

function pick(c) {
  if (!active) return;
  if (slotCard(active) === c) { setSlot(active, null); changed({ focus: true }); return; }
  if (usedCards(active).has(c)) return;
  setSlot(active, c);
  // advance to the next empty slot
  const slots = allSlots();
  const i = slots.findIndex((s) => sameSlot(s, active));
  const next = [...slots.slice(i + 1), ...slots.slice(0, i)].find((s) => slotCard(s) == null);
  if (next) active = next;
  changed({ focus: true });
}

// typing a card into the selected slot: rank key, then suit key; Backspace clears
let typedRank = null;
document.addEventListener('keydown', (e) => {
  if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest?.('input, textarea, select')) return;
  if (!e.target.closest?.('#tool')) return;
  const k = e.key.toLowerCase();
  if (k === 'backspace' || k === 'delete') {
    if (slotCard(active) != null) { setSlot(active, null); changed({ focus: true }); e.preventDefault(); }
    return;
  }
  if (/^[2-9tjqka]$/.test(k)) { typedRank = k; return; }
  if (k === '1') { typedRank = 't'; return; } // "10"
  if (k === '0' && typedRank === 't') return;
  if (/^[cdhs]$/.test(k) && typedRank) {
    const c = parseCard(typedRank + k);
    typedRank = null;
    if (c != null && !usedCards(active).has(c)) pick(c);
  }
});

// ---- computation ----
let worker = null;
const stopWorker = () => { worker?.terminate(); worker = null; };
const meta = $('#out-meta');
const errorBox = $('#error-msg');
const exactBtn = $('#exact-btn');

function showError(msg) {
  stopWorker();
  results = null;
  errorBox.textContent = msg;
  errorBox.hidden = false;
  meta.textContent = '';
  exactBtn.hidden = true;
  $('#cats').hidden = true;
  updateResults();
}

function updateResults() {
  players.forEach((_, p) => {
    const row = playersBox.querySelector(`[data-player="${p}"]`);
    if (!row) return;
    const res = results?.[p];
    const out = row.querySelector('.p-result');
    out.replaceChildren(...(res ? [
      el('span', { class: 'p-equity' }, `${res.equity.toFixed(2)}%`),
      el('span', { class: 'muted small' }, `win ${res.win.toFixed(2)}% · tie ${res.tie.toFixed(2)}%`),
    ] : []));
    row.querySelector('.equity-bar > div').style.width = `${res ? res.equity : 0}%`;
  });
  const table = $('#cat-table');
  if (!results) { table.replaceChildren(); return; }
  table.replaceChildren(
    el('thead', {}, el('tr', {}, el('th', {}, 'Hand'), ...players.map((_, p) => el('th', { class: 'num' }, `P${p + 1}`)))),
    el('tbody', {}, ...CATEGORIES.map((name, ci) => el('tr', {}, el('th', { scope: 'row' }, name),
      ...results.map((r) => el('td', { class: 'num' }, r.cats[ci] ? `${r.cats[ci].toFixed(r.cats[ci] < 0.1 ? 2 : 1)}%` : '–'))))),
  );
  $('#cats').hidden = false;
}

function run({ exact = false } = {}) {
  stopWorker();
  errorBox.hidden = true;
  exactBtn.hidden = true;
  const specs = players.map(specOf);
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onerror = () => showError('The equity could not be computed: your browser could not start the calculation (it needs module web workers).');
  worker.onmessage = ({ data }) => {
    if (data.error) { showError(data.error); return; }
    results = summarize(data.result);
    const n = data.result.deals.toLocaleString('en-US');
    if (data.exact) {
      meta.textContent = data.finished ? `Exact: all ${n} possible deals evaluated.` : `Computing exact equity… ${Math.round(data.progress * 100)}%`;
    } else {
      const margin = Math.max(...results.map((r) => r.margin));
      meta.textContent = `${data.finished ? 'Estimated from' : 'Simulating…'} ${n} random deals · equity ±${margin.toFixed(2)} percentage points (95% confidence)`;
      exactBtn.hidden = !(data.finished && data.exactPossible);
    }
    updateResults();
    if (data.finished) stopWorker();
  };
  worker.postMessage({ specs, board: boardCards(), exact });
}

const runSoon = debounce(run, 250);

function changed({ debounced = false, rerender = true, focus = false } = {}) {
  stopWorker();
  results = null;
  if (rerender) render({ focus });
  else updateResults();
  history.replaceState(null, '', `#${encodeState(players.map(specOf), boardCards())}`);
  meta.textContent = 'Calculating…';
  if (debounced) runSoon(); else run();
}

exactBtn.addEventListener('click', () => run({ exact: true }));

$('#add-player').addEventListener('click', () => {
  if (players.length >= MAX_PLAYERS) return;
  players.push(newPlayer());
  active = { p: players.length - 1, j: 0 };
  changed({});
});

$('#clear-btn').addEventListener('click', () => {
  players = [newPlayer(), newPlayer()];
  board = [null, null, null, null, null];
  active = { p: 0, j: 0 };
  changed({});
});

$('#random-btn').addEventListener('click', () => {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  players = players.map(() => ({ ...newPlayer(), cards: [deck.pop(), deck.pop()] }));
  board = [null, null, null, null, null];
  active = { p: 'b', j: 0 };
  changed({});
});

// ---- restore #p=AsKd&p=QQ%2B&b=Ah7c2d ----
const restored = decodeState(location.hash);
if (restored.specs.length >= 2) {
  players = restored.specs.map((s) => {
    const pl = newPlayer();
    if (CARDS_SPEC.test(s)) { const cs = specCards(s); pl.cards = [cs[0] ?? null, cs[1] ?? null]; } else { pl.mode = 'range'; pl.range = s; }
    return pl;
  });
  restored.board.forEach((c, j) => { board[j] = c; });
  // drop duplicates from an edited URL
  const seen = new Set();
  for (const s of allSlots()) {
    const c = slotCard(s);
    if (c == null) continue;
    if (seen.has(c)) setSlot(s, null); else seen.add(c);
  }
  active = allSlots().find((s) => slotCard(s) == null) ?? null;
}
render();
changed({ rerender: false });
