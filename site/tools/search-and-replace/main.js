import { $, onInput, setNotice, wireCopyButtons, store } from '../../assets/js/ui.js';
import { searchAndReplace } from './logic.js';

const text = $('#user-input'), search = $('#user-input-search'), replace = $('#user-input-replace');
const regex = $('#option-regex'), caseSensitive = $('#option-case');
const output = $('#output'), count = $('#match-count'), error = $('#error-msg');

const saved = store.get('search-and-replace:options');
if (saved) { regex.checked = saved.regex; caseSensitive.checked = saved.caseSensitive; }

function update() {
  const r = searchAndReplace(text.value, search.value, replace.value, { regex: regex.checked, caseSensitive: caseSensitive.checked });
  output.textContent = r.output;
  search.setAttribute('aria-invalid', r.error ? 'true' : 'false');
  setNotice(error, 'error', r.error && `Invalid regular expression: ${r.error}`);
  count.textContent = search.value && !r.error ? `(${r.count} ${r.count === 1 ? 'match' : 'matches'} replaced)` : '';
  $('#regex-hint').hidden = !regex.checked;
  store.set('search-and-replace:options', { regex: regex.checked, caseSensitive: caseSensitive.checked });
}

onInput([text, search, replace, regex, caseSensitive], update);
$('#use-output').addEventListener('click', () => { text.value = output.textContent; update(); text.focus(); });
wireCopyButtons($('#tool'));
update();
