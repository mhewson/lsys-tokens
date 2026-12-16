// The viewer's download list covers every table in dist/tables, and its ZIP writer produces a valid archive (#123).
import { readdirSync, readFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { zip } from '../src/lib/zip.ts';

const dir = join(dirname(createRequire(import.meta.url).resolve('@lsys-tokens/core/package.json')), 'dist/tables');
const listed = new Set([...readFileSync(new URL('../src/lib/downloads.ts', import.meta.url), 'utf8').matchAll(/tables\/([\w-]+\.(?:csv|txt))\?url/g)].map(m => m[1]));
const missing = readdirSync(dir).filter(f => !listed.has(f));
if (missing.length) { console.log(`  not offered by the viewer: ${missing.join(', ')}`); process.exit(1); }

const src = readFileSync(new URL('../src/lib/downloads.ts', import.meta.url), 'utf8');
const core = dirname(createRequire(import.meta.url).resolve('@lsys-tokens/core/package.json'));
for (const f of ['dist/design-tokens/tokens.dtcg.json', 'dist/darwin-core/archive.zip']) {
  if (!src.includes(`core/${f}?url`)) { console.log(`  not offered by the viewer: ${f}`); process.exit(1); }
  readFileSync(join(core, f)); // exists in the package
}
const dwc = join(core, 'dist/darwin-core/archive.zip');
const eml = execFileSync('python3', ['-I', '-c', 'import sys, zipfile; print(zipfile.ZipFile(sys.argv[1]).read("eml.xml").decode())', dwc], { encoding: 'utf8' });
if (!/CC BY 4\.0/.test(eml)) { console.log('  darwin-core archive eml.xml carries no licence'); process.exit(1); }

const files = readdirSync(dir).map(name => ({ name, data: new Uint8Array(readFileSync(join(dir, name))) }));
const tmp = mkdtempSync(join(tmpdir(), 'zip-')), zp = join(tmp, 'a.zip');
writeFileSync(zp, zip(files));
execFileSync('python3', ['-I', '-c', 'import sys, zipfile; z = zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print(len(z.namelist()))', zp], { stdio: 'pipe' });
console.log(`viewer downloads: ${listed.size} files offered, zip of ${files.length} valid`);
