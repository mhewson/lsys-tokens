// Linked data: JSON-LD using SKOS for vocabulary mappings and Darwin Core for taxa/occurrences.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { refId } from '../lib.mjs';

const BASE = 'https://github.com/mhewson/lsys-tokens#';

export default {
  id: 'linked-data',
  audience: 'Ontology and semantic-web tools (Protégé, rdflib, Apache Jena, any JSON-LD/RDF reader)',
  formats: ['lsys.jsonld (JSON-LD 1.1; SKOS + Darwin Core + PROV)'],
  run({ records, out, manifest }) {
    const id = rid => ({ '@id': 'lsys:' + rid });
    const common = r => ({ 'lsys:status': r.status, 'prov:wasAttributedTo': r.provenance.iss,
      'lsys:issued': r.provenance.iat });
    const graph = [{ '@id': 'lsys:scheme', '@type': 'skos:ConceptScheme', 'skos:prefLabel': 'lsys-tokens plant structures',
      'lsys:schemaVersion': manifest.schemaVersion }];
    for (const r of records) {
      const src = r.sources[0]?.iri;
      if (r.kind === 'structure') graph.push({ ...id(r.id), '@type': 'skos:Concept', 'skos:inScheme': id('scheme'),
        'skos:prefLabel': r.label, 'skos:definition': r.definition, 'skos:exactMatch': { '@id': src },
        'lsys:lsystemSymbol': r.context.lsystemSymbol, ...common(r) });
      else if (r.kind === 'alias') graph.push({ ...id(r.id), '@type': 'skos:Concept', 'skos:inScheme': id('scheme'),
        'skos:prefLabel': r.label, 'skos:scopeNote': r.definition, [r.context.match]: { '@id': src },
        'lsys:aliasOf': id(refId(r.value)), ...common(r) });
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
      rdfs: 'http://www.w3.org/2000/01/rdf-schema#' }, '@graph': graph };
    writeFileSync(join(out, 'lsys.jsonld'), JSON.stringify(doc, null, 1) + '\n');
    return ['lsys.jsonld', `${graph.length} nodes`];
  },
};
