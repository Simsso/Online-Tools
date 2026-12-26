import { $, el, onInput } from '../../assets/js/ui.js';
import { lastCharacter, characterInfo } from './logic.js';

const input = $('#user-input');
const output = $('#output');
const htmlSyntax = $('.html-syntax');
const htmlSyntaxOut = $('#html-syntax-output');
const detailsWrap = $('#details-wrap');

function update(e) {
  if (e?.isComposing) return; // don't interfere with IME / predictive keyboards mid-composition
  const last = lastCharacter(input.value);
  if (last !== input.value) input.value = last; // keep only the last character, like before
  const infos = last ? characterInfo(last) : [];
  output.textContent = infos.map((i) => i.codePoint).join(' ');
  htmlSyntaxOut.textContent = infos.map((i) => i.htmlDecimal).join('');
  htmlSyntax.hidden = detailsWrap.hidden = !infos.length;
  detailsWrap.replaceChildren(...infos.map((i) => el('div', { class: 'code-point' },
    el('div', { class: 'code-point-char' }, i.char),
    el('dl', {}, [
      ['Code point', `${i.codePoint} (${i.unicode})`],
      ['UTF-16 code units', `${i.utf16.join(' ')} (${i.utf16Hex.join(' ')})`],
      ['UTF-8 bytes', i.utf8Hex.join(' ')],
      ['HTML', `${i.htmlDecimal}  ${i.htmlHex}`],
      ['JavaScript', i.jsEscape],
    ].flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])))));
}

onInput(input, update);
input.addEventListener('compositionend', () => update());
$('#show-example').addEventListener('click', () => { input.value = '▼'; update(); input.focus(); });
update();
