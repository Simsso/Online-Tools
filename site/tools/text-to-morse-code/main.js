import { $, onInput, wireCopyButtons, store } from '../../assets/js/ui.js';
import { textToMorseCode, unsupportedChars } from './logic.js';
import { playMorse, stopMorse } from '../../assets/js/morse-audio.js';

const input = $('#text-input'), output = $('#morse-output'), play = $('#play-btn'), wpm = $('#wpm-input'), hint = $('#unsupported');
let playing = false;

wpm.value = store.get('morse:wpm', 20);

function update() {
  const morse = textToMorseCode(input.value);
  output.textContent = morse;
  play.disabled = !/[.-]/.test(morse);
  const missing = unsupportedChars(input.value);
  hint.hidden = !missing.length;
  hint.textContent = missing.length ? `No Morse code for ${missing.map((c) => `"${c}"`).join(', ')}; kept as is.` : '';
}

function setPlaying(on) {
  playing = on;
  play.textContent = on ? '■ Stop' : '▶ Play';
}

play.addEventListener('click', async () => {
  if (playing) { stopMorse(); setPlaying(false); return; }
  const speed = Math.min(40, Math.max(5, Number(wpm.value) || 20));
  store.set('morse:wpm', speed);
  setPlaying(true);
  await playMorse(output.textContent, { wpm: speed });
  setPlaying(false);
});

onInput(input, update);
wireCopyButtons($('#tool'));
update();
