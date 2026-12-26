import { $, onInput, createHistory, setNotice, wireCopyButtons } from '../../assets/js/ui.js';
import { binaryToDecimal } from './logic.js';

const input = $('#user-input-number');
const output = $('#decimal-output');
const addBtn = $('#add-to-history');
const copyBtn = $('#copy-output');
const error = $('#error-msg');
let current = null; // [binary, decimal]

const history = createHistory({ key: 'binary-to-decimal', container: $('#history'), columns: ['Binary', 'Decimal'] });

function update() {
  const raw = input.value.trim();
  const dec = raw ? binaryToDecimal(raw) : null;
  current = dec === null ? null : [raw, dec];
  output.textContent = dec ?? '';
  input.setAttribute('aria-invalid', raw && dec === null ? 'true' : 'false');
  setNotice(error, 'error', raw && dec === null ? 'This is not a binary number. Only the digits 0 and 1 are allowed.' : '');
  addBtn.disabled = !current;
  copyBtn.hidden = !current;
}

const add = () => current && history.add(current);
onInput(input, update);
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
addBtn.addEventListener('click', add);
wireCopyButtons($('#tool'));
update();
