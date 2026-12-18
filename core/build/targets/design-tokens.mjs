// Design tokens (DTCG JSON) via Style Dictionary.
// DTCG is platform-neutral; Style Dictionary is the transform engine, so a consumer who needs
// another platform format (Android XML, Swift, CSS, Compose...) adds a platform here, nothing else.
import StyleDictionary from 'style-dictionary';
import { put, refId } from '../lib.mjs';

export default {
  id: 'design-tokens',
  audience: 'Design-system and token tooling (Style Dictionary, Tokens Studio, Terrazzo, any DTCG reader)',
  formats: ['tokens.dtcg.json (DTCG, references kept as {id})'],
  async run({ records, out }) {
    // canonical records -> DTCG token tree (occurrences are data, not tokens; measurements stay, so measured values' {references} resolve)
    const tokens = {};
    for (const r of records) {
      if (r.kind === 'occurrence' || r.kind === 'part' || r.kind === 'slot' || r.kind === 'plant' || r.kind === 'binding' || r.kind === 'example' || r.kind === 'view') continue; // parts, plants and bindings are layers 3 and 4, examples, views, or target-only: DTCG carries only primitives and semantics (docs/PART-FIRST.md section 1)
      const leaf = { $value: r.value, $description: (r.definition || '').slice(0, 300) };
      if (r.type === 'number') leaf.$type = 'number';
      leaf.$extensions = { 'org.lsys': { type: r.type, kind: r.kind, sources: r.sources,
        provenance: r.provenance, status: r.status,
        // occurrences are not tokens, so a reference to one is kept as its bare id (Style Dictionary would not resolve it)
        context: r.kind === 'environment' ? { ...r.context, occurrence: refId(r.context.occurrence) } : r.context } };
      // measured values point at the attribution their images' licences ask for (#48)
      if (r.kind === 'measurement' || r.context?.measurements) leaf.$extensions['org.lsys'].credits = '../credits/CREDITS.md';
      put(tokens, r.id.split('.'), leaf);
    }
    const sd = new StyleDictionary({
      tokens, usesDtcg: true, log: { verbosity: 'silent', warnings: 'disabled' },
      hooks: { formats: {
        // keep the original (unresolved) values so {references} survive, as DTCG intends
        'lsys/dtcg': ({ dictionary }) => {
          const tree = { $description: 'lsys-tokens design tokens, built from canonical/ by Style Dictionary. Data CC BY 4.0 (LICENSE-DATA.md); cite as in CITATION.cff' };
          for (const t of dictionary.allTokens) put(tree, t.path, t.original);
          return JSON.stringify(tree, null, 1) + '\n';
        } } },
      platforms: { dtcg: { buildPath: out + '/', files: [{ destination: 'tokens.dtcg.json', format: 'lsys/dtcg' }] } },
    });
    await sd.buildAllPlatforms();
    return ['tokens.dtcg.json'];
  },
};
