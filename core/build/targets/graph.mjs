// Relationship graph (#188): every record as a node, every explicit `{id}` reference as an edge, plus the layers the
// project is built in and a set of groupings of the parts. Built only from canonical/, so the picture can never claim
// a link the data does not hold. The page that draws it is scripts/explorer/ (npm run dev, /explore/).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { refId } from '../lib.mjs';

// Layers, top (what a person sees) to bottom (what the data stands on). `kinds` says which record kinds sit in each.
// `driver` has no record kind yet (docs/DRIVERS.md, decision 0068): it is listed so that the gap is on the page.
const LAYERS = [
  { id: 'driver', title: 'Drivers', kinds: [], gap: true,
    note: 'What pushes a plant to grow one way or another: climate, soil, nutrients, pests, fungi, competition, life stage. No `driver` record kind exists yet (proposed in decision 0068, docs/DRIVERS.md); 27 `environment` records (climate and soil pH at 42 occurrences) are the nearest thing and sit in the evidence layer.',
    planned: ['climate (#147)', 'soil (#148)', 'nutrients (#149)', 'pests, fungi and soil biota (#150)', 'competition (#151)', 'life stage (#152)', 'whole-system scope (#161)'] },
  { id: 'plant', title: 'Plants', kinds: ['plant', 'taxon', 'binding'], note: 'A plant says which parts it uses and which token fills each part prop.' },
  { id: 'part', title: 'Parts', kinds: ['part', 'slot', 'example'], note: 'Reusable pieces: a part has props, slots that hold other parts, and examples.' },
  { id: 'token', title: 'Tokens', kinds: ['parameter', 'prediction'], note: 'Named values (angles, counts, ratios, descriptors, grammar pieces) that fill part props.' },
  { id: 'primitive', title: 'Vocabulary', kinds: ['structure', 'quality', 'state', 'alias'], note: 'What a thing is (structure), what is said about it (quality), and the values a quality can take (state). Mapped to public ontologies where one exists.' },
  { id: 'evidence', title: 'Evidence', kinds: ['measurement', 'environment', 'occurrence'], note: 'Measurements taken from specimen images, and the climate and soil values read at their locations.' },
];
const SUPPORT = ['field', 'view']; // drawn nowhere: Darwin Core column definitions and output selectors

// How a value was obtained, in one word (the colour on the page). Derived from fields already stored.
function basis(r) {
  const c = r.context ?? {}, n = c.n ?? 0;
  switch (r.kind) {
    case 'measurement': return 'measured';
    case 'environment': return 'layer-estimate';
    case 'prediction': return 'predicted';
    case 'parameter': return r.status === 'active' ? 'measured' : n > 0 ? 'provisional' : 'hand-set';
    default: return r.status === 'active' ? 'public-source' : 'hand-set';
  }
}

const scalar = v => (['number', 'boolean'].includes(typeof v) ? v : typeof v === 'string' && v.length <= 24 ? v : undefined);

// Relation names for the reference paths that occur in canonical (index-free path -> name). Unlisted paths keep their path.
const RENAME = { 'includes.required': 'includes (required)', 'includes.optional': 'includes (optional)', accepts: 'accepts', part: 'of',
  quality: 'is about', structure: 'is a kind of', taxon: 'of taxon', measurements: 'measured from', parameter: 'concerns', occurrence: 'taken at',
  value: 'takes state', root: 'root part', parts: 'uses part', claims: 'claims', 'context.quality': 'is about' };

// A reference with no name of its own is named by what it points at (examples, rule tables, arrangements).
const FALLBACK = { state: 'takes state', parameter: 'uses token', slot: 'uses slot', part: 'uses part', plant: 'for plant' };

