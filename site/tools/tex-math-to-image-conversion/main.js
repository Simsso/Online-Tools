import { $, $$, onInput, setNotice, debounce, copyText, store } from '../../assets/js/ui.js';
import { SAMPLES, exToPx, encodeBmp } from './logic.js';

const input = $('#math-input'), size = $('#size-input'), color = $('#color-input');
const preview = $('#preview'), errorBox = $('#tex-error'), dims = $('#dimensions');
const downloadButtons = $$('.download-btn'), copySvg = $('#copy-svg');
let sampleIndex = 0;
let current = null; // { svg: string, width: number, height: number }
let renderId = 0;

size.value = store.get('tex2img:size', 40);
color.value = store.get('tex2img:color', '#000000');

// Renders TeX to a standalone SVG string (glyphs embedded, size in px, fill color set).
async function texToSvg(tex, fontSize, fill) {
  await window.MathJax.startup.promise;
  const output = window.MathJax.startup.output;
  const previous = output.options.fontCache;
  output.options.fontCache = 'local'; // glyph definitions inside this SVG instead of a page-wide cache
  let container;
  try {
    container = await window.MathJax.tex2svgPromise(tex, { display: true });
  } finally {
    output.options.fontCache = previous;
  }
  const svg = container.querySelector('svg');
  const error = svg.querySelector('[data-mjx-error]')?.getAttribute('data-mjx-error');
  const width = exToPx(svg.getAttribute('width'), fontSize);
  const height = exToPx(svg.getAttribute('height'), fontSize);
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('width', `${width.toFixed(3)}px`);
  svg.setAttribute('height', `${height.toFixed(3)}px`);
  svg.setAttribute('style', `color: ${fill}`);
  svg.removeAttribute('focusable');
  svg.removeAttribute('role');
  return { svg: new XMLSerializer().serializeToString(svg), width, height, error };
}

const svgUrl = (svg) => URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));

function setEnabled(on) {
  for (const b of [...downloadButtons, copySvg]) b.disabled = !on;
}

async function render() {
  const id = ++renderId;
  const tex = input.value;
  history.replaceState(null, '', tex ? `#${new URLSearchParams({ tex })}` : location.pathname);
  const fontSize = Math.min(400, Math.max(8, Number(size.value) || 40));
  store.set('tex2img:size', fontSize);
  store.set('tex2img:color', color.value);
  if (!tex.trim()) {
    current = null;
    preview.innerHTML = '<span class="muted">Enter TeX math above.</span>';
    dims.textContent = '';
    setNotice(errorBox);
    setEnabled(false);
    return;
  }
  let result;
  try {
    result = await texToSvg(tex, fontSize, color.value);
  } catch (e) {
    if (id !== renderId) return;
    // never leave the previous formula's image downloadable
    current = null;
    preview.innerHTML = '';
    dims.textContent = '';
    setNotice(errorBox, 'error', `TeX error: ${e?.message ?? e}`);
    setEnabled(false);
    return;
  }
  if (id !== renderId) return; // a newer input is already being rendered
  setNotice(errorBox, 'error', result.error && `TeX error: ${result.error}`);
  current = result.error ? null : result;
  const img = new Image();
  img.alt = 'Rendered TeX math';
  const url = svgUrl(result.svg);
  img.onload = () => URL.revokeObjectURL(url);
  img.src = url;
  preview.replaceChildren(img);
  dims.textContent = `${Math.ceil(result.width)} × ${Math.ceil(result.height)} px`;
  setEnabled(!result.error);
}

async function rasterize({ svg, width, height }, background) {
  const img = new Image();
  const url = svgUrl(svg);
  await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = url; });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  const ctx = canvas.getContext('2d');
  if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.drawImage(img, 0, 0, width, height);
  URL.revokeObjectURL(url);
  return canvas;
}

function save(blob, ext) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = `equation.${ext}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const toBlob = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));

async function download(format) {
  if (!current) return;
  if (format === 'svg') return save(new Blob([current.svg], { type: 'image/svg+xml' }), 'svg');
  if (format === 'png') return save(await toBlob(await rasterize(current), 'image/png'), 'png');
  if (format === 'jpg') return save(await toBlob(await rasterize(current, '#ffffff'), 'image/jpeg', 0.95), 'jpg');
  if (format === 'bmp') {
    const canvas = await rasterize(current, '#ffffff');
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    return save(new Blob([encodeBmp(data, canvas.width, canvas.height)], { type: 'image/bmp' }), 'bmp');
  }
}

onInput([input, size, color], debounce(render, 150));
for (const b of downloadButtons) b.addEventListener('click', () => download(b.dataset.format));
copySvg.addEventListener('click', async () => {
  if (!current) return;
  await copyText(current.svg);
  copySvg.textContent = 'Copied ✓';
  setTimeout(() => { copySvg.textContent = 'Copy SVG code'; }, 1200);
});
$('#sample-button').addEventListener('click', () => {
  input.value = SAMPLES[sampleIndex++ % SAMPLES.length];
  render();
});

const fromHash = new URLSearchParams(location.hash.slice(1)).get('tex');
if (fromHash) input.value = fromHash;
render();
