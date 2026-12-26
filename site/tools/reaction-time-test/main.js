import { $, $$, el, store } from '../../assets/js/ui.js';
import { ReactionTest, stats, updateBests } from './logic.js';

const pad = $('#rt-pad');
const icon = $('#rt-icon');
const big = $('#rt-big');
const small = $('#rt-small');
const live = $('#rt-live');
const trialsList = $('#rt-trials');
const summary = $('#rt-summary');
const trialsInput = $('#trials');

const SETTINGS_KEY = 'reaction-time:settings';
const BESTS_KEY = 'reaction-time:bests';
const settings = { trials: 5, cue: 'visual', ...store.get(SETTINGS_KEY, {}) };
let bests = store.get(BESTS_KEY, { average: null, single: null });

const touch = matchMedia('(pointer: coarse)').matches;
const verb = touch ? 'tap' : 'click';
const fmt = (ms) => `${Math.round(ms)} ms`;

let test = new ReactionTest({ trials: settings.trials });
let timer = null;
let frame = null;

// ---- sound cue (Web Audio; unlocked by the first press, as mobile browsers require) ----
let audio = null;
function unlockAudio() {
  if (settings.cue !== 'audio') return;
  audio ??= new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === 'suspended') audio.resume();
}
// Plays a short beep now and returns the estimated time (performance.now() scale) it is heard.
function beep() {
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.frequency.value = 880;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.4, t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + 0.16);
  return performance.now() + ((audio.outputLatency || 0) + (audio.baseLatency || 0)) * 1000;
}

// ---- display ----
const VIEWS = {
  idle: () => ['▶', 'Start', `${verb} or press Space`],
  waiting: () => (settings.cue === 'audio' ? ['🔈', 'Listen…', `${verb} at the beep`] : ['■', 'Wait…', 'for green']),
  go: () => ['●', touch ? 'Tap!' : 'Click!', ''],
  early: () => ['!', 'Too early', `${verb} to retry`],
};

function show(state, view = VIEWS[state]?.()) {
  pad.dataset.state = state;
  [icon.textContent, big.textContent, small.textContent] = view;
}

function renderTrials() {
  trialsList.replaceChildren(...Array.from({ length: test.trials }, (_, i) => {
    const ms = test.times[i];
    return el('li', { class: ms == null ? 'pending' : '' }, ms == null ? `${i + 1}` : `${Math.round(ms)}`);
  }));
}

function renderBests() {
  $('#best-average').textContent = bests.average == null ? '–' : fmt(bests.average);
  $('#best-single').textContent = bests.single == null ? '–' : fmt(bests.single);
  $('#reset-bests').hidden = bests.average == null && bests.single == null;
}

