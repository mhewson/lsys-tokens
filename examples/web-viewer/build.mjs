// Example consumer: a browser viewer that reads the design-tokens output. Not part of the core build.
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
// Resolved through the core package's exports (the contract), not a relative path into core/.
const tokensPath = new URL(import.meta.resolve('@lsys-tokens/core/dist/design-tokens/tokens.dtcg.json')).pathname;
const tokens = readFileSync(tokensPath, 'utf8');
writeFileSync(here + 'viewer.html', readFileSync(here + 'template.html', 'utf8').replace('/*TOKENS*/null', tokens.trim()));
console.log('examples/web-viewer/viewer.html');
