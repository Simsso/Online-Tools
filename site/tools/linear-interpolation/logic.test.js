import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { linearInterpolation, compute } from './logic.js';

// The original implementation, for comparison.
const legacy = vm.createContext({});
vm.runInContext(readFileSync(new URL('../../../tests/legacy/linear-interpolation.js', import.meta.url), 'utf8'), legacy);

const example = [[-1.5, -1.2], [-0.2, 0], [1, 0.5], [5, 1], [10, 1.2]].map(([x, y]) => ({ x, y }));

test('matches the original implementation', () => {
  const ours = linearInterpolation(example);
  const theirs = legacy.linearInterpolation(example.map((p) => ({ ...p })));
  assert.deepEqual(JSON.parse(JSON.stringify(ours)), JSON.parse(JSON.stringify(theirs)));
});

test('goes through every point and is undefined outside', () => {
  const { evaluate } = compute(example);
  for (const p of example) assert.ok(Math.abs(evaluate(p.x) - p.y) < 1e-12);
  assert.ok(Math.abs(evaluate(3) - 0.75) < 1e-12);
  assert.equal(evaluate(-2), undefined);
  assert.equal(evaluate(11), undefined);
});
