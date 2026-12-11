// Example consumer: a browser viewer that reads the design-tokens output. Not part of the core build.
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
const tokens = readFileSync(new URL('../../dist/design-tokens/tokens.dtcg.json', import.meta.url), 'utf8');
writeFileSync(here + 'viewer.html', readFileSync(here + 'template.html', 'utf8').replace('/*TOKENS*/null', tokens.trim()));
console.log('examples/web-viewer/viewer.html');
