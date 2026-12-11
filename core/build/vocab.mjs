// The project vocabulary, assembled from canonical for the glossary and linked-data targets.
// A term is any record of a TERM_KIND. `quality` is listed ahead of its schema (#54 part 2):
// when quality records appear they join the glossary and the SKOS scheme with no change here.
import { refId } from './lib.mjs';

export const TERM_KINDS = ['structure', 'quality', 'alias'];

// Licence of each source ontology's text, for attribution when its definitions are quoted.
// Only systems whose licence is recorded here get one printed; others say "see source".
export const ONTOLOGY_LICENCE = {
  PO: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/', title: 'Plant Ontology (Planteome)' },
};

const refsIn = v => (v == null ? [] : typeof v === 'string' ? [refId(v)].filter(Boolean)
  : Array.isArray(v) ? v.flatMap(refsIn) : typeof v === 'object' ? Object.values(v).flatMap(refsIn) : []);
const byLabel = (a, b) => a.label.localeCompare(b.label, 'en') || a.id.localeCompare(b.id);
const SKOS_MATCHES = ['skos:exactMatch', 'skos:closeMatch', 'skos:broadMatch', 'skos:narrowMatch', 'skos:relatedMatch'];

/** One entry per term, sorted by label, each with what a reader needs to trust or question it. */
export function vocabulary({ records, byId, ofKind, manifest }) {
  const terms = records.filter(r => TERM_KINDS.includes(r.kind)).sort(byLabel);
  const version = system => manifest.sources[String(system).toLowerCase()]?.version ?? null;
  const taxonLabel = ref => byId.get(refId(ref))?.label ?? refId(ref);

  // Grammar text per taxon: which symbols each plant actually draws.
  const grammars = new Map();
  for (const p of ofKind('parameter')) {
    if (!/\.(axiom|rules)$/.test(p.id)) continue;
    const t = refId(p.context.taxon);
    const text = typeof p.value === 'string' ? p.value : Object.entries(p.value).map(([k, v]) => k + v).join(' ');
    grammars.set(t, (grammars.get(t) ?? '') + ' ' + text);
  }

  const usage = term => {
    // records outside the vocabulary that point at this term anywhere in their context
    const params = ofKind('parameter').filter(p => refsIn(p.context).includes(term.id))
      .map(p => ({ id: p.id, status: p.status, measured: (p.context.n ?? 0) > 0, taxon: taxonLabel(p.context.taxon) }));
    const sym = term.context.lsystemSymbol;
    const drawnBy = sym ? [...grammars].filter(([, g]) => g.includes(sym)).map(([t]) => byId.get(t)?.label ?? t).sort() : [];
    const plants = [...new Set([...drawnBy, ...params.map(p => p.taxon)])].sort();
    return { symbol: sym ?? null, drawnBy, parameters: params, plants,
      measured: params.some(p => p.measured) };
  };

  const entries = terms.map(r => {
    const target = r.kind === 'alias' ? byId.get(refId(r.value)) : null;
    // A structure's definition is the source ontology's own text (normalize copies it); an alias's is ours.
    const fromSource = r.kind !== 'alias' && r.type === 'ontology-term' && r.status === 'active';
    const defSource = fromSource ? r : target;
    const src = defSource?.sources[0];
    const lic = src && ONTOLOGY_LICENCE[src.system];
    const sourceDefinition = defSource?.definition
      ? { text: defSource.definition, system: src.system, id: src.id, iri: src.iri, licence: lic?.name ?? null,
          licenceUrl: lic?.url ?? null } : null;
    const match = r.kind === 'alias' ? r.context.match : r.context.match ?? 'skos:exactMatch';
    const aliases = r.kind === 'alias' ? [] : ofKind('alias').filter(a => refId(a.value) === r.id).sort(byLabel)
      .map(a => ({ id: a.id, label: a.label, match: a.context.match, status: a.status }));
    return {
      id: r.id, label: r.label, kind: r.kind,
      ...(target ? { aliasOf: { id: target.id, label: target.label } } : {}),
      definition: fromSource ? null : r.definition || null,
      sourceDefinition,
      sources: r.sources.map(s => ({ system: s.system, id: s.id, iri: s.iri, match, version: version(s.system) })),
      aliases,
      status: r.status,
      provenance: r.provenance,
      usedBy: usage(target ?? r),
      notes: [].concat(r.context.notes ?? r.context.note ?? []),
    };
  });
  for (const e of entries) if (!SKOS_MATCHES.includes(e.sources[0]?.match ?? 'skos:exactMatch'))
    throw new Error(`vocab: ${e.id} has unknown match type ${e.sources[0].match}`);
  return entries;
}
