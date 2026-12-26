import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampBpm, parseSignature, defaultAccents, tickSeconds, tickInfo, tickSound, TapTempo, tempoMarking,
  normalize, toHash, fromHash, nextAccent, DEFAULTS, ACCENT, NORMAL, MUTE,
} from './logic.js';

test('clampBpm', () => {
  assert.equal(clampBpm(5), 20);
  assert.equal(clampBpm(999), 300);
  assert.equal(clampBpm('120.4'), 120);
  assert.equal(clampBpm('abc'), 20);
});

test('parseSignature', () => {
  assert.deepEqual(parseSignature('6/8'), { beats: 6, unit: 8 });
  assert.deepEqual(parseSignature(' 12/8 '), { beats: 12, unit: 8 });
  assert.equal(parseSignature('0/4'), null);
  assert.equal(parseSignature('17/4'), null);
  assert.equal(parseSignature('4/5'), null);
  assert.equal(parseSignature('x'), null);
});

test('default accents', () => {
  assert.deepEqual(defaultAccents(4, 4), [2, 1, 1, 1]);
  assert.deepEqual(defaultAccents(6, 8), [2, 1, 1, 2, 1, 1]);
  assert.deepEqual(defaultAccents(12, 8), [2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1]);
  assert.deepEqual(defaultAccents(3, 8), [2, 1, 1]);
  assert.deepEqual(defaultAccents(7, 8), [2, 1, 1, 1, 1, 1, 1]);
});

test('accent cycle', () => {
  assert.equal(nextAccent(ACCENT), NORMAL);
  assert.equal(nextAccent(NORMAL), MUTE);
  assert.equal(nextAccent(MUTE), ACCENT);
});

test('tick math', () => {
  assert.equal(tickSeconds(120), 0.5);
  assert.equal(tickSeconds(120, 4), 0.125);
  assert.ok(Math.abs(tickSeconds(90, 3) - 2 / 9) < 1e-12);
  assert.deepEqual(tickInfo(0, 4, 2), { beat: 0, sub: 0, bar: 0 });
  assert.deepEqual(tickInfo(3, 4, 2), { beat: 1, sub: 1, bar: 0 });
  assert.deepEqual(tickInfo(8, 4, 2), { beat: 0, sub: 0, bar: 1 });
  assert.deepEqual(tickInfo(14, 3, 3), { beat: 1, sub: 2, bar: 1 });
});

test('tick sounds follow accents', () => {
  const acc = [ACCENT, NORMAL, MUTE];
  assert.equal(tickSound({ beat: 0, sub: 0 }, acc), 'accent');
  assert.equal(tickSound({ beat: 1, sub: 0 }, acc), 'normal');
  assert.equal(tickSound({ beat: 1, sub: 1 }, acc), 'sub');
  assert.equal(tickSound({ beat: 2, sub: 0 }, acc), null);
  assert.equal(tickSound({ beat: 2, sub: 1 }, acc), null); // a muted beat mutes its subdivisions too
});

test('tap tempo averages recent taps and resets after a pause', () => {
  const t = new TapTempo();
  assert.equal(t.tap(1000), null);
  assert.equal(t.tap(1500), 120);
  assert.equal(t.tap(2000), 120);
  assert.equal(t.tap(2520), 118); // average of 506.7 ms
  assert.equal(t.tap(5000), null); // 2.48 s gap: start over
  assert.equal(t.tap(5250), 240);
  const many = new TapTempo({ maxTaps: 4 });
  [0, 1000, 2000, 2500, 3000, 3500].forEach((ms) => many.tap(ms));
  assert.equal(many.tap(4000), 120); // only the last 4 taps count
  assert.equal(new TapTempo().tap(0) ?? 'none', 'none');
  const fast = new TapTempo(); fast.tap(0);
  assert.equal(fast.tap(50), 300); // clamped
});

test('tempo markings', () => {
  assert.equal(tempoMarking(20), 'Larghissimo');
  assert.equal(tempoMarking(50), 'Largo');
  assert.equal(tempoMarking(100), 'Andante');
  assert.equal(tempoMarking(120), 'Allegro');
  assert.equal(tempoMarking(300), 'Prestissimo');
});

test('URL hash round trip and validation', () => {
  const s = { bpm: 132, beats: 6, unit: 8, sub: 3, accents: [2, 1, 0, 2, 1, 1] };
  assert.equal(toHash(s), 'bpm=132&sig=6/8&sub=3&acc=210211');
  assert.deepEqual(fromHash('#' + toHash(s)), s);
  assert.equal(fromHash(''), null);
  assert.equal(fromHash('#points=1'), null);
  // invalid parts fall back to defaults; accents that don't fit the signature are replaced
  assert.deepEqual(fromHash('#bpm=1000&sig=4/4&sub=9&acc=21'), { bpm: 300, beats: 4, unit: 4, sub: 1, accents: [2, 1, 1, 1] });
  assert.deepEqual(fromHash('#bpm=80'), { ...DEFAULTS, bpm: 80, accents: [2, 1, 1, 1] });
  assert.deepEqual(normalize({ bpm: 90, beats: 3, unit: 4, sub: 2, accents: [2, 9, 1] }).accents, [2, 1, 1]);
  assert.deepEqual(normalize(), { ...DEFAULTS, accents: [2, 1, 1, 1] });
  void NORMAL; void MUTE;
});
