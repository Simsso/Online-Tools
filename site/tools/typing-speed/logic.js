// Measures keystrokes per second from keystroke timestamps (milliseconds).
// n keystrokes span n − 1 intervals, so the rate is (n − 1) / (last − first).
export class TypingSpeed {
  constructor() { this.times = []; }

  add(timeMs) { this.times.push(timeMs); }

  get count() { return this.times.length; }

  available() {
    return this.times.length >= 2 && this.times[this.times.length - 1] > this.times[0];
  }

  perSecond() {
    if (!this.available()) return null;
    const t = this.times;
    return ((t.length - 1) * 1000) / (t[t.length - 1] - t[0]);
  }
}

// Keys that never produce a keystroke of their own (held together with other keys).
const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Fn', 'OS']);
export const isCountedKey = (key) => !MODIFIERS.has(key);
