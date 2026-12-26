// Computes equities off the main thread: exact enumeration when cheap (or when asked for),
// otherwise Monte Carlo. Streams intermediate results.
import { rng } from '../../assets/js/poker.js';
import { prepare, exactCostBound, exactPlan, simulate, emptyResult, mergeResult } from './logic.js';

const AUTO_EXACT = 4_000_000; // evaluations done exactly right away (about a second)
const MAX_EXACT = 25_000_000; // largest enumeration offered via the button (several seconds, with progress)
const MC_DEALS = 2_000_000;
const MC_BUDGET_MS = 3000;
const SLICE_MS = 60;

self.onmessage = ({ data: { specs, board, exact } }) => {
  const sit = prepare(specs, board);
  if (sit.error) { self.postMessage({ error: sit.error, finished: true }); return; }
  const bound = exactCostBound(sit);
  const plan = exact || bound <= AUTO_EXACT ? exactPlan(sit, MAX_EXACT) : null;
  if (plan) return runExact(plan, sit.ranges.length);
  runMonteCarlo(sit, bound <= MAX_EXACT);
};

function runExact(plan, players) {
  const res = emptyResult(players);
  if (!plan.units.length) {
    self.postMessage({ error: 'The ranges conflict: no deal is possible where all players hold different cards.', finished: true });
    return;
  }
  let next = 0;
  const step = () => {
    const end = performance.now() + SLICE_MS;
    while (next < plan.units.length && performance.now() < end) mergeResult(res, plan.run(plan.units[next++]));
    const finished = next >= plan.units.length;
    self.postMessage({ result: res, exact: true, finished, progress: res.deals / plan.total });
    if (!finished) setTimeout(step, 0);
  };
  step();
}

function runMonteCarlo(sit, exactPossible) {
  const random = rng();
  const res = emptyResult(sit.ranges.length);
  const start = performance.now();
  const step = () => {
    const end = performance.now() + SLICE_MS;
    while (res.deals < MC_DEALS && performance.now() < end) {
      const r = simulate(sit, 2000, random);
      if (r.error) { self.postMessage({ error: r.error, finished: true }); return; }
      mergeResult(res, r);
    }
    const finished = res.deals >= MC_DEALS || performance.now() - start > MC_BUDGET_MS;
    self.postMessage({ result: res, exact: false, finished, exactPossible });
    if (!finished) setTimeout(step, 0);
  };
  step();
}
