import { $, el } from '../../assets/js/ui.js';
import { toBits, fromBits, bitRole, decode, classify, SPECIAL_VALUES, formatValue, parseInput } from './logic.js';

const input = $('#input-float');
const select = $('#special-input-value');
const stringOut = $('#string-output');
const tables = { float: $('#float-output'), double: $('#double-output') };
const decoded = { float: $('#float-decoded'), double: $('#double-decoded') };

let value = NaN;

const KIND = { normal: 'normalized', subnormal: 'subnormal (denormalized)', zero: 'zero', infinity: 'infinity', nan: 'not a number' };

function renderBits(format) {
  const bits = toBits(format, value);
  const bytes = [];
  for (let b = 0; b < bits.length / 8; b++) {
    const buttons = [];
    for (let j = 0; j < 8; j++) {
      const i = b * 8 + j;
      buttons.push(el('button', {
        type: 'button', class: `bit ${bitRole(format, i)}`, 'data-index': i,
        'aria-label': `bit ${bits.length - 1 - i} (${bitRole(format, i)}): ${bits[i]}`,
      }, bits[i]));
    }
    bytes.push(el('div', { class: 'byte' }, el('div', { class: 'bits' }, buttons), el('div', { class: 'byte-number' }, b + 1)));
  }
  tables[format].replaceChildren(...bytes);

  const d = decode(format, bits);
  const rows = [
    ['Hex', d.hex],
    ['Sign', `${d.sign} (${d.sign ? 'negative' : 'positive'})`],
    ['Exponent', `${d.exponentField} = ${d.rawExponent}${d.exponent === null ? '' : `, unbiased ${d.exponent}`}`],
    ['Mantissa', d.mantissaField],
    ['Kind', KIND[d.kind]],
    ['Stored value', d.exact],
  ];
  decoded[format].replaceChildren(...rows.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)]));
}

function update() {
  stringOut.textContent = formatValue(value);
  renderBits('float');
  renderBits('double');
}

// typing: parse like parseFloat and pick the matching select entry
// ('input' only: a 'change' on blur would re-render the bits mid-click and swallow the click)
input.addEventListener('input', () => {
  value = parseInput(input.value);
  select.value = classify(value);
  update();
});

// select: special values also update the input text
select.addEventListener('change', () => {
  if (select.value === 'number') {
    value = parseInput(input.value);
    if (classify(value) !== 'number') { value = 1; input.value = '1'; }
  } else {
    value = SPECIAL_VALUES[select.value];
    input.value = formatValue(value);
  }
  update();
});

// clicking a bit flips it
for (const [format, table] of Object.entries(tables)) {
  table.addEventListener('click', (e) => {
    const btn = e.target.closest('.bit');
    if (!btn) return;
    const i = Number(btn.dataset.index);
    const bits = toBits(format, value);
    value = fromBits(format, bits.slice(0, i) + (bits[i] === '1' ? '0' : '1') + bits.slice(i + 1));
    input.value = formatValue(value);
    select.value = classify(value);
    update();
    table.querySelector(`[data-index="${i}"]`)?.focus();
  });
}

update();
