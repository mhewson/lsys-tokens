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

export const xmlEsc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** A deterministic zip: entries stored (no compression, so no zlib-version drift), in the
 *  order given, every timestamp fixed at 1980-01-01 00:00 (the DOS epoch). files: [[name, Buffer|string]]. */
export function zipStore(files) {
  const local = [], central = []; let offset = 0;
  const DATE = (0 << 9) | (1 << 5) | 1, TIME = 0; // 1980-01-01, 00:00:00
  for (const [name, data] of files) {
    const n = Buffer.from(name, 'utf8'), d = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8'), crc = crc32(d);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0, 8);
    h.writeUInt16LE(TIME, 10); h.writeUInt16LE(DATE, 12); h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(d.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(n.length, 26); h.writeUInt16LE(0, 28);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8);
    c.writeUInt16LE(0, 10); c.writeUInt16LE(TIME, 12); c.writeUInt16LE(DATE, 14); c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(d.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(offset, 42); // extra, comment, disk, attrs all 0
    local.push(h, n, d); central.push(c, n);
    offset += 30 + n.length + d.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, cd, end]);
}
