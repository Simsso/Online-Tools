import { $, onInput, wireCopyButtons } from '../../assets/js/ui.js';
import { formatPoints, normalize } from './logic.js';

const canvas = $('#previewCanvas');
const ctx = canvas.getContext('2d');
const output = $('#output');
const count = $('#point-count');
const undoBtn = $('#btn-undo');
const resetBtn = $('#btn-reset');
const inputs = {
  separator: $('#input-separator'), decimals: $('#input-decimals'), idOffset: $('#input-id-offset'),
  origin: $('#input-origin'), showId: $('#input-show-point-id'), parentheses: $('#input-in-parentheses'),
};

let points = [];
const DRAG_SPACING = 12; // CSS pixels between points while dragging

function settings() {
  return {
    separator: inputs.separator.value,
    decimals: parseInt(inputs.decimals.value, 10),
    idOffset: parseInt(inputs.idOffset.value, 10),
    showId: inputs.showId.checked,
    parentheses: inputs.parentheses.checked,
    yUp: inputs.origin.value === 'bottom',
  };
}

function draw() {
  const { width, height } = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#1b1f24';
  for (const p of points) {
    ctx.beginPath();
    ctx.arc(p.x * width, p.y * height, 3, 0, 2 * Math.PI);
    ctx.fill();
  }
}

function update() {
  output.textContent = formatPoints(points, settings());
  count.textContent = `(${points.length})`;
  undoBtn.disabled = resetBtn.disabled = points.length === 0;
  draw();
}

function addAt(event) {
  const rect = canvas.getBoundingClientRect();
  points.push(normalize(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height));
  update();
}

let last = null; // last added position while the pointer is down
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return; // left button / touch / pen only
  canvas.setPointerCapture(e.pointerId);
  last = { x: e.clientX, y: e.clientY };
  addAt(e);
});
canvas.addEventListener('pointermove', (e) => {
  if (!last || Math.hypot(e.clientX - last.x, e.clientY - last.y) < DRAG_SPACING) return;
  last = { x: e.clientX, y: e.clientY };
  addAt(e);
});
const stop = () => { last = null; };
canvas.addEventListener('pointerup', stop);
canvas.addEventListener('pointercancel', stop);

function undo() { points.pop(); update(); }
undoBtn.addEventListener('click', undo);
resetBtn.addEventListener('click', () => { points = []; update(); });
document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    e.preventDefault();
    undo();
  }
});
onInput(Object.values(inputs), update);
new ResizeObserver(draw).observe(canvas);
wireCopyButtons($('#tool'));
update();
