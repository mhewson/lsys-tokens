// Serves the explorer (#188): the page, its script, the illustration file, and core/dist/graph/graph.json.
// Dev tooling for people (npm run dev, /explore/): reads only the built graph in dist/, never canonical/.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { navHtml } from '../nav.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const GRAPH = resolve(HERE, '../../core/dist/graph/graph.json');
const FILES = {
  '': ['explorer.html', 'text/html; charset=utf-8'], 'index.html': ['explorer.html', 'text/html; charset=utf-8'],
  'explorer.js': ['explorer.js', 'text/javascript; charset=utf-8'], 'chains.json': ['chains.json', 'application/json'],
};

/** Connect-style middleware mounted at /explore. */
export function explorerMiddleware(req, res, next) {
  const name = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
  let file, type;
  if (name === 'graph.json') [file, type] = [GRAPH, 'application/json'];
  else if (name in FILES) [file, type] = [join(HERE, FILES[name][0]), FILES[name][1]];
  else return next();
  if (!existsSync(file)) { res.statusCode = 404; res.end('Not built yet: run `npm run all` (it writes core/dist/graph/graph.json).'); return; }
  res.setHeader('Content-Type', type);
  // The page gets the shared dev-server nav; other files are sent as they are.
  res.end(type.startsWith('text/html') ? readFileSync(file, 'utf8').replace('<!--NAV-->', navHtml('explore')) : readFileSync(file));
}