export default {
  id: 'graph',
  audience: 'People learning the data by looking (`npm run dev`, /explore/); any graph tool',
  formats: ['graph.json: layers, nodes (kind, status, how the value was obtained), edges, groupings of the parts (#188)'],
  run({ records, byId, out }) {
    const layerOf = Object.fromEntries(LAYERS.flatMap(l => l.kinds.map(k => [k, l.id])));
    const nodes = records.filter(r => !SUPPORT.includes(r.kind)).map(r => {
      const c = r.context ?? {};
      const n = { id: r.id, kind: r.kind, layer: layerOf[r.kind], label: r.label, status: r.status, basis: basis(r) };
      if (scalar(r.value) !== undefined) n.value = scalar(r.value);
      if (r.kind === 'parameter') { if (c.n !== undefined) n.n = c.n; if (c.unit) n.unit = c.unit; }
      if (r.kind === 'part') { n.role = c.role; n.props = Object.entries(c.props ?? {}).map(([name, p]) => ({ name, quality: refId(p.quality) ?? undefined, unit: p.unit, type: p.type })); }
      if (r.kind === 'environment') n.variable = c.variable;
      return n;
    }).sort((a, b) => a.id.localeCompare(b.id));
    const ids = new Set(nodes.map(n => n.id));

    const edges = [];
    const add = (from, to, relation, extra = {}) => {
      if (!byId.has(to)) throw new Error(`graph: ${from} refers to ${to}, which is not a record`);
      if (ids.has(to)) edges.push({ from, to, relation, ...extra });
    };
    const walk = (from, v, path) => {
      const id = refId(v);
      if (id) {
        const k = path.join('.');
        const fk = byId.get(from)?.kind;
        const rel = fk === 'environment' && path.at(-1) === 'measurements' ? 'read where measured' : fk === 'measurement' && path.at(-1) === 'parameter' ? 'measures token'
          : fk === 'prediction' && path.at(-1) === 'parameter' ? 'predicts token' : path.includes('enum') ? 'allows state' : path.at(-1) === 'default' ? 'default state' : path[0] === 'variants' ? 'variant switches on'
          : RENAME[k] ?? RENAME[path.at(-1)] ?? FALLBACK[byId.get(id)?.kind] ?? k;
        return add(from, id, rel, path[0] === 'props' ? { prop: path[1] } : {});
      }
      if (Array.isArray(v)) v.forEach(x => walk(from, x, path));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(from, x, [...path, k]);
    };
    for (const r of records.filter(r => ids.has(r.id))) {
      const c = r.context ?? {};
      if (r.kind === 'plant') {
        for (const f of c.fills ?? []) {
          add(refId(f.token), refId(f.part), 'fills', { prop: f.prop, plant: r.id });
          add(r.id, refId(f.token), 'supplies token', { prop: f.prop, part: refId(f.part) });
        }
        walk(r.id, { taxon: c.taxon, root: c.root, parts: c.parts, claims: c.claims }, []);
      } else if (r.kind === 'binding') {
        for (const p of c.plants ?? []) for (const s of p.symbols) add(refId(p.plant), refId(s.part), 'draws part as', { symbol: s.symbol });
      } else walk(r.id, { ...c, ...(r.kind === 'alias' ? { value: r.value } : {}) }, []);
      if (r.kind === 'parameter') walk(r.id, { value: r.value }, []);
    }
    // a reference in a part's props reads "is about" for a quality; keep the prop name, which says which
    edges.sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to) || a.relation.localeCompare(b.relation) || (a.prop ?? '').localeCompare(b.prop ?? ''));

    // ---- groupings of the parts: the same parts, sorted by a different question each time ----
    const parts = records.filter(r => r.kind === 'part').sort((a, b) => a.id.localeCompare(b.id));
    const edgesFrom = (f, rel) => edges.filter(e => e.from === f && e.relation === rel);
    const label = id => byId.get(id)?.label ?? id;
    // containment: part -> parts it can hold, through `includes` or through a slot that accepts them
    const holds = p => [...edgesFrom(p.id, 'includes (required)'), ...edgesFrom(p.id, 'includes (optional)'),
      ...edges.filter(e => e.relation === 'of' && e.to === p.id && byId.get(e.from)?.kind === 'slot').flatMap(e => edgesFrom(e.from, 'accepts'))].map(e => e.to);
    const parent = new Map();
    for (const p of parts) for (const t of holds(p)) if (!parent.has(t)) parent.set(t, p.id);
    const depth = id => { let d = 0; while (parent.has(id)) { id = parent.get(id); d++; } return d; };
    const usedBy = id => edges.filter(e => e.relation === 'uses part' && e.to === id).map(e => label(e.from));
    const filledBy = id => edges.filter(e => e.relation === 'fills' && e.to === id).map(e => byId.get(e.from));
    const mk = (id, title, question, caveat, groupsOf) => {
      const groups = new Map();
      for (const p of parts) for (const g of groupsOf(p)) { if (!groups.has(g)) groups.set(g, []); groups.get(g).push(p.id); }
      return { id, title, question, caveat, groups: [...groups].sort((a, b) => String(a[0]).localeCompare(String(b[0]))).map(([g, members]) => ({ label: g, members })) };
    };
    const groupings = [
      mk('depth', 'Nesting depth', 'How far down the whole is it?', 'Depth is counted from the part that nothing else holds, through `includes` and slots.', p => [`depth ${depth(p.id)}`]),
      mk('role', 'Role in the model', 'Is it an assembly, an organ or an axis?', 'The role is the repo\'s own label (part.context.role), not a botanical term.', p => [p.context.role]),
      mk('botanist', 'Botanist\'s term (Plant Ontology)', 'Which standard plant term is it a kind of?', 'Only the term each part is mapped to is held. The ontology\'s own is-a tree (organ, leaf, ...) is not in canonical, so parts cannot yet be grouped by a broader botanical class.', p => [refId(p.context.structure) ? label(refId(p.context.structure)) : 'no ontology term yet (gap)']),
      mk('describes', 'What it describes', 'Which qualities (angle, arrangement, depth...) do its props state?', 'A part can describe several qualities, so it can appear in several groups: those are the crossovers.', p => { const q = [...new Set(Object.values(p.context.props ?? {}).map(x => refId(x.quality)).filter(Boolean))].map(label); return q.length ? q : ['no quality-typed prop']; }),
      mk('plant', 'Plants that use it', 'Which plants draw this part?', 'Only the sword fern uses parts so far; bracken and Douglas fir use none (#186).', p => { const u = usedBy(p.id); return u.length ? u : ['used by no plant']; }),
      mk('evidence', 'What its props rest on', 'Is any prop filled by a measured token?', 'A part is "measured" here only if a token filling one of its props is itself measured (n >= 5 images). The part itself is never measured.', p => { const f = filledBy(p.id); return [f.some(t => t.status === 'active') ? 'has a measured prop' : f.length ? 'only hand-set props filled' : 'no prop filled by any token']; }),
    ];

    const counts = Object.fromEntries(LAYERS.map(l => [l.id, nodes.filter(n => n.layer === l.id).length]));
    const layers = LAYERS.map(({ kinds, ...l }) => ({ ...l, kinds, count: counts[l.id] }));
    const graph = { layers, nodes, edges, groupings, omitted: SUPPORT.map(k => ({ kind: k, count: records.filter(r => r.kind === k).length })) };
    writeFileSync(join(out, 'graph.json'), JSON.stringify(graph, null, 1) + '\n');
    return ['graph.json'];
  },
};
