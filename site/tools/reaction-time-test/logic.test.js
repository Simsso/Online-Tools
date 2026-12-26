import test from 'node:test';
import assert from 'node:assert/strict';
import { ReactionTest, stats, randomDelay, updateBests, MIN_DELAY_MS, MAX_DELAY_MS } from './logic.js';

test('random delay stays within bounds', () => {
  assert.equal(randomDelay(() => 0), MIN_DELAY_MS);
  assert.ok(randomDelay(() => 0.999999) < MAX_DELAY_MS);
  assert.equal(randomDelay(() => 0.5), (MIN_DELAY_MS + MAX_DELAY_MS) / 2);
});

test('stats', () => {
  assert.equal(stats([]), null);
  assert.deepEqual(stats([200]), { n: 1, mean: 200, median: 200, best: 200, worst: 200, sd: 0 });
  const s = stats([300, 200, 250, 210]);
  assert.equal(s.mean, 240);
  assert.equal(s.median, 230);
  assert.equal(s.best, 200);
  assert.equal(s.worst, 300);
  assert.ok(Math.abs(s.sd - Math.sqrt((60 ** 2 + 40 ** 2 + 10 ** 2 + 30 ** 2) / 3)) < 1e-9);
  assert.equal(stats([1, 2, 3]).median, 2);
});

test('a full round with a too-early press', () => {
  const t = new ReactionTest({ trials: 2, random: () => 0 });
  assert.deepEqual(t.press(0), { type: 'wait', delay: MIN_DELAY_MS });
  assert.equal(t.signal(1500), true);
  assert.deepEqual(t.press(1720), { type: 'hit', ms: 220, done: false });
  assert.equal(t.state, 'result');
  t.press(2000);
  assert.deepEqual(t.press(2100), { type: 'early' }); // before the signal
  assert.equal(t.signal(3500), false); // the pending signal is void
  assert.equal(t.state, 'early');
  assert.equal(t.press(4000).type, 'wait'); // retry the same trial
  t.signal(5500);
  assert.deepEqual(t.press(5750), { type: 'hit', ms: 250, done: true });
  assert.deepEqual(t.times, [220, 250]);
  assert.equal(t.state, 'done');
  // pressing again starts a new round
  assert.equal(t.press(9000).type, 'wait');
  assert.deepEqual(t.times, []);
});

test('negative times are clamped', () => {
  const t = new ReactionTest({ trials: 1 });
  t.press(0); t.signal(100);
  assert.equal(t.press(99).ms, 0);
});

test('personal bests', () => {
  let b = updateBests(null, [250, 230], { complete: false });
  assert.deepEqual(b, { average: null, single: 230 });
  b = updateBests(b, [240, 260], { complete: true });
  assert.deepEqual(b, { average: 250, single: 230 });
  b = updateBests(b, [200, 280], { complete: true });
  assert.deepEqual(b, { average: 240, single: 200 });
  assert.deepEqual(updateBests(b, [], { complete: true }), b);
});
