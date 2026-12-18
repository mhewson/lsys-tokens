// Linked data: JSON-LD using SKOS for vocabulary mappings and Darwin Core for taxa/occurrences.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { refId } from '../lib.mjs';
import { vocabulary } from '../vocab.mjs';

const BASE = 'https://github.com/mhewson/lsys-tokens#';

export default {
  id: 'linked-data',
  audience: 'Ontology and semantic-web tools (Protégé, rdflib, Apache Jena, any JSON-LD/RDF reader)',
  formats: ['lsys.jsonld (JSON-LD 1.1; vocabulary as a SKOS concept scheme + Darwin Core + PROV)'],
  run({ records, byId, ofKind, out, manifest }) {
    // Vocabulary terms (structures, aliases, later qualities) as a SKOS concept scheme; see build/vocab.mjs.
    const vocab = new Map(vocabulary({ records, byId, ofKind, manifest }).map(e => [e.id, e]));
    const id = rid => ({ '@id': 'lsys:' + rid });
    const common = r => ({ 'lsys:status': r.status, 'prov:wasAttributedTo': r.provenance.iss,
      'lsys:issued': r.provenance.iat });
    const graph = [{ '@id': 'lsys:scheme', '@type': 'skos:ConceptScheme', 'skos:prefLabel': 'lsys-tokens vocabulary',
      'dct:license': { '@id': 'https://creativecommons.org/licenses/by/4.0/' },
      'lsys:schemaVersion': manifest.schemaVersion, 'lsys:dataVersion': manifest.dataVersion }];
    for (const r of records) {
      const src = r.sources[0]?.iri;
      const v = vocab.get(r.id);
      if (v) graph.push({ ...id(r.id), '@type': 'skos:Concept', 'skos:inScheme': id('scheme'),
        'skos:prefLabel': r.label,
        // altLabel only for exact aliases: a close or broad alias is a different concept, so it gets its own node with its match
        ...(v.aliases.some(a => a.match === 'skos:exactMatch') ? { 'skos:altLabel': v.aliases.filter(a => a.match === 'skos:exactMatch').map(a => a.label) } : {}),
        ...(r.definition ? { 'skos:definition': r.definition } : {}),
        // matches grouped by type; an alias's match is a judgement recorded in canonical
        ...Object.fromEntries([...new Set(v.sources.map(s => s.match))].map(m =>
          [m, v.sources.filter(s => s.match === m).map(s => ({ '@id': s.iri }))])),
        'dct:source': v.sources.map(s => ({ '@id': s.iri, ...(s.version ? { 'owl:versionInfo': s.version } : {}) })),
        ...(v.aliasOf ? { 'lsys:aliasOf': id(v.aliasOf.id) } : {}),
        ...(r.context.lsystemSymbol ? { 'lsys:lsystemSymbol': r.context.lsystemSymbol } : {}),
        ...common(r) });
      else if (r.kind === 'taxon') graph.push({ ...id(r.id), '@type': 'dwc:Taxon', 'dwc:scientificName': r.label,
        'dwc:family': r.context.family, 'dwc:taxonRank': r.context.rank, 'skos:exactMatch': { '@id': src }, ...common(r) });
      else if (r.kind === 'occurrence') graph.push({ ...id(r.id), '@type': 'dwc:Occurrence',
        ...Object.fromEntries(Object.entries(r.context.dwc).filter(([, v]) => v !== '' && v != null).map(([k, v]) => ['dwc:' + k, v])),
        'lsys:taxon': id(refId(r.context.taxon)), 'rdfs:seeAlso': { '@id': src }, ...common(r) });
      // fields (the DwC terms themselves) and L-system parameters are not restated here:
      // the terms already have IRIs, and parameters live in design-tokens and tables.
    }
    const doc = { '@context': { lsys: BASE, skos: 'http://www.w3.org/2004/02/skos/core#',
      dwc: 'http://rs.tdwg.org/dwc/terms/', prov: 'http://www.w3.org/ns/prov#',
      rdfs: 'http://www.w3.org/2000/01/rdf-schema#',
      dct: 'http://purl.org/dc/terms/', owl: 'http://www.w3.org/2002/07/owl#' }, '@graph': graph };
    writeFileSync(join(out, 'lsys.jsonld'), JSON.stringify(doc, null, 1) + '\n');
    return ['lsys.jsonld', `${graph.length} nodes`];
  },
};
