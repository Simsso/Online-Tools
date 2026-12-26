import { $, onInput, createHistory, el, setNotice, wireCopyButtons } from '../../assets/js/ui.js';
import { parseChannel, rgbToHex, parseRgbTriple, hexToChannels } from './logic.js';

const inputs = ['r', 'g', 'b'].map((c) => $(`#input-${c}`));
const picker = $('#rgb-picker');
const output = $('#hex-output');
const preview = $('#color-preview');
const addBtn = $('#add-to-history');
const copyBtn = $('#copy-hex');
const error = $('#error-msg');
let current = null; // { rgb, hex }

const history = createHistory({
  key: 'rgb-to-hex', container: $('#history'), columns: ['', 'RGB', 'HEX'],
  render: ([rgb, hex]) => [el('span', { class: 'swatch', style: `background:${hex}` }), rgb, hex],
});

function update() {
  const raw = inputs.map((i) => i.value.trim());
  const channels = raw.map(parseChannel);
  inputs.forEach((input, i) => input.setAttribute('aria-invalid', raw[i] && channels[i] === null ? 'true' : 'false'));
  const invalid = raw.some((v, i) => v && channels[i] === null);
  setNotice(error, 'error', invalid ? 'Each channel must be a whole number from 0 to 255.' : '');
  const hex = channels.every((c) => c !== null) ? rgbToHex(...channels) : null;
  current = hex ? { rgb: `rgb(${channels.join(', ')})`, hex } : null;
  output.textContent = hex ?? '';
  preview.style.background = hex ?? 'transparent';
  if (hex) picker.value = hex.toLowerCase();
  addBtn.disabled = copyBtn.hidden = !current;
}

const add = () => current && history.add([current.rgb, current.hex]);
onInput(inputs, update);
for (const input of inputs) {
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
  input.addEventListener('paste', (e) => {
    const triple = parseRgbTriple(e.clipboardData?.getData('text') ?? '');
    if (!triple) return;
    e.preventDefault();
    triple.forEach((v, i) => { inputs[i].value = v; });
    update();
  });
}
picker.addEventListener('input', () => {
  hexToChannels(picker.value).forEach((v, i) => { inputs[i].value = v; });
  update();
});
addBtn.addEventListener('click', add);
wireCopyButtons($('#tool'));
update();
