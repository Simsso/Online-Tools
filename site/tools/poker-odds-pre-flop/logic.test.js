import test from 'node:test';
import assert from 'node:assert/strict';
import { enumerateBoards, REMAINING, evaluate, parseCard, categoryOf, simulate, summarize, rng, validSituation, CATEGORIES } from './logic.js';

const hand = (s) => s.split(' ').map(parseCard);
const ev = (s) => evaluate(hand(s));

test('category of every hand type', () => {
  const cases = {
    'High card': 'As Kd 9h 7c 4s 3d 2h',
    'One pair': 'As Ad 9h 7c 4s 3d 2h',
    'Two pair': 'As Ad 9h 9c 4s 3d 2h',
    'Three of a kind': 'As Ad Ah 9c 4s 3d 2h',
    Straight: '9s Td Jh Qc Ks 3d 2h',
    Flush: 'As Ks 9s 7s 4s 3d 2h',
    'Full house': 'As Ad Ah 9c 9s 3d 2h',
    'Four of a kind': 'As Ad Ah Ac 9s 3d 2h',
    'Straight flush': '9s Ts Js Qs Ks 3d 2h',
  };
  for (const [cat, cards] of Object.entries(cases)) assert.equal(categoryOf(ev(cards)), cat, cards);
});

test('categories are ordered', () => {
  const order = ['As Kd 9h 7c 4s 3d 2h', 'As Ad 9h 7c 4s 3d 2h', 'As Ad 9h 9c 4s 3d 2h', 'As Ad Ah 9c 4s 3d 2h',
    '9s Td Jh Qc Ks 3d 2h', 'As Ks 9s 7s 4s 3d 2h', 'As Ad Ah 9c 9s 3d 2h', 'As Ad Ah Ac 9s 3d 2h', '9s Ts Js Qs Ks 3d 2h'];
  for (let i = 1; i < order.length; i++) assert.ok(ev(order[i]) > ev(order[i - 1]), CATEGORIES[i]);
});

test('wheel straight is the lowest straight; steel wheel', () => {
  assert.equal(categoryOf(ev('As 2d 3h 4c 5s Kd Qh')), 'Straight');
  assert.ok(ev('2s 3d 4h 5c 6s Kd Qh') > ev('As 2d 3h 4c 5s Kd Qh'));
  assert.equal(categoryOf(ev('As 2s 3s 4s 5s Kd Qh')), 'Straight flush');
  assert.ok(ev('6s 7s 8s 9s Ts Kd Qh') > ev('As 2s 3s 4s 5s Kd Qh'));
  assert.equal(categoryOf(ev('Qs Kd Ah 2c 3s 8d 9h')), 'High card', 'no wrap-around straight');
});

test('kickers decide', () => {
  assert.ok(ev('As Ad Kh 7c 4s 3d 2h') > ev('As Ad Qh 7c 4s 3d 2h'));
  assert.ok(ev('As Ad 9h 9c Ks 3d 2h') > ev('As Ad 9h 9c Qs 3d 2h'));
  // only the best five cards count: the sixth and seventh card do not matter
  assert.equal(ev('As Kd Qh Jc 9s 3d 2h'), ev('As Kd Qh Jc 9s 4d 3h'));
  // three pairs: the best two pairs plus the best kicker
  assert.equal(categoryOf(ev('As Ad Kh Kc Qs Qd 2h')), 'Two pair');
  assert.ok(ev('As Ad Kh Kc Qs Qd 2h') > ev('As Ad Kh Kc Js Jd 2h'));
  // two trips make a full house with the higher trips
  assert.ok(ev('As Ad Ah Kc Ks Kd 2h') > ev('As Ad Ah Qc Qs 3d 2h'));
  // flush compares all five cards
  assert.ok(ev('As Ks 9s 7s 5s 3d 2h') > ev('As Ks 9s 7s 4s 3d 2h'));
});

test('split pots: board plays', () => {
  const board = 'Ts Js Qd Kc Ah';
  assert.equal(ev(`2c 3d ${board}`), ev(`4c 5d ${board}`));
});

test('valid situation', () => {
  assert.ok(validSituation(hand('As Ah'), hand('Ks Kh')));
  assert.ok(!validSituation(hand('As Ah'), hand('As Kh')));
  assert.ok(!validSituation(hand('As As'), hand('Ks Kh')));
  assert.ok(!validSituation([parseCard('As'), undefined], hand('Ks Kh')));
});

// Reference equities from full enumeration of all 1,712,304 boards (matches published values,
// e.g. AA vs KK without shared suits: 81.06 / 0.38 / 18.55).
const near = (got, expected, tol, msg) => assert.ok(Math.abs(got - expected) < tol, `${msg}: ${got.toFixed(2)} vs ${expected}`);

test('AsAh vs KcKd ≈ 81.065 / 0.382 / 18.554', () => {
  const s = summarize(simulate(hand('As Ah'), hand('Kc Kd'), 200_000, rng(1)));
  near(s.win, 81.065, 0.5, 'win'); near(s.split, 0.382, 0.15, 'split'); near(s.loss, 18.554, 0.5, 'loss');
  assert.ok(s.margin > 0.1 && s.margin < 0.25);
});

test('AsKs vs QhQd ≈ 46.018 / 0.393 / 53.589', () => {
  const s = summarize(simulate(hand('As Ks'), hand('Qh Qd'), 200_000, rng(2)));
  near(s.win, 46.018, 0.5, 'win'); near(s.split, 0.393, 0.15, 'split'); near(s.loss, 53.589, 0.5, 'loss');
});

test('JsTs vs AdKc ≈ 40.968 / 0.423 / 58.609', () => {
  const s = summarize(simulate(hand('Js Ts'), hand('Ad Kc'), 200_000, rng(4)));
  near(s.win, 40.968, 0.5, 'win'); near(s.loss, 58.609, 0.5, 'loss');
});

test('identical hands in other suits mostly split', () => {
  const s = summarize(simulate(hand('As Kd'), hand('Ah Kc'), 100_000, rng(3)));
  assert.ok(s.split > 90, String(s.split));
  near(s.win, s.loss, 0.6, 'symmetric');
});

test('exact enumeration covers every board once: AsAh vs KcKd = 81.065 / 0.382 / 18.554', () => {
  const total = { win: 0, split: 0, loss: 0 };
  for (let f = 0; f < REMAINING; f++) {
    const r = enumerateBoards(hand('As Ah'), hand('Kc Kd'), f);
    total.win += r.win; total.split += r.split; total.loss += r.loss;
  }
  const s = summarize(total);
  assert.equal(s.n, 1712304);
  near(s.win, 81.065, 0.001, 'win'); near(s.split, 0.382, 0.001, 'split'); near(s.loss, 18.554, 0.001, 'loss');
});
