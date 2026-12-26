// Small DOM helpers shared by all tools. No dependencies.

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Creates an element: el('td', { class: 'mono', style: 'color:red' }, 'text', otherNode)
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null) node.append(c instanceof Node ? c : String(c));
  return node;
}

// Calls fn whenever any of the elements changes (typing, pasting, spinner, select, checkbox).
// Only 'input' is used: 'change' also fires on blur, which can swallow clicks if fn re-renders.
export function onInput(elements, fn) {
  for (const e of [elements].flat()) e.addEventListener('input', fn);
}

// Shows a message in a .notice element. type: 'info' | 'warn' | 'error' | 'success'. Pass no text to hide.
export function setNotice(node, type, text, { html = false } = {}) {
  if (!text) { node.hidden = true; return; }
  node.className = `notice ${type === 'info' ? '' : type}`.trim();
  if (html) node.innerHTML = text; else node.textContent = text;
  node.hidden = false;
}

export function debounce(fn, ms = 200) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = el('textarea', { style: 'position:fixed;opacity:0' });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

// A "Copy" button. getText is called on click; returns '' to copy nothing.
export function copyButton(getText, label = 'Copy') {
  const btn = el('button', { type: 'button', class: 'btn small' }, label);
  btn.addEventListener('click', async () => {
    const text = getText();
    if (!text) return;
    await copyText(text);
    btn.textContent = 'Copied ✓';
    setTimeout(() => { btn.textContent = label; }, 1200);
  });
  return btn;
}

// Wires every <button data-copy="#selector"> inside root: copies the target's value or text.
export function wireCopyButtons(root = document) {
  for (const btn of $$('[data-copy]', root)) {
    const label = btn.textContent;
    btn.addEventListener('click', async () => {
      const target = $(btn.dataset.copy);
      const text = target ? ('value' in target && target.tagName !== 'BUTTON' ? target.value : target.textContent) : '';
      if (!text.trim()) return;
      await copyText(text);
      btn.textContent = 'Copied ✓';
      setTimeout(() => { btn.textContent = label; }, 1200);
    });
  }
}

// Persistent JSON storage that never throws (private mode, quota, disabled storage).
export const store = {
  get(key, fallback = null) {
    try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
};

// Conversion history table ("History" button of the converters), kept in localStorage.
//   const history = createHistory({ key: 'hex-to-rgb', columns: ['', 'HEX', 'RGB'], container, render? })
//   history.add(['#FF0000', 'rgb(255, 0, 0)'])
// render(row) may return an array of Nodes/strings for the cells; defaults to the row values.
export function createHistory({ key, columns, container, render = (row) => row, limit = 50 }) {
  const storageKey = `history:${key}`;
  let rows = store.get(storageKey, []);
  const tbody = el('tbody');
  const clear = el('button', { type: 'button', class: 'btn small ghost' }, 'Clear');
  const wrapper = el('div', { class: 'history' },
    el('div', { class: 'history-head' }, el('h3', {}, 'History'), clear),
    el('div', { class: 'table-wrap' }, el('table', { class: 'table' },
      el('thead', {}, el('tr', {}, columns.map((c) => el('th', {}, c)))), tbody)));
  container.append(wrapper);

  function draw() {
    wrapper.hidden = rows.length === 0;
    tbody.replaceChildren(...rows.map((row) => el('tr', {}, render(row).map((cell) => el('td', {}, cell)))));
  }
  clear.addEventListener('click', () => { rows = []; store.remove(storageKey); draw(); });
  draw();
  return {
    add(row) {
      rows = [row, ...rows.filter((r) => JSON.stringify(r) !== JSON.stringify(row))].slice(0, limit);
      store.set(storageKey, rows);
      draw();
    },
  };
}
