import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCard, rng } from '../../assets/js/poker.js';
import {
  parseRange, classesToText, combosToClassNames, prepare, exact, simulate, summarize, exactCostBound,
  exactPlan, encodeState, decodeState, cellClass, className,
} from './logic.js';

const cards = (s) => s.split(' ').map(parseCard);
const near = (got, expected, tol, msg) => assert.ok(Math.abs(got - expected) < tol, `${msg}: ${got.toFixed(3)} vs ${expected}`);
const count = (text) => parseRange(text).combos.length;

test('range parser: classes, plus, dash, combos, single cards, any', () => {
  assert.equal(count('AA'), 6);
  assert.equal(count('AKs'), 4);
  assert.equal(count('AKo'), 12);
  assert.equal(count('AK'), 16);
  assert.equal(count('KA'), 16);
  assert.equal(count('QQ+'), 18);
  assert.equal(count('22+'), 78);
  assert.equal(count('ATs+'), 16); // ATs AJs AQs AKs
  assert.equal(count('KTo+'), 36); // KTo KJo KQo
  assert.equal(count('99-66'), 24);
  assert.equal(count('A5s-A2s'), 16);
  assert.equal(count('AsKd'), 1);
  assert.equal(count('As'), 51);
  assert.equal(count('random'), 1326);
  assert.equal(count(''), 1326);
  assert.equal(count('QQ+, AKs, A5s-A2s'), 38);
  assert.equal(count('AA, AA, AsAh'), 6); // deduplicated
  assert.equal(count('1010'), 6); // "10" accepted for tens
  for (const bad of ['xyz', 'AKx', 'AsAs', 'AKs-QJs', 'AA-KQs', 'QQ+-']) assert.ok(parseRange(bad).error, bad);
});

test('grid <-> text', () => {
  assert.equal(className(cellClass(0, 0)), 'AA');
  assert.equal(className(cellClass(0, 1)), 'AKs');
  assert.equal(className(cellClass(1, 0)), 'AKo');
  assert.equal(className(cellClass(12, 12)), '22');
  const text = 'QQ+, 99-66, AKs, A5s-A2s, KTo+';
  assert.equal(classesToText(combosToClassNames(parseRange(text).combos)), text);
  assert.equal(classesToText(new Set(['AKs', 'AQs', 'AJs'])), 'AJs+');
  assert.equal(classesToText(new Set(['22'])), '22');
});

test('exact: AsAh vs KcKd pre-flop = 81.065 / 0.382 (all 1,712,304 boards)', () => {
  const res = exact(prepare(['AsAh', 'KcKd'], []));
  assert.equal(res.deals, 1712304);
  const [a, k] = summarize(res);
  near(a.win, 81.065, 0.001, 'win'); near(a.tie, 0.382, 0.001, 'tie'); near(k.win, 18.554, 0.001, 'loss');
  near(a.equity + k.equity, 100, 1e-9, 'equities sum to 100');
});

test('exact: flop, turn and river', () => {
  // AhKh vs 2c2d on Qh 7h 3s: 566 of the 990 turn/river combinations win (checked by a separate brute force)
  const flopRes = exact(prepare(['AhKh', '2c2d'], cards('Qh 7h 3s')));
  assert.equal(flopRes.deals, 990);
  assert.equal(flopRes.win[0], 566);
  const flop = summarize(flopRes);
  near(flop[0].equity + flop[1].equity, 100, 1e-9, 'sum');
  // on the turn (4d) there are 44 rivers; AK wins with any of the 9 remaining hearts or the 3 aces and 3 kings
  const turn = exact(prepare(['AhKh', '2c2d'], cards('Qh 7h 3s 4d')));
  assert.equal(turn.deals, 44);
  assert.equal(turn.win[0], 9 + 6); // 9 hearts left, 3 aces + 3 kings
  // river: a fixed showdown
  const river = summarize(exact(prepare(['AhKh', '2c2d'], cards('Qh 7h 3s 4d 9h'))));
  assert.equal(river[0].win, 100);
});

test('exact: three-way chops and split shares', () => {
  // the board plays for everyone: a royal flush on the board
  const royal = summarize(exact(prepare(['2c3d', '4c5d', '7s8s'], cards('Ah Kh Qh Jh Th'))));
  for (const p of royal) { near(p.equity, 100 / 3, 1e-9, 'third'); assert.equal(p.tie, 100); }
  // AK x3 on a dry board: everyone plays A K + board
  const ak = summarize(exact(prepare(['AsKs', 'AdKd', 'AcKc'], cards('2h 7h 9c Td 3s'))));
  for (const p of ak) near(p.equity, 100 / 3, 1e-9, 'AK chop');
  // two players split, the third loses: equity 50/50/0
  const two = summarize(exact(prepare(['AsKs', 'AdKd', '2c3c'], cards('Ah Kh 9c Td 8s'))));
  near(two[0].equity, 50, 1e-9, 'p1'); near(two[1].equity, 50, 1e-9, 'p2'); near(two[2].equity, 0, 1e-9, 'p3');
});

test('ranges with dead cards and conflicts', () => {
  // AA vs AA range: only AcAd remains for player 2
  const sit = prepare(['AsAh', 'AA'], []);
  assert.equal(sit.ranges[1].length, 1);
  assert.ok(prepare(['AsAh', 'AsKd'], []).error, 'duplicate known cards');
  assert.ok(prepare(['AsAh', 'AsAh'], []).error);
  assert.ok(prepare(['AsAh', 'AhAs'], []).error);
  // player 2's range is fully blocked
  assert.ok(prepare(['AsAh', 'AsAh,AhAs'], cards('Ac Ad 2c')).error);
  // range vs range where every combination conflicts
  const conflict = prepare(['AsAh', 'AdAc', 'AA'], []);
  assert.ok(conflict.error);
});

test('Monte Carlo matches exact within tolerance; ranges vs ranges', () => {
  const sit = prepare(['AsAh', 'KcKd'], []);
  const mc = summarize(simulate(sit, 200_000, rng(7)));
  near(mc[0].equity, 81.255, 0.5, 'AA equity');
  assert.ok(mc[0].margin > 0.1 && mc[0].margin < 0.25);
  // range vs range: QQ+,AKs vs JJ-TT is enumerable on the turn; compare MC with exact
  const r = prepare(['QQ+, AKs', 'JJ-TT'], cards('2c 7d 9h 3s'));
  const ex = summarize(exact(r));
  const est = summarize(simulate(r, 200_000, rng(3)));
  near(est[0].equity, ex[0].equity, 0.6, 'range equity');
});

test('three random hands: everyone ~33%', () => {
  const s = summarize(simulate(prepare(['', '', ''], []), 150_000, rng(11)));
  for (const p of s) near(p.equity, 100 / 3, 0.7, 'random hand');
});

test('cost bound and exact plan cap', () => {
  const sit = prepare(['AsAh', 'KcKd'], []);
  assert.equal(exactCostBound(sit), 1712304 * 2);
  assert.equal(exactPlan(sit, 1000), null);
  assert.ok(exactPlan(sit, 4_000_000));
});

test('URL state round trip', () => {
  const hash = encodeState(['AsKd', 'QQ+, AKs', ''], cards('Ah 7c 2d'));
  const { specs, board } = decodeState(`#${hash}`);
  assert.deepEqual(specs, ['AsKd', 'QQ+, AKs', '']);
  assert.deepEqual(board, cards('Ah 7c 2d'));
  assert.deepEqual(decodeState('#b=zz').board, []);
});
