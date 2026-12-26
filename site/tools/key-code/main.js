import { $, el } from '../../assets/js/ui.js';
import { describeKey } from './logic.js';

const input = $('#user-input');
const out = {
  key: $('.key'), keyCode: $('.key-code'), code: $('.key-physical'), location: $('.key-location'),
  modifiers: $('.key-modifiers'), combo: $('.key-combo'),
};
const recentWrap = $('#recent-wrap');
const recent = $('#recent');

function show(d) {
  out.key.textContent = JSON.stringify(d.key);
  out.keyCode.textContent = d.keyCode;
  out.code.textContent = d.code || '–';
  out.location.textContent = d.location;
  out.modifiers.textContent = d.modifiers.join(', ') || 'none';
  out.combo.textContent = d.combo;
  if (d.repeat) return;
  recent.prepend(el('tr', {}, el('td', { class: 'mono' }, JSON.stringify(d.key)), el('td', { class: 'mono' }, d.keyCode),
    el('td', { class: 'mono' }, d.code), el('td', {}, d.location), el('td', {}, d.modifiers.join(', '))));
  while (recent.children.length > 15) recent.lastChild.remove();
  recentWrap.hidden = false;
}

function onKey(e) {
  // Android virtual keyboards send key "Unidentified" (keyCode 229); the input handler shows the typed text instead.
  if (e.type === 'keydown' && e.key !== 'Unidentified' && e.keyCode !== 229) show(describeKey(e));
  // like the original: swallow the key so the field stays empty and shortcuts don't fire
  if (e.key !== 'Tab') e.preventDefault();
}

input.addEventListener('keydown', onKey);
input.addEventListener('keyup', (e) => { if (e.key !== 'Tab') e.preventDefault(); });
// Mobile virtual keyboards report key "Unidentified"; show the typed text instead and keep the field empty.
input.addEventListener('input', (e) => {
  if (e.data) show({ key: e.data, keyCode: 229, code: '', location: 'standard', modifiers: [], repeat: false, combo: e.data });
  input.value = '';
});
// When nothing is focused, show keys pressed anywhere on the page, without blocking scrolling or shortcuts.
document.addEventListener('keydown', (e) => {
  if (document.activeElement === document.body || document.activeElement === null) show(describeKey(e));
});
$('#clear-recent').addEventListener('click', () => { recent.replaceChildren(); recentWrap.hidden = true; input.focus(); });
