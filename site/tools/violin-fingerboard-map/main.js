import { $, $$, el } from '../../assets/js/ui.js';
import { KEYS, keyById, equivalentKeys, signatureLabel, symbolLabel } from './logic.js';

const rows = $('#key-rows');
const keyName = $('#key-name');
const positions = $$('#fbd .oval-wrapper path');

const buttons = new Map();
for (const type of ['s', 'f']) {
  const row = el('div', { class: 'key-row' });
  for (const key of KEYS.filter((k) => k.id[1] === type)) {
    const btn = el('button', { type: 'button', class: 'key-btn', 'data-key': key.id, 'aria-pressed': 'false', title: `${key.major} (${signatureLabel(key.id)})` },
      el('img', { src: `/tools/violin-fingerboard-map/keys/${key.id}.svg`, alt: `${key.major}, ${signatureLabel(key.id)}`, width: 120, height: 120 }),
      el('span', { class: 'key-label', 'aria-hidden': 'true' }, `${key.major.replace(' major', '').replace('-sharp', '♯').replace('-flat', '♭')} · ${symbolLabel(key.id)}`));
    btn.addEventListener('click', () => select(key.id));
    buttons.set(key.id, btn);
    row.append(btn);
  }
  rows.append(row);
}

function select(id) {
  const key = keyById(id);
  const equivalent = equivalentKeys(id);
  for (const [kid, btn] of buttons) {
    btn.setAttribute('aria-pressed', String(kid === id));
    btn.classList.toggle('equivalent', kid !== id && equivalent.includes(kid));
  }
  const used = new Set(key.notes.map((n) => `key-${n}`));
  for (const p of positions) p.classList.toggle('on', [...p.classList].some((c) => used.has(c)));
  keyName.textContent = key.major;
  history.replaceState(null, '', `#${id}`);
}

const initial = location.hash.slice(1);
select(keyById(initial) ? initial : KEYS[0].id);
