import { $ } from '../../assets/js/ui.js';
import { TypingSpeed, isCountedKey } from './logic.js';

const input = $('#main-input');
const stats = $('#stats');
const speedOut = $('#speed-output');
const cpmOut = $('#cpm-output');
const countOut = $('#count-output');
let meter = null;

function show() {
  const rate = meter?.perSecond();
  stats.hidden = rate == null;
  if (rate == null) return;
  speedOut.textContent = rate.toFixed(4);
  cpmOut.textContent = Math.round(rate * 60);
  countOut.textContent = meter.count;
}

input.addEventListener('keydown', (e) => {
  if (!isCountedKey(e.key)) return;
  if (meter === null || input.value.length === 0) meter = new TypingSpeed(); // a new attempt starts with an empty field
  meter.add(performance.now());
  show();
});

input.addEventListener('input', () => {
  if (input.value.length === 0) { meter = null; show(); }
});
