import { $, el, onInput, store } from '../../assets/js/ui.js';
import {
  BPM_MIN, BPM_MAX, SIGNATURES, SUBDIVISIONS, MAX_BEATS, clampBpm, parseSignature, defaultAccents,
  tickSeconds, tickInfo, tickSound, nextAccent, TapTempo, tempoMarking, normalize, toHash, fromHash,
} from './logic.js';

const STORE_KEY = 'metronome:settings';
const LOOKAHEAD_S = 0.12;   // schedule clicks this far ahead on the audio clock
const TIMER_MS = 25;        // how often the scheduler wakes up
const LEVEL_NAMES = ['muted', 'normal', 'accented'];

let s = fromHash(location.hash) ?? normalize(store.get(STORE_KEY, {}));

const bpmDisplay = $('#bpm-display'), marking = $('#marking');
const slider = $('#bpm-slider'), bpmInput = $('#bpm-input');
const sigSelect = $('#sig-select'), customField = $('#custom-field'), customBeats = $('#custom-beats');
const subSelect = $('#sub-select'), beatsBox = $('#beats');
const startBtn = $('#start-btn'), tapBtn = $('#tap-btn');

for (const sig of SIGNATURES) sigSelect.append(el('option', { value: sig }, sig));
sigSelect.append(el('option', { value: 'custom' }, 'Custom…'));
for (const [v, label] of Object.entries(SUBDIVISIONS)) subSelect.append(el('option', { value: v }, label));
slider.min = bpmInput.min = BPM_MIN; slider.max = bpmInput.max = BPM_MAX; customBeats.max = MAX_BEATS;

// ---- rendering ----
let beatButtons = [];
function renderBeats() {
  beatButtons = s.accents.map((level, i) => {
    const b = el('button', { type: 'button', class: 'met-beat', 'data-level': level }, String(i + 1));
    b.addEventListener('click', () => {
      s.accents[i] = nextAccent(s.accents[i]);
      updateBeat(b, i);
      save();
    });
    updateBeat(b, i);
    return b;
  });
  beatsBox.replaceChildren(...beatButtons);
}
function updateBeat(b, i) {
  b.dataset.level = s.accents[i];
  b.setAttribute('aria-label', `Beat ${i + 1}: ${LEVEL_NAMES[s.accents[i]]}`);
}

function renderTempo({ fromInput = false } = {}) {
  bpmDisplay.textContent = s.bpm;
  marking.textContent = tempoMarking(s.bpm);
  slider.value = s.bpm;
  if (!fromInput) bpmInput.value = s.bpm;
}

function renderAll() {
  renderTempo();
  const sig = `${s.beats}/${s.unit}`;
  const preset = SIGNATURES.includes(sig);
  sigSelect.value = preset ? sig : 'custom';
  customField.hidden = preset;
  customBeats.value = s.beats;
  subSelect.value = String(s.sub);
  renderBeats();
}

function save() {
  store.set(STORE_KEY, s);
  history.replaceState(null, '', `#${toHash(s)}`);
}

function setBpm(bpm, opts) {
  s.bpm = clampBpm(bpm);
  renderTempo(opts);
  save();
}

function setSignature(beats, unit) {
  const sig = parseSignature(`${beats}/${unit}`);
  if (!sig) return;
  s.beats = sig.beats; s.unit = sig.unit;
  s.accents = defaultAccents(sig.beats, sig.unit);
  tick = 0; // a running metronome continues with the "one" of the new bar
  renderBeats();
  save();
}

// ---- controls ----
slider.addEventListener('input', () => setBpm(slider.value));
onInput(bpmInput, () => {
  const v = Number(bpmInput.value);
  if (bpmInput.value !== '' && v >= BPM_MIN && v <= BPM_MAX) setBpm(v, { fromInput: true });
});
bpmInput.addEventListener('blur', () => { bpmInput.value = s.bpm; });

// −/+ with press-and-hold repeat
for (const [btn, delta] of [[$('#bpm-down'), -1], [$('#bpm-up'), 1]]) {
  let hold = null;
  const stop = () => { clearTimeout(hold); clearInterval(hold); hold = null; };
  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    hold = setTimeout(() => { hold = setInterval(() => setBpm(s.bpm + delta), 60); }, 400);
  });
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointerleave', stop);
  btn.addEventListener('pointercancel', stop);
  btn.addEventListener('click', () => setBpm(s.bpm + delta));
}

