#!/usr/bin/env node
// One local server for people: the plant viewer at `/` (Vite, hot reload) and the
// markdown docs at `/docs/` (rendered on request, no build step, nothing written).
// It also renders the generated markdown in core/dist/ (part pages, reports, glossary) at `/dist/`, read-only (#183).
// The explorer (#188) is at `/explore/`: how parts, plants, tokens and evidence depend on each other, drawn from dist/graph/graph.json.
// Dev tooling only: not part of the data flow, reads no canonical file.
// The hub at `/` lists every page with one shared nav (scripts/nav.mjs). The plant viewer is at `/viewer/` and is
// linked only when its dependencies are installed (they are not part of `npm ci -w core`).
// Usage: npm run dev   (port 5173, or the next free one; --open is not set)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { marked } from 'marked';
import { explorerMiddleware } from './explorer/server.mjs';
import { navHtml, activeFor, pages, viewerAvailable, setViewerAvailable } from './nav.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = join(ROOT, 'docs');
const DIST = join(ROOT, 'core/dist');
const REPO = 'https://github.com/mhewson/lsys-tokens/blob/main/';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const page = (title, body, active = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>body{font:16px/1.55 system-ui,sans-serif;max-width:60rem;margin:0 auto;padding:1rem 1.25rem 4rem;color:#1c2b1c}
nav{padding:.5rem 0;border-bottom:1px solid #cfd8cf;margin-bottom:1rem}nav a{margin-right:1rem}
table{border-collapse:collapse;display:block;overflow-x:auto}td,th{border:1px solid #cfd8cf;padding:.25rem .5rem;vertical-align:top}
code{background:#eef3ee;padding:0 .2em}pre{background:#eef3ee;padding:.75rem;overflow-x:auto}pre code{padding:0}</style></head>
<body>${navHtml(active)}${body}</body></html>`;

/** Where a link inside a doc should go: another doc stays on this server, anything else in the repo opens on GitHub. */
function rewrite(href, fromDir) {
  if (!href || /^([a-z]+:|#|\/)/i.test(href)) return href;
  const [path, hash = ''] = href.split('#');
  const abs = resolve(fromDir, path);
  if (!abs.startsWith(ROOT + sep)) return href;
  if (abs.startsWith(DOCS + sep) && abs.endsWith('.md')) return `/docs/${abs.slice(DOCS.length + 1)}${hash && '#' + hash}`;
  if (abs.startsWith(DIST + sep) && abs.endsWith('.md')) return `/dist/${abs.slice(DIST.length + 1)}${hash && '#' + hash}`;
  return REPO + abs.slice(ROOT.length + 1) + (hash && '#' + hash);
}

function renderDoc(file, active) {
  const dir = dirname(file);
  const html = marked.parse(readFileSync(file, 'utf8'), { async: false });
  const out = html.replace(/(<a [^>]*href=")([^"]*)"/g, (_, a, h) => `${a}${rewrite(h.replace(/&amp;/g, '&'), dir)}"`);
  const title = (readFileSync(file, 'utf8').match(/^#\s+(.+)$/m) || [, file])[1];
  return page(title, out, active);
}

function index() {
  const files = readdirSync(DOCS).filter((f) => f.endsWith('.md')).sort();
  const items = files.map((f) => {
    const t = (readFileSync(join(DOCS, f), 'utf8').match(/^#\s+(.+)$/m) || [, f])[1];
    return `<li><a href="/docs/${f}">${esc(f)}</a>: ${esc(t)}</li>`;
  });
  return page('Docs', `<h1>Docs</h1><p>Start with <a href="/docs/README.md">README.md</a> (the docs index and cold-start order). Rendered live from <code>docs/</code>; edit a file and reload.</p><ul>${items.join('')}</ul>`, 'docs');
}

const docsPlugin = {
  name: 'lsys-docs',
  configureServer(server) {
    server.middlewares.use('/docs', (req, res, next) => {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      let body;
      if (url === '/' || url === '') body = index();
      else {
        const file = normalize(join(DOCS, url));
        if (!file.startsWith(DOCS + sep) || !file.endsWith('.md') || !existsSync(file)) return next();
        body = renderDoc(file, 'docs');
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(body);
    });
  },
};

function hub() {
  const rows = pages().filter(([k]) => k !== 'home').map(([, href, label, what]) => `<li><a href="${href}">${esc(label)}</a>: ${esc(what)}</li>`);
  const note = pages().some(([k]) => k === 'viewer') ? '' : '<p><em>The plant viewer is not listed: its dependencies are not installed here (<code>npm ci</code> installs them).</em></p>';
  return page('lsys-tokens dev server', `<h1>lsys-tokens dev server</h1><p>Everything this server shows, in one place. Pages are rendered from the repo on request; edit and reload.</p><ul>${rows.join('')}</ul>${note}`, 'home');
}

docsPlugin.configureServer = ((orig) => (server) => {
  orig(server);
  server.middlewares.use((req, res, next) => {
    const path = (req.url || '/').split('?')[0];
    if (path === '/') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(hub()); }
    if (path === '/viewer' || path === '/viewer/') { req.url = '/index.html'; }
    next();
  });
  server.middlewares.use('/explore', explorerMiddleware);
  server.middlewares.use('/dist', (req, res, next) => {
    const file = normalize(join(DIST, decodeURIComponent((req.url || '/').split('?')[0])));
    if (!file.startsWith(DIST + sep) || !file.endsWith('.md') || !existsSync(file)) return next();
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(renderDoc(file, activeFor('/dist/' + req.url)));
  });
})(docsPlugin.configureServer);

// Without the viewer's dependencies Vite cannot load its config, so serve from the repo root instead: docs, dist pages and explorer still work.
const withViewer = viewerAvailable(ROOT);
setViewerAvailable(withViewer);
const server = await createServer(withViewer ? { root: join(ROOT, 'apps/viewer'), plugins: [docsPlugin] } : { root: ROOT, configFile: false, plugins: [docsPlugin] });
await server.listen();
server.printUrls();
const base = server.resolvedUrls?.local?.[0]?.replace(/\/$/, '');
if (base) console.log(`  ➜  Home:    ${base}/  (links to every page)\n  ➜  Docs:    ${base}/docs/\n  ➜  Explore: ${base}/explore/${withViewer ? `\n  ➜  Viewer:  ${base}/viewer/` : '\n  (plant viewer off: its dependencies are not installed)'}`);
