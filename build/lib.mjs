// Small shared helpers for targets. No dependencies.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const ROOT = new URL('..', import.meta.url).pathname;

/** Load every canonical record, plus lookups. Targets read ONLY this, never sources/. */
export function loadCanonical(dir = join(ROOT, 'canonical')) {
  const read = f => JSON.parse(readFileSync(join(dir, f), 'utf8'));
  const manifest = read('manifest.json');
  const records = manifest.files.flatMap(f => read(f).records);
  const byId = new Map(records.map(r => [r.id, r]));
  return { manifest, records, byId, ofKind: k => records.filter(r => r.kind === k) };
}

/** "{a.b}" -> "a.b", or null if the value is not a reference. */
export const refId = v => (typeof v === 'string' && /^\{[^{}]+\}$/.test(v) ? v.slice(1, -1) : null);

export function put(tree, path, leaf) {
  let t = tree;
  for (const p of path.slice(0, -1)) t = t[p] ??= {};
  t[path.at(-1)] = leaf;
}

const esc = v => {
  const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCSV = (cols, rows) => [cols, ...rows.map(r => cols.map(c => r[c]))].map(r => r.map(esc).join(',')).join('\n') + '\n';

/** RFC 4180 parser, used by round-trip checks. */
export function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [head, ...body] = rows;
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