sigSelect.addEventListener('input', () => {
  if (sigSelect.value === 'custom') {
    customField.hidden = false;
    setSignature(Number(customBeats.value) || s.beats, 4);
    customBeats.focus();
  } else {
    customField.hidden = true;
    const { beats, unit } = parseSignature(sigSelect.value);
    setSignature(beats, unit);
  }
});
onInput(customBeats, () => {
  const n = Number(customBeats.value);
  if (Number.isInteger(n) && n >= 1 && n <= MAX_BEATS) setSignature(n, 4);
});
subSelect.addEventListener('input', () => {
  const sub = Number(subSelect.value);
  tick = Math.ceil(tick / s.sub) * sub; // continue on the next beat with the new subdivision
  s.sub = sub;
  save();
});

const tapper = new TapTempo();
tapBtn.addEventListener('pointerdown', (e) => {
  // react on press, not release, for tight timing; the click that follows is ignored
  if (e.button !== 0) return;
  tap();
  tapBtn.dataset.pointerTap = '1';
});
tapBtn.addEventListener('click', () => {
  if (tapBtn.dataset.pointerTap) { delete tapBtn.dataset.pointerTap; return; }
  tap(); // keyboard activation
});
function tap() {
  const bpm = tapper.tap(performance.now());
  tapBtn.classList.remove('flash'); void tapBtn.offsetWidth; tapBtn.classList.add('flash');
  if (bpm != null) setBpm(bpm);
}

// ---- audio ----
let ctx = null;
let running = false, timer = null, nextTime = 0, tick = 0;
const queue = []; // scheduled ticks for the visual indicator: { time, beat, sub }

function click(time, kind) {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  const freq = { accent: 1760, normal: 1175, sub: 880 }[kind];
  const vol = { accent: 0.9, normal: 0.6, sub: 0.3 }[kind];
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(vol, time + 0.001);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
  osc.connect(gain).connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.06);
}

function schedule() {
  // Settings are read on every tick, so tempo, accent and signature changes apply immediately.
  while (nextTime < ctx.currentTime + LOOKAHEAD_S) {
    const info = tickInfo(tick, s.beats, s.sub);
    const kind = tickSound(info, s.accents);
    if (kind) click(nextTime, kind);
    queue.push({ time: nextTime, beat: info.beat, sub: info.sub });
    nextTime += tickSeconds(s.bpm, s.sub);
    tick++;
  }
}

let lastShown = null;
function draw() {
  if (!running) return;
  const now = ctx.currentTime;
  let current = null;
  while (queue.length && queue[0].time <= now) current = queue.shift();
  if (current) {
    lastShown?.classList.remove('active', 'sub');
    const b = beatButtons[current.beat];
    if (b) { b.classList.add('active'); b.classList.toggle('sub', current.sub !== 0); }
    lastShown = b;
    beatsBox.dataset.beat = current.beat + 1;
    beatsBox.dataset.ticks = Number(beatsBox.dataset.ticks ?? 0) + 1;
  }
  requestAnimationFrame(draw);
}

async function start() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') await ctx.resume();
  running = true;
  tick = 0; queue.length = 0;
  nextTime = ctx.currentTime + 0.05;
  schedule();
  timer = setInterval(schedule, TIMER_MS);
  startBtn.textContent = 'Stop';
  startBtn.setAttribute('aria-pressed', 'true');
  requestAnimationFrame(draw);
}

function stop() {
  running = false;
  clearInterval(timer);
  queue.length = 0;
  lastShown?.classList.remove('active', 'sub');
  lastShown = null;
  delete beatsBox.dataset.beat;
  startBtn.textContent = 'Start';
  startBtn.setAttribute('aria-pressed', 'false');
}

const toggle = () => (running ? stop() : start());
startBtn.addEventListener('click', toggle);

// Space toggles, unless the focus is in a control that uses Space itself
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t.closest?.('button, select, textarea, a') || (t.tagName === 'INPUT' && t.type !== 'range')) return;
  e.preventDefault();
  toggle();
});

// keep a running metronome in step with the browser's back/forward or an edited URL
window.addEventListener('hashchange', () => {
  const h = fromHash(location.hash);
  if (h) { s = h; renderAll(); }
});
// browsers suspend audio in background tabs; stop cleanly so the beat restarts on the "one"
document.addEventListener('visibilitychange', () => { if (document.hidden && running && ctx?.state !== 'running') stop(); });

renderAll();
if (location.hash && fromHash(location.hash)) store.set(STORE_KEY, s);
