import { $, onInput } from '../../assets/js/ui.js';
import * as wc from './logic.js';

const input = $('#user-input');
const stats = [
  ['#output-words', wc.countWords],
  ['#output-chars', wc.countChars],
  ['#output-chars-no-spaces', wc.countCharsWithoutSpaces],
  ['#output-unique-words', wc.countUniqueWords],
  ['#output-sentences', wc.countSentences],
  ['#output-paragraphs', wc.countParagraphs],
];

function update() {
  const text = input.value;
  for (const [sel, fn] of stats) {
    const n = fn(text);
    const value = $(sel);
    value.textContent = n.toLocaleString('en-US');
    const label = value.nextElementSibling;
    if (label.dataset.label) label.textContent = wc.plural(n, label.dataset.label).replace(/^[\d,]+ /, '');
  }
  $('#output-reading-time').textContent = wc.formatReadingTime(wc.readingMinutes(text));
}

onInput(input, update);
update();
