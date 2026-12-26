// User interface shared by the interpolation tools. Each tool provides the math via compute().
// Uses the globals MathJax (equations) and JXG (graph), loaded by the page (vendor in tool.json).
import { el, setNotice, debounce, copyButton } from './ui.js';
import { parsePoints, processPoints, getMinMax, boundingBox, pointsTex, roundTex, ERROR_MESSAGES } from './interpolation-core.js';

const COLOR = '#2f74c0';

// MathJax must not typeset concurrently, so all calls are chained.
let queue = Promise.resolve();
function typeset(node, tex) {
  queue = queue.then(async () => {
    await window.MathJax.startup.promise;
    window.MathJax.typesetClear([node]);
    node.textContent = `\\[${tex}\\]`;
    await window.MathJax.typesetPromise([node]);
  }).catch((e) => console.warn(e));
  return queue;
}

/**
 * @param {object} cfg
 * @param {HTMLElement} cfg.root          container to render into
 * @param {string} cfg.example            example input ("x y" per line)
 * @param {(points, option) => {tex: string, evaluate: (x:number)=>number|undefined, latexPlots?: string[], notice?: string}} cfg.compute
 *        notice: optional warning shown below the equation (e.g. a fallback that was applied)
 * @param {{id:string,label:string,choices:[string,string][]}} [cfg.option]  optional select (e.g. spline boundary condition)
 * @param {string} [cfg.note]             HTML shown below the equation
 * @param {boolean} [cfg.latex]           show the pgfplots LaTeX export
 * @param {(points, plots) => string} [cfg.latexDocument]
 */