// Strip chart: one bar per trial, dashed line at the average.
function chart(times) {
  const s = stats(times);
  const W = 520, H = 140, pad = 24, top = 10;
  const max = Math.max(400, Math.ceil(s.worst / 100) * 100);
  const y = (ms) => top + (H - top - pad) * (1 - ms / max);
  const bw = (W - pad) / times.length;
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs, text) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text != null) n.textContent = text;
    return n;
  };
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Reaction times per trial, average ${Math.round(s.mean)} ms` });
  for (let g = 0; g <= max; g += max <= 600 ? 100 : 200) {
    svg.append(svgEl('line', { x1: pad, x2: W, y1: y(g), y2: y(g), class: 'grid' }));
    svg.append(svgEl('text', { x: pad - 4, y: y(g) + 4, 'text-anchor': 'end', class: 'axis' }, g));
  }
  // average line first, so bars and their labels sit on top of it
  svg.append(svgEl('line', { x1: pad, x2: W, y1: y(s.mean), y2: y(s.mean), class: 'avg' }));
  times.forEach((ms, i) => {
    const x = pad + i * bw + bw * 0.15;
    const cls = ms === s.best ? 'bar best' : ms === s.worst && times.length > 1 ? 'bar worst' : 'bar';
    svg.append(svgEl('rect', { x, y: y(ms), width: bw * 0.7, height: y(0) - y(ms), class: cls }));
    // value inside the top of the bar (clear of the average line); above it if the bar is too short
    const inside = y(0) - y(ms) > 20;
    if (times.length <= 20) svg.append(svgEl('text', { x: x + bw * 0.35, y: inside ? y(ms) + 14 : y(ms) - 3, 'text-anchor': 'middle', class: inside ? 'val in' : 'val' }, Math.round(ms)));
  });
  return svg;
}

function renderSummary() {
  const s = stats(test.times);
  summary.hidden = !s || test.state !== 'done';
  if (summary.hidden) return;
  $('#out-mean').textContent = fmt(s.mean);
  $('#out-median').textContent = fmt(s.median);
  $('#out-best').textContent = fmt(s.best);
  $('#out-worst').textContent = fmt(s.worst);
  $('#out-sd').textContent = s.n > 1 ? `±${Math.round(s.sd)} ms` : '–';
  $('#rt-chart').replaceChildren(chart(test.times));
}

function clearPending() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  timer = frame = null;
}

// ---- input ----
function press(timeStamp) {
  // event timestamps share performance.now()'s clock in current browsers; very old ones used epoch ms
  const now = timeStamp && timeStamp < 1e12 ? timeStamp : performance.now();
  unlockAudio();
  const r = test.press(now);
  if (r.type === 'wait') {
    summary.hidden = true;
    if (test.times.length === 0) renderTrials();
    show('waiting');
    timer = setTimeout(signal, r.delay);
  } else if (r.type === 'early') {
    clearPending();
    show('early');
    live.textContent = 'Too early';
  } else if (r.type === 'hit') {
    const rounded = Math.round(r.ms);
    show(r.done ? 'done' : 'result', [r.done ? '✓' : '', `${rounded} ms`, r.done ? `${verb} for a new round` : `${verb} for the next one · ${test.times.length}/${test.trials}`]);
    live.textContent = `${rounded} milliseconds`;
    bests = updateBests(bests, [r.ms], { complete: false });
    if (r.done) bests = updateBests(bests, test.times, { complete: true });
    store.set(BESTS_KEY, bests);
    renderTrials();
    renderBests();
    renderSummary();
  }
}

function signal() {
  timer = null;
  if (settings.cue === 'audio' && audio) {
    test.signal(beep());
    return;
  }
  // switch to green in the next frame and time from that frame
  frame = requestAnimationFrame((t) => {
    frame = null;
    if (test.signal(t)) show('go');
  });
}

pad.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault(); // no focus ring flash / text selection / emulated mouse events
  press(e.timeStamp);
});
document.addEventListener('keydown', (e) => {
  if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return;
  const t = e.target;
  // Space anywhere on the page, unless typing in a field or operating another control
  if (t !== pad && t !== document.body && t !== document.documentElement) return;
  e.preventDefault();
  press(e.timeStamp);
});

// ---- settings ----
function newRound() {
  clearPending();
  test = new ReactionTest({ trials: settings.trials });
  show('idle');
  renderTrials();
  summary.hidden = true;
}

trialsInput.value = settings.trials;
trialsInput.addEventListener('input', () => {
  const n = Math.round(Number(trialsInput.value));
  if (!Number.isFinite(n) || n < 1 || n > 50) return;
  settings.trials = n;
  store.set(SETTINGS_KEY, settings);
  newRound();
});

const cueButtons = $$('[data-cue]');
function showCue() {
  pad.dataset.cue = settings.cue;
  for (const b of cueButtons) b.setAttribute('aria-pressed', String(b.dataset.cue === settings.cue));
}
for (const b of cueButtons) {
  b.addEventListener('click', () => {
    settings.cue = b.dataset.cue;
    store.set(SETTINGS_KEY, settings);
    showCue();
    newRound();
  });
}

$('#reset-bests').addEventListener('click', () => {
  bests = { average: null, single: null };
  store.remove(BESTS_KEY);
  renderBests();
});

showCue();
renderBests();
newRound();
