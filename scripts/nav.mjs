// One navigation for every page the dev server serves (docs, dist pages, explorer, hub, viewer).
// Dev tooling only. Pages ask for `navHtml(active)`; `PAGES` is the single list the hub also draws.
import { createRequire } from 'node:module';
import { join } from 'node:path';

/** True when the plant viewer's own dependencies resolve (they are workspace deps, not installed by `npm ci -w core`). */
export function viewerAvailable(root) {
  try {
    const req = createRequire(join(root, 'apps/viewer/package.json'));
    for (const p of ['react', '@vitejs/plugin-react', '@tailwindcss/vite']) req.resolve(p);
    return true;
  } catch { return false; }
}

let viewerOn = false;
export const setViewerAvailable = (v) => { viewerOn = !!v; };

/** [key, href, label, what it is] for each destination. The viewer is listed only when it can run. */
export function pages() {
  const list = [
    ['home', '/', 'Home', 'this page'],
    ['docs', '/docs/', 'Docs', 'the markdown docs in docs/, rendered live'],
    ['explore', '/explore/', 'Explorer', 'how parts, plants, tokens and evidence depend on each other'],
    ['parts', '/dist/parts/README.md', 'Part pages', 'one generated page per plant part (#183)'],
    ['reports', '/dist/reports/reports.md', 'Reports', 'status, gaps and quality-usage reports'],
    ['glossary', '/dist/glossary/glossary.md', 'Glossary', 'term definitions'],
    ['credits', '/dist/credits/CREDITS.md', 'Credits', 'sources and image credits'],
  ];
  if (viewerOn) list.push(['viewer', '/viewer/', 'Plant viewer', 'the 3D plant viewer (hot reload)']);
  return list;
}

export function navHtml(active = '') {
  const links = pages().map(([k, href, label]) => `<a href="${href}"${k === active ? ' aria-current="page" style="font-weight:700"' : ''}>${label}</a>`);
  return `<nav class="sitenav" style="padding:.5rem 0;border-bottom:1px solid #cfd8cf;margin-bottom:1rem;display:flex;gap:1rem;flex-wrap:wrap">${links.join('')}</nav>`;
}

/** Which nav key a request path belongs to. */
export function activeFor(path) {
  if (path === '/' || path === '') return 'home';
  if (path.startsWith('/docs')) return 'docs';
  if (path.startsWith('/explore')) return 'explore';
  const m = path.match(/^\/dist\/(parts|reports|glossary|credits)\//);
  return m ? m[1] : '';
}
