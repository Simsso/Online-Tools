import { $, el, store, setNotice, copyButton, wireCopyButtons } from '../../assets/js/ui.js';
import { ALGORITHMS, DEFAULT_ALGORITHM, findAlgorithm, hash } from './logic.js';

const input = $('#input-value');
const select = $('#input-algorithm');
const button = $('#calculate-hash');
const uppercase = $('#uppercase');
const showAll = $('#show-all');
const output = $('#hash-output');
const error = $('#error-message');
const single = $('#single-output');
const allOut = $('#all-output');
const allBody = $('#all-hashes');

for (const a of ALGORITHMS) select.append(el('option', { value: a.id }, a.label));
select.value = findAlgorithm(store.get('hash:algorithm', DEFAULT_ALGORITHM)).id;
uppercase.checked = store.get('hash:uppercase', false);
showAll.checked = store.get('hash:all', false);

let run = 0; // only the latest computation may write its result

async function update() {
  const id = ++run;
  const text = input.value;
  const fmt = (h) => (uppercase.checked ? h.toUpperCase() : h);
  single.hidden = showAll.checked;
  allOut.hidden = !showAll.checked;
  try {
    if (!window.hashwasm) throw new Error('The hash library could not be loaded.');
    if (showAll.checked) {
      const results = await Promise.all(ALGORITHMS.map((a) => a.fn(window.hashwasm, text)));
      if (id !== run) return;
      allBody.replaceChildren(...ALGORITHMS.map((a, i) => el('tr', {},
        el('td', { style: 'white-space: nowrap' }, a.label),
        el('td', { class: 'mono', style: 'overflow-wrap: anywhere' }, fmt(results[i])),
        el('td', {}, copyButton(() => fmt(results[i]))))));
    } else {
      const result = await hash(window.hashwasm, select.value, text);
      if (id !== run) return;
      output.textContent = fmt(result);
    }
    setNotice(error);
  } catch (e) {
    if (id !== run) return;
    output.textContent = '';
    allBody.replaceChildren();
    setNotice(error, 'error', `An error occurred: ${e.message}`);
  }
}

// hashing all algorithms on every keystroke is heavy for large pastes, so debounce that mode
let timer;
input.addEventListener('input', () => { clearTimeout(timer); if (showAll.checked) timer = setTimeout(update, 150); else update(); });
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) update(); });
select.addEventListener('change', () => { store.set('hash:algorithm', select.value); update(); });
uppercase.addEventListener('change', () => { store.set('hash:uppercase', uppercase.checked); update(); });
showAll.addEventListener('change', () => { store.set('hash:all', showAll.checked); select.disabled = showAll.checked; update(); });
button.addEventListener('click', update);
select.disabled = showAll.checked;
wireCopyButtons($('#tool'));
update();
