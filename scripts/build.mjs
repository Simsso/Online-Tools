// Builds the static site into dist/.
//   site/registry.js        tool metadata
//   site/tools/<slug>/      tool.html (markup), main.js (entry module), optional style.css + other modules
//   site/assets/            shared CSS, JS, images, audio
// Output: dist/<slug>/index.html for every page, plus assets, tools and vendor libraries.
import { cp, mkdir, readFile, readdir, rm, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, CATEGORIES, FEATURED, REMOVED, TOOLS, VENDOR } from '../site/registry.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = join(ROOT, 'site');
const DIST = process.env.DIST_DIR ? join(ROOT, process.env.DIST_DIR) : join(ROOT, 'dist');

const exists = (p) => access(p).then(() => true, () => false);
export const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const bySlug = new Map(TOOLS.map((t) => [t.slug, t]));
const categoryName = (id) => CATEGORIES.find((c) => c.id === id)?.name ?? id;

const GITHUB_ICON = '<svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';

function layout({ title, description, keywords = [], path, active, body, head = '', scripts = '' }) {
  const fullTitle = title ? `${title} – ${SITE.host}` : `${SITE.name} – ${SITE.host}`;
  const kw = [...keywords, ...SITE.keywords].map((k) => k.replace(/,/g, '_')).join(',');
  const nav = [['/', 'Tools', 'home'], ['/about', 'About', 'about'], ['/contact', 'Contact', 'contact'], ['/legal-info', 'Legal', 'legal-info']]
    .map(([href, label, id]) => `<a href="${href}"${id === active ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || SITE.description)}">
<meta name="keywords" content="${esc(kw)}">
<meta name="author" content="${esc(SITE.author)}">
<meta name="color-scheme" content="light dark">
<link rel="canonical" href="${SITE.url}${path}">
<link rel="icon" href="/assets/img/icon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/img/icon.ico" sizes="any">
<link rel="apple-touch-icon" href="/assets/img/icon.png">
<meta property="og:title" content="${esc(title || SITE.name)}">
<meta property="og:description" content="${esc(description || SITE.description)}">
<meta property="og:url" content="${SITE.url}${path}">
<meta property="og:image" content="${SITE.url}/assets/img/icon.png">
<link rel="stylesheet" href="/assets/css/site.css">
${head}</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="/"><img src="/assets/img/icon.svg" alt="" width="28" height="28"><span>Online Tools</span></a>
    <nav class="site-nav" aria-label="Main">${nav}<a class="gh" href="${SITE.repo}" title="Source on GitHub" aria-label="Source on GitHub">${GITHUB_ICON}</a></nav>
  </div>
</header>
<main id="main" class="wrap">
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <span>&copy; <a href="https://timodenk.com/">Timo Denk</a></span>
    <span>Runs entirely in your browser &middot; <a href="${SITE.repo}">Open source</a></span>
  </div>
</footer>
<script type="module" src="/assets/js/site.js"></script>
${scripts}</body>
</html>
`;
}

function toolCard(t) {
  return `<li class="tool-card" data-search="${esc([t.title, t.description, ...t.keywords].join(' ').toLowerCase())}">
  <a href="/${t.slug}"><span class="tool-card-title">${esc(t.title)}</span><span class="tool-card-desc">${esc(t.description)}</span></a>
</li>`;
}

function homePage() {
  const sections = CATEGORIES.map((c) => {
    const tools = TOOLS.filter((t) => t.category === c.id).sort((a, b) => a.title.localeCompare(b.title));
    if (!tools.length) return '';
    return `<section class="tool-group" data-group>
  <h3>${esc(c.name)}</h3>
  <ul class="tool-grid">${tools.map(toolCard).join('\n')}</ul>
</section>`;
  }).join('\n');
  const body = `<div class="hero">
  <h1>Online Tools</h1>
  <p class="lead">tools.timodenk.com is a collection of online tools. It is being gradually expanded and open source. Everything runs locally in your browser.</p>
  <div class="search">
    <input type="search" id="tool-search" placeholder="Search ${TOOLS.length} tools…" aria-label="Search tools" autocomplete="off">
    <kbd class="search-hint" aria-hidden="true">/</kbd>
  </div>
</div>
<section id="featured" data-hide-on-search>
  <h2>Featured</h2>
  <ul class="tool-grid featured">${FEATURED.map((s) => toolCard(bySlug.get(s))).join('\n')}</ul>
</section>
<section id="all-tools">
  <h2>All tools <span class="count">(${TOOLS.length})</span></h2>
  ${sections}
  <p class="notice" id="no-results" hidden>No tool matches your search.</p>
</section>`;
  return layout({ path: '/', active: 'home', body });
}

async function toolPage(t) {
  const dir = join(SITE_DIR, 'tools', t.slug);
  const fragment = await readFile(join(dir, 'tool.html'), 'utf8');
  const vendor = (t.vendor ?? []).map((v) => VENDOR[v]);
  let head = vendor.flatMap((v) => v.css ?? []).map((href) => `<link rel="stylesheet" href="${href}">\n`).join('');
  if (await exists(join(dir, 'style.css'))) head += `<link rel="stylesheet" href="/tools/${t.slug}/style.css">\n`;

  let scripts = '';
  if ((t.vendor ?? []).includes('mathjax')) {
    scripts += '<script>window.MathJax = { tex: { inlineMath: [[\'\\\\(\', \'\\\\)\']] }, svg: { fontCache: \'global\' }, startup: { typeset: false } };</script>\n';
  }
  scripts += vendor.flatMap((v) => v.js ?? []).map((src) => `<script src="${src}"></script>\n`).join('');
  scripts += `<script type="module" src="/tools/${t.slug}/main.js"></script>\n`;

  const seeAlso = (t.seeAlso ?? []).map((s) => bySlug.get(s)).filter(Boolean);
  const meta = [];
  if (t.info) {
    meta.push(`<div><h2>About this tool</h2><p>${t.info}${t.readMore ? ` <a href="${esc(t.readMore)}" target="_blank" rel="noopener">Read more</a>` : ''}</p></div>`);
  }
  if (seeAlso.length) {
    meta.push(`<div><h2>See also</h2><ul class="chips">${seeAlso.map((s) => `<li><a href="/${s.slug}">${esc(s.title)}</a></li>`).join('')}</ul></div>`);
  }
  const shared = await sharedImports(dir);
  const link = (path) => `<a href="${SITE.repo}/tree/${SITE.branch}/${path}" target="_blank" rel="noopener"><code>${path}</code></a>`;
  meta.push(`<div><h2>Source code</h2><p>Everything specific to this tool lives in ${link(`site/tools/${t.slug}`)}${shared.length ? `; it also uses the shared ${shared.map((p) => link(`site${p}`)).join(', ')}` : ''}.</p></div>`);

  const body = `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">All tools</a><span aria-hidden="true">›</span><span>${esc(categoryName(t.category))}</span></nav>
<h1>${esc(t.title)}</h1>
<p class="lead">${esc(t.description)}</p>
<section class="tool" id="tool" data-tool="${t.slug}">
${fragment.trim()}
</section>
<section class="tool-meta">
${meta.join('\n')}
</section>`;
  return layout({ title: t.title, description: t.description, keywords: t.keywords, path: `/${t.slug}`, body, head, scripts });
}

async function simplePage(name, title, active) {
  const body = await readFile(join(SITE_DIR, 'pages', `${name}.html`), 'utf8');
  return layout({ title, path: `/${name}`, active, body });
}

// Shared modules (site/assets/js/*.js) imported by a tool's JavaScript files, transitively (ui.js is not listed).
async function sharedImports(dir) {
  const found = new Set();
  const queue = (await readdir(dir)).filter((f) => f.endsWith('.js') && !/\.(test|spec)\.js$/.test(f)).map((f) => join(dir, f));
  while (queue.length) {
    const file = queue.shift();
    const src = await readFile(file, 'utf8');
    for (const m of src.matchAll(/from\s+['"](\.{1,2}\/[\w./-]+\.js)['"]/g)) {
      const target = join(dirname(file), m[1]);
      const rel = target.slice(SITE_DIR.length).replace(/\\/g, '/');
      if (!rel.startsWith('/assets/js/') || found.has(rel)) continue;
      found.add(rel);
      queue.push(target);
    }
  }
  found.delete('/assets/js/ui.js');
  return [...found].sort();
}

function redirectPage(to = '/') {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Moved</title>
<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${to}"><link rel="canonical" href="${SITE.url}${to}">
</head><body><p>This tool is no longer available. <a href="${to}">Go to all tools</a>.</p></body></html>\n`;
}

async function write(path, content) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

export async function build() {
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  // static files
  await cp(join(SITE_DIR, 'assets'), join(DIST, 'assets'), { recursive: true });
  await cp(join(SITE_DIR, 'tools'), join(DIST, 'tools'), { recursive: true, filter: (src) => !/(tool\.html|tool\.json|\.test\.js|README\.md|\.spec\.js)$/.test(src) });
  const nm = join(ROOT, 'node_modules');
  const vendorFiles = [
    ['jsxgraph/distrib/jsxgraphcore.js', 'jsxgraph/jsxgraphcore.js'],
    ['jsxgraph/distrib/jsxgraph.css', 'jsxgraph/jsxgraph.css'],
    ['mathjs/lib/browser/math.js', 'mathjs/math.js'],
    ['mathjax/es5/tex-svg-full.js', 'mathjax/tex-svg-full.js'],
    ['hash-wasm/dist/index.umd.min.js', 'hash-wasm/index.umd.min.js'],
  ];
  for (const [from, to] of vendorFiles) await cp(join(nm, from), join(DIST, 'vendor', to));

  // pages
  await write(join(DIST, 'index.html'), homePage());
  for (const t of TOOLS) await write(join(DIST, t.slug, 'index.html'), await toolPage(t));
  await write(join(DIST, 'about', 'index.html'), await simplePage('about', 'About', 'about'));
  await write(join(DIST, 'contact', 'index.html'), await simplePage('contact', 'Contact', 'contact'));
  await write(join(DIST, 'legal-info', 'index.html'), await simplePage('legal-info', 'Legal info', 'legal-info'));
  await write(join(DIST, '404.html'), layout({ title: 'Page not found', path: '/404', body: await readFile(join(SITE_DIR, 'pages', '404.html'), 'utf8') }));
  for (const slug of REMOVED) await write(join(DIST, slug, 'index.html'), redirectPage('/'));
  // the old site's entry point was /index.php?p=<slug>; site.js on the home page resolves ?p=
  await write(join(DIST, 'index.php', 'index.html'), `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Online Tools</title>
<meta name="robots" content="noindex"><script>location.replace('/' + location.search);</script>
<noscript><meta http-equiv="refresh" content="0; url=/"></noscript></head><body><a href="/">Online Tools</a></body></html>\n`);

  // crawler files
  const urls = ['/', '/about', '/contact', '/legal-info', ...TOOLS.map((t) => `/${t.slug}`)];
  await write(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE.url}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  await write(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE.url}/sitemap.xml\n`);

  // every tool in the registry needs its folder, and vice versa
  for (const t of TOOLS) {
    for (const f of ['tool.html', 'main.js']) {
      if (!(await exists(join(SITE_DIR, 'tools', t.slug, f)))) throw new Error(`missing site/tools/${t.slug}/${f}`);
    }
  }
  return { pages: urls.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { pages } = await build();
  console.log(`built ${pages} pages into ${DIST}`);
}
