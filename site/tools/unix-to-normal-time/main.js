import { $, onInput, createHistory, setNotice, wireCopyButtons } from '../../assets/js/ui.js';
import { parseTimestamp, looksLikeMilliseconds, unixToTimeString, toIso, relativeTime } from './logic.js';

const input = $('#unix-input');
const output = $('#normal-output');
const addBtn = $('#add-to-history');
const copyBtn = $('#copy-normal');
const details = $('#details');
const msHint = $('#ms-hint');
const error = $('#error-msg');
let current = null; // seconds

const history = createHistory({ key: 'unix-to-normal-time', container: $('#history'), columns: ['Unix', 'Normal'] });
$('#tz-name').textContent = `(${Intl.DateTimeFormat().resolvedOptions().timeZone})`;

function update() {
  const raw = input.value.trim();
  current = raw ? parseTimestamp(raw) : null;
  input.setAttribute('aria-invalid', raw && current === null ? 'true' : 'false');
  setNotice(error, 'error', raw && current === null ? 'Enter a whole number of seconds since 1 January 1970 (UTC), e.g. 1700000000.' : '');
  msHint.hidden = current === null || !looksLikeMilliseconds(current);
  details.hidden = current === null;
  addBtn.disabled = copyBtn.hidden = current === null;
  if (current === null) { output.textContent = ''; return; }
  output.textContent = unixToTimeString(current);
  $('#out-local').textContent = unixToTimeString(current);
  $('#out-utc').textContent = unixToTimeString(current, { utc: true });
  $('#out-iso').textContent = toIso(current);
  $('#out-relative').textContent = relativeTime(current);
}

function setNow() {
  input.value = Math.floor(Date.now() / 1000);
  update();
  input.select();
}

const add = () => current !== null && history.add([String(current), unixToTimeString(current)]);
onInput(input, update);
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
addBtn.addEventListener('click', add);
$('#now-btn').addEventListener('click', setNow);
$('#ms-convert').addEventListener('click', () => { input.value = Math.trunc(current / 1000); update(); input.focus(); });
setInterval(() => { if (current !== null) $('#out-relative').textContent = relativeTime(current); }, 15000);
wireCopyButtons($('#tool'));
setNow();
