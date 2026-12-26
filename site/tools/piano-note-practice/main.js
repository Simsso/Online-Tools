import { $, $$ } from '../../assets/js/ui.js';
import { nextNote, noteAt, isCorrect } from './logic.js';

const staff = $('#note-generic');
const input = $('#note-user-input');
const info = $('#input-info-box');
const bassBox = $('#bass-clef-enabled');
const trebleBox = $('#treble-clef-enabled');
const out = { correct: $('#score-correct'), attempts: $('#score-attempts'), streak: $('#score-streak') };

let current = { clef: null, pos: null };
const score = { correct: 0, attempts: 0, streak: 0 };

function setInfo(type, html) {
  info.className = `notice ${type === 'info' ? '' : type}`.trim();
  info.innerHTML = html;
}
const showInitial = () => setInfo('info', 'Enter the name of the note.');

function drawScore() {
  for (const k of Object.keys(out)) out[k].textContent = score[k];
}

function showRandomNote() {
  current = nextNote({ prevClef: current.clef, prevPos: current.pos, bass: bassBox.checked, treble: trebleBox.checked });
  staff.dataset.notePos = current.pos;
  staff.dataset.clef = current.clef;
  if (current.clef === 'blank') setInfo('warn', 'Select either bass, treble, or both, to continue.');
}

function answer(value) {
  if (current.clef === 'blank' || !value.trim()) return;
  score.attempts++;
  if (isCorrect(value, current.clef, current.pos)) {
    score.correct++;
    score.streak++;
    setInfo('success', 'Correct!');
    input.value = '';
    showRandomNote();
  } else {
    score.streak = 0;
    setInfo('error', 'The entered note name is wrong.');
  }
  drawScore();
}

function showSolution() {
  if (current.clef === 'blank') return;
  score.streak = 0;
  drawScore();
  setInfo('warn', `The correct solution is <b>${noteAt(current.clef === 'bass', current.pos)}</b>.`);
  input.focus();
}

input.addEventListener('keydown', (e) => { if (e.key === 'Enter') answer(input.value); });
for (const btn of $$('[data-note]')) btn.addEventListener('click', () => answer(btn.dataset.note));
$('#next-input').addEventListener('click', () => { showInitial(); showRandomNote(); });
$('#show-solution').addEventListener('click', showSolution);
for (const box of [bassBox, trebleBox]) box.addEventListener('change', () => { showInitial(); showRandomNote(); });

showInitial();
showRandomNote();
drawScore();
