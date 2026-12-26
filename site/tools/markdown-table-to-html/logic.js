// Markdown (GitHub-flavored) table → HTML.

export const ALIGNMENTS = ['left', 'center', 'right'];

/**
 * Splits a table line into trimmed cell values. Outer pipes are optional, "\|" is a literal pipe.
 * "| a | b |" → ["a", "b"]; "a | b" → ["a", "b"]; "| a \| b |" → ["a | b"]
 */
export function splitLine(line) {
  const cells = [];
  let cur = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\' && line[i + 1] === '|') { cur += '|'; i++; } else if (ch === '|') { cells.push(cur); cur = ''; } else cur += ch;
  }
  cells.push(cur);
  const trimmed = line.trim();
  if (trimmed.startsWith('|')) cells.shift();
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|') && cells.length) cells.pop();
  return cells.map((c) => c.trim());
}

// The line between header and body, e.g. "| --- |:---:| ---:|" or "---|:-:". It needs at least one pipe
// (a lone "---" is a horizontal rule in Markdown).
export function isHeaderSeparation(line) {
  if (!/^[\s|:-]+$/.test(line) || !line.includes('-')) return false;
  const cells = splitLine(line);
  return line.includes('|') && cells.length > 0 && cells.every((c) => /^:?-+:?$/.test(c));
}

// "| --- |:---:| ---:|" → ['left', 'center', 'right']
export function getAlignment(separatorLine) {
  return splitLine(separatorLine).map((col) => {
    if (col.startsWith(':') && col.endsWith(':')) return 'center';
    if (col.endsWith(':')) return 'right';
    return 'left';
  });
}

const styleAttribute = (alignment) => (alignment && alignment !== 'left' ? ` style="text-align: ${alignment};"` : '');

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Parses a Markdown table. Blank lines are ignored; rows before the separator line are header rows.
 * Returns { header: string[][], body: string[][], alignments: string[] }.
 */
export function parseTable(md) {
  const header = [], body = [];
  let alignments = [], inHeader = true;
  for (const line of md.replace(/\r\n/g, '\n').split('\n')) {
    if (!line.trim()) continue;
    if (inHeader && isHeaderSeparation(line)) { inHeader = false; alignments = getAlignment(line); continue; }
    (inHeader ? header : body).push(splitLine(line));
  }
  return { header, body, alignments };
}

function rows(table, cell) {
  const row = (vals, tag) => `<tr>${vals.map((v, i) => `<${tag}${styleAttribute(table.alignments[i])}>${cell(v)}</${tag}>`).join('')}</tr>`;
  return [...table.header.map((r) => row(r, 'th')), ...table.body.map((r) => row(r, 'td'))];
}

/**
 * Converts a Markdown table to HTML.
 * htmlString: the HTML code, one row per line. Cell contents are copied verbatim (inline HTML stays HTML, as in Markdown).
 * previewHtml: the same table for display on this page, with cell text escaped.
 */
export function mdTableToHTML(md) {
  const table = parseTable(md);
  const lines = rows(table, (v) => v);
  return {
    table,
    htmlString: lines.length ? `<table>\n${lines.join('\n')}\n</table>` : '',
    previewHtml: lines.length ? `<table class="table">${rows(table, escapeHtml).join('')}</table>` : '',
  };
}

export const EXAMPLE = '| Tables        | Are           | Cool  |\n| ------------- |:-------------:| -----:|\n| col 3 is      | right-aligned | blabl |\n| col 2 is      | centered      | X     |\n| this tool     | is neat       | !     |';
