import { $, onInput, createHistory, setNotice, wireCopyButtons } from '../../assets/js/ui.js';
import { normalTimeToUnix, nowParts } from './logic.js';

const dateInput = $('#date-input');
const timeInput = $('#time-input');
const tzSelect = $('#tz-select');
const output = $('#unix-output');
const details = $('#unix-details');
const addBtn = $('#add-to-history');
const copyBtn = $('#copy-unix');
const error = $('#error-msg');
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
let current = null; // { normal, unix }

const history = createHistory({ key: 'normal-time-to-unix', container: $('#history'), columns: ['Normal', 'Unix'] });

function update() {
  const utc = tzSelect.value === 'utc';
  $('#tz-hint').textContent = utc ? 'The date and time are read as UTC.' : `The date and time are read in your local time zone (${localZone}).`;
  const date = dateInput.value, time = timeInput.value;
  const unix = date ? normalTimeToUnix(date, time, { utc }) : null;
  setNotice(error, 'error', date && unix === null ? 'This date or time is not valid.' : '');
  current = unix === null ? null : { normal: `${date} ${time || '00:00:00'}${utc ? ' UTC' : ''}`, unix };
  output.textContent = current ? String(unix) : '';
  details.textContent = current ? `${unix * 1000} ms · ${new Date(unix * 1000).toISOString().replace('.000Z', 'Z')}` : '';
  addBtn.disabled = copyBtn.hidden = !current;
}

function setNow() {
  const { date, time } = nowParts(new Date(), { utc: tzSelect.value === 'utc' });
  dateInput.value = date;
  timeInput.value = time;
  update();
}

const add = () => current && history.add([current.normal, String(current.unix)]);
onInput([dateInput, timeInput, tzSelect], update);
for (const i of [dateInput, timeInput]) i.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
addBtn.addEventListener('click', add);
$('#now-btn').addEventListener('click', setNow);
wireCopyButtons($('#tool'));

dateInput.value = nowParts().date; // today, midnight (like the original)
update();
dateInput.focus();
