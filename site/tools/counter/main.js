import { $, store } from '../../assets/js/ui.js';
import { increment, decrement, reset, sanitize } from './logic.js';

const output = $('#counter-output');
const incBtn = $('#increment-btn');
const decBtn = $('#decrement-btn');
const resetBtn = $('#reset-btn');
const KEY = 'counter:value';
let count = sanitize(store.get(KEY, 0));

function set(n) {
  count = n;
  store.set(KEY, count);
  output.textContent = String(count);
  decBtn.disabled = resetBtn.disabled = count <= 0;
}

incBtn.addEventListener('click', () => set(increment(count)));
decBtn.addEventListener('click', () => set(decrement(count)));
resetBtn.addEventListener('click', () => set(reset()));

// Space increments, unless a control has focus (Space would "click" it, double-counting) or a modifier is held.
// a focused control would also react to Space; disabled buttons (e.g. Reset at 0) don't, so they don't count
const controlFocused = () => document.activeElement?.matches('button:not(:disabled), input, select, textarea, a, [contenteditable]');
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' && e.key !== ' ') return;
  if (controlFocused() || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault(); // keep the page from scrolling
  if (!e.repeat) set(increment(count));
});

set(count);
