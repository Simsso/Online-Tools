import { $, el, setNotice } from '../../assets/js/ui.js';
import { parseMatrix, solve, MatrixError } from './logic.js';

const input = $('#user-input');
const solveBtn = $('#solve');
const error = $('#error-msg');
const output = $('#output');
const kind = $('#solution-kind');
const values = $('#solution-values');
const table = $('#solution');

const EXAMPLES = ['1 2 3\n4 5 6', '2 1 -1 8\n-3 -1 2 -11\n-2 1 2 -3', '1 1 2\n2 2 4', '1 1 2\n2 2 5'];
let exampleIndex = 0;

const variable = (i) => [document.createTextNode('x'), el('sub', {}, String(i + 1))];
const number = (f) => (f.isInteger() ? [f.toString()] : [f.toString(), el('span', { class: 'approx' }, `≈ ${f.toDecimal()}`)]);

function run() {
  setNotice(error);
  let result;
  try {
    result = solve(parseMatrix(input.value));
  } catch (e) {
    output.hidden = true;
    setNotice(error, 'error', e instanceof MatrixError ? e.message : `Unexpected error: ${e.message}`);
    return;
  }

  values.replaceChildren();
  if (result.type === 'unique') {
    setNotice(kind);
    result.values.forEach((v, i) => values.append(el('li', {}, variable(i), ' = ', number(v))));
  } else if (result.type === 'none') {
    setNotice(kind, 'warn', 'The system is inconsistent: it has no solution (a row reduces to 0 = c with c ≠ 0).');
  } else {
    setNotice(kind, 'warn', `The system has infinitely many solutions. Free variable${result.free.length > 1 ? 's' : ''}: ${result.free.map((f) => `x${f + 1}`).join(', ')}.`);
    for (const e of result.expressions) {
      const parts = [e.constant.toString()];
      for (const t of e.terms) {
        const neg = t.coefficient.n < 0n, abs = neg ? t.coefficient.neg() : t.coefficient;
        parts.push(` ${neg ? '−' : '+'} ${abs.toString() === '1' ? '' : `${abs}·`}`, ...variable(t.variable));
      }
      values.append(el('li', {}, variable(e.variable), ' = ', parts));
    }
    for (const f of result.free) values.append(el('li', { class: 'muted' }, variable(f), ' is arbitrary'));
  }

  const vars = result.rref[0].length - 1;
  table.replaceChildren(...result.rref.map((row) => el('tr', {},
    row.map((v, j) => el('td', { class: j === vars ? 'rhs' : null, title: v.toDecimal() }, v.toString())))));
  output.hidden = false;
}

solveBtn.addEventListener('click', run);
$('#fill-example').addEventListener('click', () => {
  input.value = EXAMPLES[exampleIndex++ % EXAMPLES.length];
  solveBtn.disabled = false;
  run();
});
input.addEventListener('input', () => { solveBtn.disabled = !input.value.trim(); setNotice(error); });
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (input.value.trim()) run(); } });
solveBtn.disabled = !input.value.trim();
