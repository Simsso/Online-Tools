import { $, onInput, wireCopyButtons, store } from '../../assets/js/ui.js';
import { morseCodeToText, normalizeMorse } from './logic.js';
import { playMorse, stopMorse } from '../../assets/js/morse-audio.js';

const input = $('#morse-input'), output = $('#text-output'), play = $('#play-btn');
let playing = false;

function update() {
  output.textContent = morseCodeToText(input.value);
  play.disabled = !/[.\-\u00b7\u2022\u2013\u2014]/.test(input.value);
}

// buttons for entering Morse code on touch devices
function insert(text) {
  const { selectionStart: s, selectionEnd: e, value } = input;
  input.value = value.slice(0, s) + text + value.slice(e);
  input.selectionStart = input.selectionEnd = s + text.length;
  // focusing would pop up the on-screen keyboard on phones, which these buttons exist to avoid
  if (matchMedia('(pointer: fine)').matches) input.focus();
  update();
}
$('#insert-dot').addEventListener('click', () => insert('.'));
$('#insert-dash').addEventListener('click', () => insert('-'));
$('#insert-space').addEventListener('click', () => insert(' '));
$('#insert-word').addEventListener('click', () => insert(' / '));

play.addEventListener('click', async () => {
  if (playing) { stopMorse(); return; }
  playing = true;
  play.textContent = '■ Stop';
  await playMorse(normalizeMorse(input.value), { wpm: store.get('morse:wpm', 20) });
  playing = false;
  play.textContent = '▶ Play';
});

onInput(input, update);
wireCopyButtons($('#tool'));
update();
