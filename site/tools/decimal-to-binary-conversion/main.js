import { $, onInput, createHistory, setNotice, wireCopyButtons } from '../../assets/js/ui.js';
import { decimalToBinary } from './logic.js';

const input = $('#user-input-number');
const output = $('#binary-output');
const addBtn = $('#add-to-history');
const copyBtn = $('#copy-output');
const inexact = $('#inexact-msg');
const error = $('#error-msg');
let current = null; // [decimal, binary]

const history = createHistory({ key: 'decimal-to-binary', container: $('#history'), columns: ['Decimal', 'Binary'] });

function update() {
  const raw = input.value.trim();
  const res = raw ? decimalToBinary(raw) : null;
  // the original left a stale result visible after invalid input; now the output is always cleared
  const shown = res ? res.binary + (res.exact ? '' : '…') : '';
  current = res ? [raw, shown] : null;
  output.textContent = shown;
  inexact.hidden = !res || res.exact;
  input.setAttribute('aria-invalid', raw && !res ? 'true' : 'false');
  setNotice(error, 'error', raw && !res ? 'This is not a decimal number.' : '');
  addBtn.disabled = !current;
  copyBtn.hidden = !current;
}

const add = () => current && history.add(current);
onInput(input, update);
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
addBtn.addEventListener('click', add);
wireCopyButtons($('#tool'));
update();
