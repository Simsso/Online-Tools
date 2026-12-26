// Site-wide configuration. Tools themselves are discovered from site/tools/<slug>/tool.json,
// so adding a tool means adding one folder (see site/tools/README.md).
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TOOLS_DIR = join(dirname(fileURLToPath(import.meta.url)), 'tools');

export const SITE = {
  name: 'Online Tools',
  host: 'tools.timodenk.com',
  url: 'https://tools.timodenk.com',
  description: 'A collection of free, open-source online tools that run entirely in your browser.',
  keywords: ['tool', 'online', 'tools', 'free'],
  repo: 'https://github.com/Simsso/Online-Tools',
  branch: 'master',
  author: 'Timo Denk',
};

export const CATEGORIES = [
  { id: 'math', name: 'Math' },
  { id: 'numbers', name: 'Numbers & encoding' },
  { id: 'text', name: 'Text' },
  { id: 'time', name: 'Time' },
  { id: 'color', name: 'Color' },
  { id: 'music', name: 'Music' },
  { id: 'games', name: 'Memory, games & speed' },
  { id: 'everyday', name: 'Everyday' },
  { id: 'browser', name: 'Browser' },
];

// Tools shown in the "Featured" section of the home page, in this order.
export const FEATURED = ['cubic-spline-interpolation', 'digit-span-test', 'piano-note-practice', 'reaction-time-test', 'text-to-morse-code'];

// Tools that no longer exist. Their URLs redirect to the home page.
export const REMOVED = ['gmx-login', 'ip-address', 'request-headers', 'website-page-source'];

// Optional third-party libraries a tool can request (served from /vendor/).
export const VENDOR = {
  jsxgraph: { css: ['/vendor/jsxgraph/jsxgraph.css'], js: ['/vendor/jsxgraph/jsxgraphcore.js'] },
  mathjs: { js: ['/vendor/mathjs/math.js'] },
  mathjax: { js: ['/vendor/mathjax/tex-svg-full.js'], config: true },
  'hash-wasm': { js: ['/vendor/hash-wasm/index.umd.min.js'] },
};

// All tools, sorted by slug: { slug, title, description, category, keywords, info?, readMore?, seeAlso?, vendor? }
export const TOOLS = readdirSync(TOOLS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(TOOLS_DIR, d.name, 'tool.json')))
  .map((d) => ({ slug: d.name, ...JSON.parse(readFileSync(join(TOOLS_DIR, d.name, 'tool.json'), 'utf8')) }))
  .sort((a, b) => a.slug.localeCompare(b.slug));

const categoryIds = new Set(CATEGORIES.map((c) => c.id));
for (const t of TOOLS) {
  for (const key of ['title', 'description', 'category', 'keywords']) {
    if (!t[key]) throw new Error(`site/tools/${t.slug}/tool.json: missing "${key}"`);
  }
  if (!categoryIds.has(t.category)) throw new Error(`site/tools/${t.slug}/tool.json: unknown category "${t.category}"`);
  for (const v of t.vendor ?? []) if (!VENDOR[v]) throw new Error(`site/tools/${t.slug}/tool.json: unknown vendor "${v}"`);
  for (const s of t.seeAlso ?? []) {
    if (!existsSync(join(TOOLS_DIR, s, 'tool.json'))) throw new Error(`site/tools/${t.slug}/tool.json: seeAlso "${s}" does not exist`);
  }
}
