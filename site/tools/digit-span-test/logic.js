// Digit span test logic: sequence generation and the order in which symbols must be entered.

export const MODES = {
  forward: 'Forward (default)',
  reversed: 'Reversed',
  ordered: 'Ordered',
};

export const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function generateSequence(length, symbols = DIGITS, random = Math.random) {
  return Array.from({ length }, () => symbols[Math.floor(random() * symbols.length)]);
}

// The sequence the user has to type for a given mode.
export function targetSequence(sequence, mode) {
  switch (mode) {
    case 'forward': return [...sequence];
    case 'reversed': return [...sequence].reverse();
    case 'ordered': return [...sequence].sort();
    default: throw new Error(`Invalid mode '${mode}'.`);
  }
}

// A running test: the current sequence and how much of the target has been entered.
export class DigitSpanTest {
  constructor({ length = 4, symbols = DIGITS, random = Math.random } = {}) {
    this.symbols = symbols;
    this.random = random;
    this.length = length;
    this.newSequence();
  }

  newSequence() {
    this.sequence = generateSequence(this.length, this.symbols, this.random);
    this.entered = [];
  }

  next() {
    this.length++;
    this.newSequence();
  }

  // Feeds one typed symbol. Returns 'ignored' (not a symbol), 'wrong', 'correct' or 'complete'.
  enter(symbol, mode) {
    if (!this.symbols.includes(symbol)) return 'ignored';
    const target = targetSequence(this.sequence, mode);
    if (target[this.entered.length] !== symbol) return 'wrong';
    this.entered.push(symbol);
    return this.entered.length === target.length ? 'complete' : 'correct';
  }
}

export const formatSequence = (seq) => seq.join(' ');