export function mountInterpolation(cfg) {
  const { root } = cfg;
  const textarea = el('textarea', { id: 'points-input', class: 'mono', rows: 6, spellcheck: 'false', autofocus: true, 'aria-label': 'Points, one per line', placeholder: '-1.5 -1.2\n-0.2 0\n1 0.5' });
  const interpolateBtn = el('button', { type: 'button', class: 'btn primary', id: 'interpolate' }, 'Interpolate');
  const exampleBtn = el('button', { type: 'button', class: 'btn', id: 'show-example' }, 'Show example');
  const select = cfg.option && el('select', { id: cfg.option.id },
    cfg.option.choices.map(([value, label]) => el('option', { value }, label)));
  const selectGroup = select && el('div', { class: 'input-group' }, el('label', { class: 'addon', for: cfg.option.id }, cfg.option.label), select);
  const error = el('p', { class: 'notice error', id: 'error-msg', role: 'alert', hidden: true });

  const pointsOut = el('div', { class: 'math-output', id: 'point-output' });
  const resultNotice = el('p', { class: 'notice', id: 'result-notice', hidden: true });
  const equationOut = el('div', { class: 'math-output', id: 'equation-output' });
  const xInput = el('input', { type: 'text', id: 'input-x', autocomplete: 'off', placeholder: 'e.g. 2.5' });
  const yOut = el('div', { class: 'math-output', id: 'y-value-output', 'aria-live': 'polite' });
  const graph = el('div', { id: 'visualization', class: 'graph jxgbox' });
  const aspect = el('input', { type: 'checkbox', id: 'keep-aspect-ratio' });
  const latexOut = cfg.latex && el('textarea', { id: 'latex-output', class: 'mono', rows: 14, readonly: true, wrap: 'off', spellcheck: 'false', 'aria-label': 'LaTeX code' });

  const output = el('div', { id: 'output', hidden: true },
    el('h3', {}, 'Points'), pointsOut,
    el('h3', {}, 'Equation'), equationOut, resultNotice,
    cfg.note ? Object.assign(el('p', { class: 'notice' }), { innerHTML: cfg.note }) : null,
    el('h3', {}, 'Evaluate'),
    el('div', { class: 'input-group', style: 'max-width: 280px' }, el('label', { class: 'addon', for: 'input-x' }, 'x ='), xInput),
    yOut,
    el('div', { class: 'grid-2 mt' },
      el('div', {}, el('h3', {}, 'Graph'), graph, el('label', { class: 'check mt' }, aspect, 'Keep aspect ratio')),
      latexOut ? el('div', {}, el('div', { class: 'history-head' }, el('h3', {}, 'LaTeX (pgfplots)'), copyButton(() => latexOut.value)), latexOut) : null));

  root.append(
    el('p', { class: 'notice' }, 'Enter one point per line: x and y separated by a space. ', el('kbd', {}, 'Ctrl'), ' + ', el('kbd', {}, 'Enter'), ' interpolates.'),
    textarea,
    el('div', { class: 'row mt' }, selectGroup, interpolateBtn, exampleBtn),
    el('div', { class: 'mt' }, error),
    output);

  let points = [], result = null, board = null;

  function showError(e) {
    const msg = ERROR_MESSAGES[e.code] ?? `Unexpected error: ${e.message}`;
    setNotice(error, 'error', e.detail ? `${msg} (${e.detail})` : msg);
    output.hidden = true;
  }

  function draw() {
    if (board) window.JXG.JSXGraph.freeBoard(board);
    window.JXG.Options.axis.ticks.strokeColor = '#d0d0d0';
    board = window.JXG.JSXGraph.initBoard(graph.id, {
      boundingbox: boundingBox(getMinMax(points), aspect.checked), axis: true, showCopyright: false, showNavigation: true, keepAspectRatio: false,
    });
    points.forEach((p, i) => board.create('point', [p.x, p.y], { name: `P${i}`, fixed: true, size: 3, fillColor: COLOR, strokeColor: COLOR }));
    board.create('functiongraph', [(x) => { const y = result.evaluate(x); return y === undefined ? NaN : y; }], { strokeWidth: 2, strokeColor: COLOR, strokeOpacity: 0.9 });
  }

  async function interpolate({ fromUser = true } = {}) {
    setNotice(error);
    try {
      points = processPoints(parsePoints(textarea.value));
      result = cfg.compute(points, select ? select.value : undefined);
    } catch (e) {
      if (fromUser) showError(e);
      return;
    }
    output.hidden = false;
    setNotice(resultNotice, 'warn', result.notice);
    xInput.value = '';
    yOut.textContent = '';
    if (latexOut) latexOut.value = cfg.latexDocument(points, result.latexPlots);
    draw();
    history.replaceState(null, '', `#${new URLSearchParams({ points: points.map((p) => `${p.x} ${p.y}`).join(';'), ...(select ? { option: select.value } : {}) })}`);
    await Promise.all([typeset(pointsOut, pointsTex(points)), typeset(equationOut, result.tex)]);
  }

  const evaluate = debounce(() => {
    const raw = xInput.value.trim().replace(/\u2212/g, '-');
    if (!raw || !result) { yOut.textContent = ''; return; }
    const x = Number(raw);
    if (!Number.isFinite(x)) { yOut.textContent = 'Enter a number.'; return; }
    const y = result.evaluate(x);
    typeset(yOut, `f(${x}) = ${y === undefined ? '\\text{undefined (outside the range of the points)}' : roundTex(y)}`);
  }, 150);

  interpolateBtn.addEventListener('click', () => interpolate());
  exampleBtn.addEventListener('click', () => { textarea.value = cfg.example; interpolateBtn.disabled = false; interpolate(); });
  select?.addEventListener('change', () => { if (textarea.value.trim()) interpolate(); });
  aspect.addEventListener('change', () => result && draw());
  xInput.addEventListener('input', evaluate);
  textarea.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); interpolate(); } });
  textarea.addEventListener('input', () => { interpolateBtn.disabled = !textarea.value.trim(); setNotice(error); });
  interpolateBtn.disabled = true;

  // restore a shared link: #points=x y;x y&option=...
  const params = new URLSearchParams(location.hash.slice(1));
  if (params.get('points')) {
    textarea.value = params.get('points').split(';').join('\n');
    if (select && params.get('option')) select.value = params.get('option');
    interpolateBtn.disabled = false;
    interpolate();
  }
  return { interpolate };
}
