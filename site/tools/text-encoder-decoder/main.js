import { $, $$, el, onInput, setNotice, wireCopyButtons, store, debounce } from '../../assets/js/ui.js';
import { MODES, encode, decode, detect, bytesToBase64, dataUrlMime, parseState, serializeState } from './logic.js';

const input = $('#input'), output = $('#output'), modeSelect = $('#mode'), htmlScope = $('#html-scope');
const errorMsg = $('#error-msg'), warnMsg = $('#warn-msg'), detectMsg = $('#detect-msg');
const downloadBtn = $('#download-btn'), fileLabel = $('#file-label'), fileInput = $('#file-input');
const dataUrl = $('#data-url'), dataUrlLabel = $('#data-url-label');

for (const [value, label] of Object.entries(MODES)) modeSelect.append(el('option', { value }, label));

const saved = store.get('text-encoder-decoder:settings', {});
const fromHash = parseState(location.hash);
let dir = fromHash.dir ?? saved.dir ?? 'encode';
modeSelect.value = fromHash.mode ?? saved.mode ?? 'base64';
htmlScope.value = fromHash.html ?? saved.html ?? 'special';
if (fromHash.text != null) input.value = fromHash.text;

let lastBytes = null; // decoded bytes (Base64 decode), for "Download as file"
let dismissed = null; // input for which the detection suggestion no longer applies

const isBase64 = () => modeSelect.value === 'base64' || modeSelect.value === 'base64url';
const plural = (n, w) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
const stats = (s) => (s ? `${plural([...s].length, 'char')} · ${plural(new TextEncoder().encode(s).length, 'byte')}` : '');

const saveHash = debounce(() => {
  history.replaceState(null, '', `#${serializeState({ mode: modeSelect.value, dir, html: htmlScope.value, text: input.value })}`);
}, 300);

function update() {
  const mode = modeSelect.value, name = MODES[mode];
  for (const b of $$('[data-dir]')) b.setAttribute('aria-pressed', String(b.dataset.dir === dir));
  $('#input-label').textContent = dir === 'encode' ? 'Text' : name;
  $('#output-label').textContent = dir === 'encode' ? name : 'Text';
  input.placeholder = dir === 'encode' ? 'Type or paste text…' : `Paste ${name}…`;
  $('#html-scope-field').hidden = !(mode === 'html' && dir === 'encode');
  fileLabel.hidden = dataUrlLabel.hidden = !(isBase64() && dir === 'encode');

  lastBytes = null;
  let error = null, warning = null;
  try {
    const r = dir === 'encode' ? encode(mode, input.value, { htmlScope: htmlScope.value }) : decode(mode, input.value);
    output.value = r.output;
    warning = r.warning;
    if (r.bytes?.length) lastBytes = r.bytes;
  } catch (e) {
    output.value = '';
    error = e.message;
  }
  input.setAttribute('aria-invalid', String(!!error));
  setNotice(errorMsg, 'error', error);
  setNotice(warnMsg, 'warn', warning);
  downloadBtn.hidden = !(lastBytes && isBase64() && dir === 'decode');
  $('#input-stats').textContent = stats(input.value);
  $('#output-stats').textContent = error ? '' : stats(output.value);
  suggest();
  store.set('text-encoder-decoder:settings', { mode, dir, html: htmlScope.value });
  saveHash();
}

// When the input looks encoded and we are not already decoding it that way, offer to decode it.
function suggest() {
  const guess = input.value !== dismissed ? detect(input.value) : null;
  const show = guess && !(dir === 'decode' && guess === modeSelect.value);
  detectMsg.hidden = !show;
  if (!show) return;
  $('#detect-text').textContent = `Looks like ${MODES[guess]}.`;
  const btn = $('#detect-btn');
  btn.textContent = `Decode as ${MODES[guess]}`;
  btn.onclick = () => { dir = 'decode'; modeSelect.value = guess; update(); input.focus(); };
}

for (const b of $$('[data-dir]')) b.addEventListener('click', () => { dir = b.dataset.dir; update(); });
onInput([input], update);
modeSelect.addEventListener('change', update);
htmlScope.addEventListener('change', update);

$('#swap-btn').addEventListener('click', () => {
  if (!errorMsg.hidden) return;
  input.value = output.value;
  dir = dir === 'encode' ? 'decode' : 'encode';
  dismissed = input.value;
  update();
  input.focus();
});
$('#clear-btn').addEventListener('click', () => { input.value = ''; update(); input.focus(); });

// file → Base64 (optionally as a data URL); the result becomes the input of a decode
fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const b64 = bytesToBase64(bytes, { url: modeSelect.value === 'base64url' });
  input.value = dataUrl.checked ? `data:${file.type || 'application/octet-stream'};base64,${b64}` : b64;
  dir = 'decode';
  dismissed = input.value;
  update();
  $('#input-stats').textContent = `${file.name} · ${plural(bytes.length, 'byte')} → ${plural(input.value.length, 'char')}`;
  fileInput.value = '';
});

// Base64 → file
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'application/pdf': 'pdf', 'text/plain': 'txt', 'application/json': 'json', 'application/zip': 'zip' };
function sniff(b) {
  const starts = (...sig) => sig.every((x, i) => b[i] === x);
  if (starts(0x89, 0x50, 0x4e, 0x47)) return 'image/png';
  if (starts(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (starts(0x47, 0x49, 0x46)) return 'image/gif';
  if (starts(0x25, 0x50, 0x44, 0x46)) return 'application/pdf';
  if (starts(0x50, 0x4b, 0x03, 0x04)) return 'application/zip';
  return null;
}
downloadBtn.addEventListener('click', () => {
  if (!lastBytes) return;
  const mime = dataUrlMime(input.value) || sniff(lastBytes) || 'application/octet-stream';
  const link = el('a', { href: URL.createObjectURL(new Blob([lastBytes], { type: mime })), download: `decoded.${EXT[mime] ?? 'bin'}` });
  document.body.append(link);
  link.click();
  setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 1000);
});

window.addEventListener('hashchange', () => {
  const s = parseState(location.hash);
  if (s.mode) modeSelect.value = s.mode;
  if (s.dir) dir = s.dir;
  if (s.html) htmlScope.value = s.html;
  if (s.text != null && s.text !== input.value) input.value = s.text;
  update();
});

wireCopyButtons($('#tool'));
update();
