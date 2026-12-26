// Plays Morse code (dots, dashes, spaces and "/") with the Web Audio API.
// Timing follows the PARIS standard: dot = 1 unit, dash = 3, gap inside a letter = 1, between letters = 3, between words = 7.

let ctx = null;
let current = null; // { stop() }

export function stopMorse() {
  current?.stop();
  current = null;
}

/** Plays the code; returns a promise that resolves when playback ends or is stopped. */
export function playMorse(code, { wpm = 20, frequency = 600 } = {}) {
  stopMorse();
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume();
  const unit = 1.2 / wpm;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = frequency;
  gain.gain.value = 0;
  osc.connect(gain).connect(ctx.destination);

  let t = ctx.currentTime + 0.05;
  const tone = (units) => {
    gain.gain.setTargetAtTime(0.4, t, 0.004);
    t += units * unit;
    gain.gain.setTargetAtTime(0, t, 0.004);
    t += unit; // gap after every element
  };
  for (const ch of code) {
    if (ch === '.') tone(1);
    else if (ch === '-') tone(3);
    else if (ch === '/') t += 2 * unit; // " / ": 1 (after element) + 2 + 2 + 2 (the spaces) = 7 units
    else if (/\s/.test(ch)) t += 2 * unit; // letter gap: 1 (after element) + 2 = 3 units
  }
  osc.start();
  osc.stop(t + 0.05);

  return new Promise((resolve) => {
    const done = () => { if (current === handle) current = null; resolve(); };
    const handle = { stop() { try { osc.stop(); } catch { /* already stopped */ } } };
    current = handle;
    osc.onended = done;
  });
}
