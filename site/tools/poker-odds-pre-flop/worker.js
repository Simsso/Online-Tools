// Runs the Monte Carlo simulation (or the exact enumeration) off the main thread and streams intermediate results.
import { simulate, rng, enumerateBoards, REMAINING } from './logic.js';

const BATCH = 25_000;

self.onmessage = ({ data: { h1, h2, total, budgetMs, exact } }) => {
  if (exact) {
    const counts = { win: 0, split: 0, loss: 0 };
    let first = 0;
    const step = () => {
      const r = enumerateBoards(h1, h2, first++);
      counts.win += r.win; counts.split += r.split; counts.loss += r.loss;
      const finished = first >= REMAINING;
      self.postMessage({ ...counts, finished, exact: true, progress: first / REMAINING });
      if (!finished) setTimeout(step, 0);
    };
    step();
    return;
  }
  const random = rng();
  const counts = { win: 0, split: 0, loss: 0 };
  const start = performance.now();
  let done = 0;
  const step = () => {
    const r = simulate(h1, h2, Math.min(BATCH, total - done), random);
    counts.win += r.win; counts.split += r.split; counts.loss += r.loss;
    done += BATCH;
    const finished = done >= total || performance.now() - start > budgetMs;
    self.postMessage({ ...counts, finished });
    if (!finished) setTimeout(step, 0);
  };
  step();
};
