import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { mdTableToHTML, splitLine, isHeaderSeparation, getAlignment, EXAMPLE } from './logic.js';

const legacy = vm.createContext({});
vm.runInContext(`${readFileSync(new URL('../../../tests/legacy/markdown-table-to-html.js', import.meta.url), 'utf8')}; this.mdTableToHTML = mdTableToHTML;`, legacy);

// The original added an empty cell at the end of every row (bug); remove it to compare everything else.
const withoutTrailingEmptyCells = (html) => html.replace(/<(td|th)><\/\1><\/tr>/g, '</tr>');

test('same HTML code as the original for the example (minus its extra empty column)', () => {
  assert.equal(mdTableToHTML(EXAMPLE).htmlString, withoutTrailingEmptyCells(legacy.mdTableToHTML(EXAMPLE).htmlString));
});

test('no extra empty column', () => {
  assert.deepEqual(splitLine('| a | b |'), ['a', 'b']);
  assert.equal(mdTableToHTML('| a | b |\n|---|---|\n| 1 | 2 |').htmlString, '<table>\n<tr><th>a</th><th>b</th></tr>\n<tr><td>1</td><td>2</td></tr>\n</table>');
});

test('intentionally empty cells are kept', () => {
  assert.deepEqual(splitLine('| a |  | c |'), ['a', '', 'c']);
  assert.deepEqual(splitLine('|  | b |'), ['', 'b']);
});

test('pipes at the edges are optional, escaped pipes are literal', () => {
  assert.deepEqual(splitLine('a | b'), ['a', 'b']);
  assert.deepEqual(splitLine('| a \\| b | c |'), ['a | b', 'c']);
  assert.equal(mdTableToHTML('a | b\n---|---\n1 | 2').htmlString, '<table>\n<tr><th>a</th><th>b</th></tr>\n<tr><td>1</td><td>2</td></tr>\n</table>');
});

test('blank lines are ignored', () => {
  assert.equal(mdTableToHTML('\n| a |\n|---|\n\n| 1 |\n\n').htmlString, '<table>\n<tr><th>a</th></tr>\n<tr><td>1</td></tr>\n</table>');
  assert.equal(mdTableToHTML('  \n ').htmlString, '');
});

test('separator detection and alignment', () => {
  assert.ok(isHeaderSeparation('| --- |:---:| ---:|'));
  assert.ok(isHeaderSeparation(':-- | --:'));
  assert.ok(!isHeaderSeparation('| a | b |'));
  assert.ok(!isHeaderSeparation('-'));
  assert.ok(!isHeaderSeparation('---'));
  assert.ok(isHeaderSeparation('|---|'));
  assert.deepEqual(getAlignment('| --- |:---:| ---:|'), ['left', 'center', 'right']);
});

test('preview escapes cell text, code keeps it', () => {
  const r = mdTableToHTML('| <b>x</b> |\n|---|');
  assert.match(r.htmlString, /<th><b>x<\/b><\/th>/);
  assert.match(r.previewHtml, /<th>&lt;b&gt;x&lt;\/b&gt;<\/th>/);
});
