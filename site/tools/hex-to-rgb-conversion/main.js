import { $, onInput, createHistory, el, wireCopyButtons } from '../../assets/js/ui.js';
import { hexToRgb, normalizeHex } from './logic.js';

const input = $('#hex-input');
const picker = $('#hex-picker');
const output = $('#rgb-output');
const preview = $('#color-preview');
const addBtn = $('#add-to-history');
const copyBtn = $('#copy-rgb');
let current = null; // { hex, rgb }

const history = createHistory({
  key: 'hex-to-rgb', container: $('#history'), columns: ['', 'HEX', 'RGB'],
  render: ([hex, rgb]) => [el('span', { class: 'swatch', style: `background:${hex}` }), hex, rgb],
});

function update() {
  const value = input.value.trim();
  const c = hexToRgb(value);
  input.setAttribute('aria-invalid', value && !c ? 'true' : 'false');
  if (c) {
    const hex = normalizeHex(value);
    current = { hex, rgb: `rgb(${c.r}, ${c.g}, ${c.b})` };
    output.textContent = current.rgb;
    preview.style.background = hex;
    picker.value = hex.toLowerCase();
  } else {
    current = null;
    output.textContent = '';
    preview.style.background = 'transparent';
  }
  addBtn.disabled = copyBtn.hidden = !current;
}

onInput(input, update);
picker.addEventListener('input', () => { input.value = picker.value.slice(1).toUpperCase(); update(); });
addBtn.addEventListener('click', () => current && history.add([current.hex, current.rgb]));
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && current) history.add([current.hex, current.rgb]); });
wireCopyButtons($('#tool'));
update();
