// Reaction time test: pure state machine and statistics (no DOM).

export const MIN_DELAY_MS = 1500;
export const MAX_DELAY_MS = 5000;

// Random wait before the signal, uniformly in [MIN_DELAY_MS, MAX_DELAY_MS).
export const randomDelay = (random = Math.random) => MIN_DELAY_MS + random() * (MAX_DELAY_MS - MIN_DELAY_MS);

// Summary of a list of reaction times in ms. Standard deviation is the sample one (n - 1).
export function stats(times) {
  const n = times.length;
  if (!n) return null;
  const sorted = [...times].sort((a, b) => a - b);
  const mean = times.reduce((s, t) => s + t, 0) / n;
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const sd = n > 1 ? Math.sqrt(times.reduce((s, t) => s + (t - mean) ** 2, 0) / (n - 1)) : 0;
  return { n, mean, median, best: sorted[0], worst: sorted[n - 1], sd };
}

// States:
//   idle     – nothing started (or round finished: see `done`)
//   waiting  – signal is pending; pressing now is too early
//   go       – signal shown; pressing records a time
//   result   – one trial recorded, press to start the next
//   early    – pressed too early, press to retry the trial
//   done     – all trials recorded, press to start a new round
export class ReactionTest {
  constructor({ trials = 5, random = Math.random } = {}) {
    this.trials = trials;
    this.random = random;
    this.times = [];
    this.state = 'idle';
    this.goAt = null;
    this.delay = null;
  }

  // User pressed at time `now` (ms). Returns what happened:
  //   { type: 'wait', delay }   start waiting; caller calls signal() after `delay` ms
  //   { type: 'early' }         pressed before the signal
  //   { type: 'hit', ms, done } reaction recorded
  //   { type: 'ignored' }
  press(now) {
    switch (this.state) {
      case 'done':
        this.times = [];
      // falls through
      case 'idle':
      case 'result':
      case 'early':
        this.state = 'waiting';
        this.delay = randomDelay(this.random);
        return { type: 'wait', delay: this.delay };
      case 'waiting':
        this.state = 'early';
        return { type: 'early' };
      case 'go': {
        const ms = Math.max(0, now - this.goAt);
        this.times.push(ms);
        this.goAt = null;
        const done = this.times.length >= this.trials;
        this.state = done ? 'done' : 'result';
        return { type: 'hit', ms, done };
      }
      default:
        return { type: 'ignored' };
    }
  }

  // The signal appeared at time `now`. Ignored unless waiting (e.g. after a too-early press).
  signal(now) {
    if (this.state !== 'waiting') return false;
    this.state = 'go';
    this.goAt = now;
    return true;
  }

  // Abort the current round (settings changed).
  reset() {
    this.times = [];
    this.state = 'idle';
    this.goAt = null;
  }
}

// Personal bests: { average, single } in ms (null if none yet). Averages only count full rounds.
export function updateBests(bests, roundTimes, { complete }) {
  const next = { average: bests?.average ?? null, single: bests?.single ?? null };
  const s = stats(roundTimes);
  if (!s) return next;
  if (next.single == null || s.best < next.single) next.single = s.best;
  if (complete && (next.average == null || s.mean < next.average)) next.average = s.mean;
  return next;
}
