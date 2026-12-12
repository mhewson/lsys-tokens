// Loads dist/linked-data/lsys.jsonld with a real JSON-LD processor (jsonld.js, a dev dependency) and
// checks the RDF it yields (#9). Offline: the context is inline, and any remote context load fails the check.
//   1. it parses in safe mode, so a term that would be dropped (unknown key, bad IRI) is an error;
//   2. the triple count equals the count the JSON itself implies, so nothing is lost or invented on the way;
//   3. every predicate sits in a namespace the @context declares;
//   4. every SKOS match (and dct:source) points at an absolute http(s) IRI, never a literal or blank node.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import jsonld from 'jsonld';

const file = fileURLToPath(new URL('../dist/linked-data/lsys.jsonld', import.meta.url));
let doc;
try { doc = JSON.parse(readFileSync(file, 'utf8')); } catch (e) {
  console.error(`linked-data: lsys.jsonld is not JSON: ${e.message}`);
  process.exit(1);
}
const errors = [];

const documentLoader = url => { throw new Error(`remote context not allowed (offline check): ${url}`); };
let quads;
try {
  quads = await jsonld.toRDF(doc, { safe: true, documentLoader });
} catch (e) {
  console.error(`linked-data: lsys.jsonld does not parse as JSON-LD: ${e.message}${e.details ? ' ' + JSON.stringify(e.details).slice(0, 500) : ''}`);
  process.exit(1);
}

// 2. Expected triples, counted from the JSON: one per @type and per value, recursing into nested node objects.
// Counted as a set: a nested node restated by several nodes (a dct:source IRI with its owl:versionInfo) is one
// set of triples in RDF, so identical statements count once. A nested node without @id is a fresh blank node.
const ctx = doc['@context'];
const expectedSet = new Set();
let blank = 0;
const walk = (node, subject) => {
  for (const [k, v] of Object.entries(node)) {
    if (k === '@id' || k === '@context') continue;
    for (const x of Array.isArray(v) ? v : [v]) {
      const nested = x && typeof x === 'object' && !('@value' in x);
      const obj = nested ? (x['@id'] ?? `_:b${blank++}`) : JSON.stringify(x);
      expectedSet.add([subject, k, nested ? 'node' : 'lit', obj].join('\u0000'));
      if (nested) walk(x, obj);
    }
  }
};
for (const node of doc['@graph']) walk(node, node['@id'] ?? `_:b${blank++}`);
const expected = expectedSet.size;
if (quads.length !== expected) errors.push(`RDF has ${quads.length} triples, the JSON implies ${expected}: some values were dropped or added`);

// 3. Predicates only from declared namespaces (plus rdf:type, which @type yields).
const RDF_TYPE = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type';
const spaces = Object.values(ctx).filter(v => typeof v === 'string');
for (const q of quads) {
  const p = q.predicate.value;
  if (p !== RDF_TYPE && !spaces.some(s => p.startsWith(s))) errors.push(`predicate ${p} is outside the declared namespaces`);
}

// 4. SKOS matches and sources are IRIs.
const SKOS = 'http://www.w3.org/2004/02/skos/core#';
const IRI_VALUED = new Set(['exactMatch', 'closeMatch', 'broadMatch', 'narrowMatch', 'relatedMatch'].map(m => SKOS + m)
  .concat('http://purl.org/dc/terms/source'));
let matches = 0;
for (const q of quads) {
  if (!IRI_VALUED.has(q.predicate.value)) continue;
  if (q.predicate.value.startsWith(SKOS)) matches++;
  if (q.object.termType !== 'NamedNode' || !/^https?:\/\/[^\s]+$/.test(q.object.value))
    errors.push(`${q.subject.value} ${q.predicate.value.replace(/.*[#/]/, '')} -> ${q.object.termType} "${q.object.value}", not an http(s) IRI`);
}
if (!matches) errors.push('no SKOS matches at all: the vocabulary lost its mappings');

if (errors.length) {
  console.error(`linked-data: ${errors.length} problem(s) in lsys.jsonld as RDF:\n  ` + [...new Set(errors)].slice(0, 30).join('\n  '));
  process.exit(1);
}
console.log(`linked-data: lsys.jsonld parses as RDF: ${quads.length} triples (as the JSON implies), ${matches} SKOS matches, all IRIs`);
