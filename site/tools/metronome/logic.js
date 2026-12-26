// Pure metronome logic: tempo limits, tap tempo, tick math, URL hash state, tempo markings.

export const BPM_MIN = 20;
export const BPM_MAX = 300;
export const clampBpm = (bpm) => Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(Number(bpm) || 0)));

export const SIGNATURES = ['2/4', '3/4', '4/4', '5/4', '6/8', '7/8', '12/8'];
export const SUBDIVISIONS = { 1: 'None', 2: 'Eighths', 3: 'Triplets', 4: 'Sixteenths' };
export const MAX_BEATS = 16;

// Accent levels per beat
export const MUTE = 0, NORMAL = 1, ACCENT = 2;
export const nextAccent = (level) => (level === ACCENT ? NORMAL : level === NORMAL ? MUTE : ACCENT);

// "6/8" -> { beats: 6, unit: 8 }; null if invalid
export function parseSignature(text) {
  const m = /^(\d{1,2})\/(2|4|8|16)$/.exec(String(text).trim());
  if (!m) return null;
  const beats = Number(m[1]);
  if (beats < 1 || beats > MAX_BEATS) return null;
  return { beats, unit: Number(m[2]) };
}

// Default accents: first beat accented; in compound meters (6/8, 9/8, 12/8) every group of three starts accented too.
export function defaultAccents(beats, unit = 4) {
  const compound = unit === 8 && beats % 3 === 0 && beats > 3;
  return Array.from({ length: beats }, (_, i) => (i === 0 || (compound && i % 3 === 0) ? ACCENT : NORMAL));
}

// Seconds between two clicks (beat or subdivision)
export const tickSeconds = (bpm, sub = 1) => 60 / bpm / sub;

// Which beat / subdivision a running tick counter refers to
export function tickInfo(tick, beats, sub) {
  const perBar = beats * sub;
  const inBar = ((tick % perBar) + perBar) % perBar;
  return { beat: Math.floor(inBar / sub), sub: inBar % sub, bar: Math.floor(tick / perBar) };
}

// Sound of a tick: 'accent' | 'normal' | 'sub' | null (silent)
export function tickSound(info, accents) {
  const level = accents[info.beat] ?? NORMAL;
  if (level === MUTE) return null;
  if (info.sub !== 0) return 'sub';
  return level === ACCENT ? 'accent' : 'normal';
}

// Tap tempo: averages the intervals of the most recent taps; a pause longer than resetMs starts over.
export class TapTempo {
  constructor({ resetMs = 2000, maxTaps = 8 } = {}) {
    this.resetMs = resetMs;
    this.maxTaps = maxTaps;
    this.taps = [];
  }

  // Records a tap at time t (ms). Returns the tempo in BPM, or null until there are two taps.
  tap(t) {
    const last = this.taps[this.taps.length - 1];
    if (last != null && (t - last > this.resetMs || t <= last)) this.taps = [];
    this.taps.push(t);
    if (this.taps.length > this.maxTaps) this.taps.shift();
    if (this.taps.length < 2) return null;
    const avg = (this.taps[this.taps.length - 1] - this.taps[0]) / (this.taps.length - 1);
    return clampBpm(60000 / avg);
  }

  reset() { this.taps = []; }
}

// Classical tempo markings (approximate, as found on common metronomes)
const MARKINGS = [
  [25, 'Larghissimo'], [40, 'Grave'], [60, 'Largo'], [66, 'Larghetto'], [76, 'Adagio'],
  [108, 'Andante'], [120, 'Moderato'], [156, 'Allegro'], [176, 'Vivace'], [200, 'Presto'], [Infinity, 'Prestissimo'],
];
export const tempoMarking = (bpm) => MARKINGS.find(([limit]) => bpm < limit)[1];

export const DEFAULTS = Object.freeze({ bpm: 100, beats: 4, unit: 4, sub: 1, accents: defaultAccents(4, 4) });

// Normalizes a settings object (from storage or the URL), falling back to defaults.
export function normalize(s = {}) {
  const sig = parseSignature(`${s.beats}/${s.unit}`) ?? { beats: DEFAULTS.beats, unit: DEFAULTS.unit };
  const sub = [1, 2, 3, 4].includes(Number(s.sub)) ? Number(s.sub) : 1;
  let accents = Array.isArray(s.accents) ? s.accents.map(Number) : [];
  accents = accents.length === sig.beats && accents.every((a) => [MUTE, NORMAL, ACCENT].includes(a))
    ? accents : defaultAccents(sig.beats, sig.unit);
  return { bpm: s.bpm == null ? DEFAULTS.bpm : clampBpm(s.bpm), ...sig, sub, accents };
}

// { bpm: 120, beats: 4, unit: 4, sub: 1, accents: [2,1,1,1] } <-> "bpm=120&sig=4/4&sub=1&acc=2111"
export function toHash(s) {
  return `bpm=${s.bpm}&sig=${s.beats}/${s.unit}&sub=${s.sub}&acc=${s.accents.join('')}`;
}

export function fromHash(hash) {
  const p = new URLSearchParams(String(hash).replace(/^#/, ''));
  if (!p.has('bpm') && !p.has('sig')) return null;
  const sig = parseSignature(p.get('sig') ?? '') ?? {};
  return normalize({
    bpm: p.has('bpm') ? p.get('bpm') : undefined,
    beats: sig.beats, unit: sig.unit,
    sub: p.get('sub'),
    accents: /^[012]+$/.test(p.get('acc') ?? '') ? [...p.get('acc')].map(Number) : null,
  });
}
