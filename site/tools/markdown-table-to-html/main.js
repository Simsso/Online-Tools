import { $, onInput, wireCopyButtons } from '../../assets/js/ui.js';
import { mdTableToHTML, EXAMPLE } from './logic.js';

const input = $('#main-input'), code = $('#html-output'), preview = $('#render-output');

function convert() {
  const r = mdTableToHTML(input.value);
  code.value = r.htmlString;
  // previewHtml escapes every cell value, so it is safe to insert
  preview.innerHTML = r.previewHtml || '<p class="muted">The rendered table appears here.</p>';
}

onInput(input, convert);
$('#convert-btn').addEventListener('click', convert);
$('#sample-btn').addEventListener('click', () => { input.value = EXAMPLE; convert(); });
wireCopyButtons($('#tool'));
convert();
