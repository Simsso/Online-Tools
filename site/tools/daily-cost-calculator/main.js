import { $, el, onInput, setNotice } from '../../assets/js/ui.js';
import { dailyCost, parseAmount, EXAMPLES } from './logic.js';

const UNIT = '$ / € / …';
const fields = { years: $('#input-lifetime'), oneTime: $('#input-onetime'), annual: $('#input-annual'), monthly: $('#input-monthly') };
const output = $('#output-daily');
const breakdown = $('#breakdown');
const error = $('#error-msg');
const fmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function update() {
  const values = Object.fromEntries(Object.entries(fields).map(([k, input]) => [k, parseAmount(input.value)]));
  for (const [k, input] of Object.entries(fields)) input.setAttribute('aria-invalid', Number.isNaN(values[k]) ? 'true' : 'false');
  const hasExpense = ['oneTime', 'annual', 'monthly'].some((k) => fields[k].value.trim());
  const lifetimeMissing = !fields.years.value.trim() || values.years <= 0;

  let message = '';
  if (Object.values(values).some(Number.isNaN)) message = 'Please enter numbers only.';
  else if (hasExpense && lifetimeMissing) message = 'Enter a lifetime greater than 0 years.';
  setNotice(error, 'error', message);

  const r = !message && hasExpense && !lifetimeMissing ? dailyCost(values) : null;
  breakdown.hidden = !r;
  output.classList.toggle('placeholder', !r);
  if (!r) { output.textContent = 'Enter the lifetime and at least one expense.'; return; }
  output.textContent = `${fmt.format(r.perDay)} ${UNIT}`;
  $('#out-month').textContent = fmt.format(r.perMonth);
  $('#out-year').textContent = fmt.format(r.perYear);
  $('#out-total').textContent = fmt.format(r.total);
}

for (const ex of EXAMPLES) {
  $('#examples').append(el('button', {
    type: 'button', class: 'btn', id: `show-example-${ex.id}`,
    onclick: () => {
      for (const k of Object.keys(fields)) fields[k].value = ex[k] || '';
      update();
    },
  }, ex.label));
}
onInput(Object.values(fields), update);
update();
