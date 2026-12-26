import { $, el, store } from '../../assets/js/ui.js';
import { DigitSpanTest, DIGITS, formatSequence, targetSequence } from './logic.js';

const info = $('#info-output');
const preview = $('#sequence-preview');
const input = $('#primary-input');
const entered = $('#entered-output');
const lengthOut = $('#sequence-length');
const progress = $('#primary-progress-bar');
const primaryBtn = $('#primary-btn');
const repeatBtn = $('#repeat-btn');
const bestOut = $('#best-output');
const modeSelect = $('#test-mode');
const audioCheckbox = $('#audio-enabled');
const speedInput = $('#speed-millis');
const startInput = $('#starting-length');

// ---- settings (persisted) ----
const settings = { mode: 'forward', audio: true, speed: 1000, startLength: 4, ...store.get('digit-span:settings', {}) };
modeSelect.value = settings.mode;
audioCheckbox.checked = settings.audio;
speedInput.value = settings.speed;
startInput.value = settings.startLength;
const saveSettings = () => store.set('digit-span:settings', settings);

modeSelect.addEventListener('change', () => { settings.mode = modeSelect.value; saveSettings(); showBest(); });
audioCheckbox.addEventListener('change', () => { settings.audio = audioCheckbox.checked; saveSettings(); });
speedInput.addEventListener('change', () => {
  const v = parseInt(speedInput.value, 10);
  if (v > 0) { settings.speed = v; saveSettings(); } else speedInput.value = settings.speed;
});
startInput.addEventListener('change', () => {
  const v = parseInt(startInput.value, 10);
  if (v > 0) { settings.startLength = v; saveSettings(); } else startInput.value = settings.startLength;
});

// ---- best result per mode ----
const bestKey = () => `digit-span:best:${settings.mode}`;
function showBest() {
  const best = store.get(bestKey(), 0);
  bestOut.textContent = best ? `Your best (${modeSelect.selectedOptions[0].textContent}): ${best} digits` : '';
}
let roundSuccesses = 0; // longest sequence completed since the last (re)start
function recordSuccess(length) {
  roundSuccesses = Math.max(roundSuccesses, length);
  if (length > store.get(bestKey(), 0)) store.set(bestKey(), length);
  showBest();
}

// ---- audio: Web Audio, unlocked by the click that starts a sequence (needed on mobile browsers) ----
let audioCtx = null;
let buffers = null;
async function prepareAudio() {
  if (!settings.audio) return;
  audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') await audioCtx.resume().catch(() => {});
  buffers ??= Promise.all(DIGITS.map(async (d) => {
    try {
      const res = await fetch(`/assets/audio/numbers/${d}.mp3`);
      return await audioCtx.decodeAudioData(await res.arrayBuffer());
    } catch { return null; }
  }));
  await buffers;
}
async function play(symbol) {
  if (!settings.audio || !audioCtx || !buffers) return;
  const buffer = (await buffers)[DIGITS.indexOf(symbol)];
  if (!buffer) return;
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  src.connect(audioCtx.destination);
  src.start();
}

// ---- test flow ----
let test = null;
let lastLength = 0;
let state = 'loaded'; // loaded | showing | input | success | failed
let timers = [];

const setProgress = (fraction) => { progress.style.width = `${fraction * 100}%`; };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const later = (fn, ms) => timers.push(setTimeout(fn, ms));

async function startSequence(length, { fresh }) {
  clearTimers();
  if (fresh || !test) {
    test = new DigitSpanTest({ length });
    info.textContent = 'Test started. Try to remember the digits! Subsequently, type them into the input field.';
    info.className = 'notice';
  } else {
    test.next();
    info.textContent = 'Try to remember the digits!';
    info.className = 'notice';
  }
  lastLength = test.sequence.length;
  state = 'showing';
  lengthOut.textContent = `${test.sequence.length} symbols`;
  input.disabled = true;
  input.value = '';
  entered.textContent = '';
  primaryBtn.disabled = repeatBtn.disabled = true;
  primaryBtn.textContent = 'Next';
  setProgress(0);
  await prepareAudio();
  showSymbol(0);
}

function showSymbol(i) {
  const { sequence } = test;
  preview.textContent = sequence[i];
  play(sequence[i]);
  setProgress((i + 1) / sequence.length);
  // blank the display briefly before the next digit so repeated digits are visible as two
  later(() => { preview.innerHTML = '&nbsp;'; }, Math.max(settings.speed * 0.8, settings.speed - 250));
  later(() => (i + 1 < sequence.length ? showSymbol(i + 1) : sequenceShown()), settings.speed);
}

function sequenceShown() {
  state = 'input';
  preview.textContent = '…';
  setProgress(0);
  input.disabled = false;
  repeatBtn.disabled = false;
  input.focus();
}

// Row of digit tiles; `marks[i]` adds a class to tile i ('ok' | 'wrong').
const tiles = (digits, marks = []) => el('span', { class: 'dst-tiles' },
  digits.map((d, i) => el('span', { class: `dst-tile ${marks[i] ?? ''}`.trim() }, d)));

function failed(lastTyped) {
  state = 'failed';
  const target = targetSequence(test.sequence, settings.mode);
  const typed = [...test.entered, lastTyped];
  const pos = typed.length; // 1-based position of the wrong digit
  info.className = 'notice error';
  info.replaceChildren(
    el('strong', {}, `Wrong digit at position ${pos} of ${target.length}.`),
    ` ${roundSuccesses ? `Your longest correct sequence this round: ${roundSuccesses} digits.` : 'Try again with Restart, or Repeat to retry this length.'}`,
    el('div', { class: 'dst-compare' },
      ...(settings.mode !== 'forward' ? [el('span', { class: 'dst-compare-label' }, 'Shown'), tiles(test.sequence)] : []),
      el('span', { class: 'dst-compare-label' }, settings.mode === 'forward' ? 'Correct' : 'Expected'),
      tiles(target, target.map((_, i) => (i === pos - 1 ? 'expected' : ''))),
      el('span', { class: 'dst-compare-label' }, 'You'),
      tiles(typed, typed.map((_, i) => (i === pos - 1 ? 'wrong' : 'ok')))));
  preview.textContent = '✗';
  input.disabled = true;
  test = null;
  roundSuccesses = 0;
  primaryBtn.textContent = 'Restart';
  primaryBtn.disabled = repeatBtn.disabled = false;
  primaryBtn.focus();
}

function succeeded() {
  state = 'success';
  recordSuccess(test.sequence.length);
  info.className = 'notice success';
  info.textContent = `Correct! Press Next to continue with ${test.sequence.length + 1} digits.`;
  preview.textContent = '✓';
  input.disabled = true;
  primaryBtn.disabled = repeatBtn.disabled = false;
  primaryBtn.focus();
}

// Typed characters arrive through the input event (works with physical and virtual keyboards).
input.addEventListener('input', () => {
  const chars = [...input.value];
  input.value = '';
  for (const ch of chars) {
    if (state !== 'input') return;
    const r = test.enter(ch, settings.mode);
    if (r === 'ignored') continue;
    if (r === 'wrong') return failed(ch);
    entered.textContent = formatSequence(test.entered);
    setProgress(test.entered.length / test.sequence.length);
    if (r === 'complete') return succeeded();
  }
});

primaryBtn.addEventListener('click', () => {
  if (state === 'loaded' || state === 'failed') startSequence(settings.startLength, { fresh: true });
  else if (state === 'success') startSequence(null, { fresh: false });
});

repeatBtn.addEventListener('click', () => startSequence(lastLength, { fresh: true }));

showBest();
