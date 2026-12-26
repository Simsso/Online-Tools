import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyCost, parseAmount, EXAMPLES } from './logic.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≉ ${b}`);

test('original formula, with 365 days per year', () => {
  // original: (annual*years + oneTime) / years / 356 with annual = yearly + 12*monthly
  const original = ({ years, oneTime, annual, monthly }) => ((annual + 12 * monthly) * years + oneTime) / years / 356;
  for (const ex of EXAMPLES) close(dailyCost(ex).perDay, original(ex) * 356 / 365);
  close(dailyCost(EXAMPLES[0]).perDay, 2799 / 4 / 365);
});

test('breakdown', () => {
  const r = dailyCost({ years: 50, oneTime: 800000, monthly: 500 });
  close(r.total, 800000 + 500 * 12 * 50);
  close(r.perYear, r.total / 50);
  close(r.perMonth, r.perYear / 12);
});

test('empty fields count as 0, decimals work, lifetime is required', () => {
  close(dailyCost({ years: 1, monthly: 30.5 }).perDay, 366 / 365);
  close(dailyCost({ years: 2.5, oneTime: 99.99 }).total, 99.99);
  assert.equal(dailyCost({ years: 0, oneTime: 10 }), null);
  assert.equal(dailyCost({ years: NaN, oneTime: 10 }), null);
});

test('amount parsing', () => {
  assert.equal(parseAmount(''), 0);
  assert.equal(parseAmount('2799.50'), 2799.5);
  assert.equal(parseAmount('12,5'), 12.5);
  assert.equal(parseAmount('2,799'), 2799);
  assert.equal(parseAmount('1,000,000'), 1000000);
  assert.equal(parseAmount('1,000,000.50'), 1000000.5);
  assert.equal(parseAmount('2.799,50'), 2799.5);
  assert.equal(parseAmount('1.000.000'), 1000000);
  assert.equal(parseAmount('0.5'), 0.5);
  assert.equal(parseAmount('2.799'), 2.799);
  assert.ok(Number.isNaN(parseAmount('1,2,3')));
  assert.ok(Number.isNaN(parseAmount('abc')));
});
