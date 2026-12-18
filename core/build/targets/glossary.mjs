// Glossary: every term the project uses, as a dictionary people can read (markdown) and tools can load (JSON).
// Generated from canonical only, never hand-written. See build/vocab.mjs for how entries are assembled.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { vocabulary } from '../vocab.mjs';

const STATUS = { active: '`active`', unverified: '**`unverified`** (hand estimate or judgement call, not from a source)',
  deprecated: '~~`deprecated`~~' };
const gap = u => (!u.drawnBy.length && !u.parameters.length ? 'defined, used nowhere'
  : !u.measured ? 'used, measured nowhere' : null);
const md = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const code = s => '`' + String(s).replace(/`/g, "'") + '`';
const anchor = e => e.id.replace(/\./g, '-');
const link = (id, label) => `[${label}](#${id.replace(/\./g, '-')})`;

function entryMd(e, F) {
  const L = [`### ${e.label}`, `<a id="${anchor(e)}"></a>`, ''];
  L.push(`${code(e.id)} · ${e.kind}` + (F.has('status') ? ` · status ${STATUS[e.status] ?? code(e.status)}` : ''), '');
  if (F.has('aliasOf') && e.aliasOf) L.push(`Our name for ${link(e.aliasOf.id, e.aliasOf.label)} (${code(e.sources[0]?.match)}).`, '');
  if (F.has('definition') && e.definition) L.push(`**Our definition:** ${md(e.definition)}`, '');
  if (F.has('sourceDefinition') && e.sourceDefinition) {
    const d = e.sourceDefinition;
    L.push(`**${d.system} definition** ([${d.id}](${d.iri})): "${md(d.text)}"` +
      ` (${d.licence ? `${d.system}, [${d.licence}](${d.licenceUrl})` : `${d.system}; licence: see source`})`, '');
  }
  if (F.has('aliases') && e.aliases.length) L.push('**Aliases:** ' + e.aliases.map(a =>
    `${link(a.id, a.label)} (${code(a.match)}${a.status !== 'active' ? ', ' + a.status : ''})`).join(', '), '');
  if (F.has('sources')) L.push('**Sources:** ' + (e.sources.length ? e.sources.map(s =>
    `[${s.id}](${s.iri}) ${code(s.match)}, ${s.system} ${s.version ?? 'version unknown'}`).join('; ') : 'none'), '');
  const p = e.provenance;
  if (F.has('provenance')) L.push(`**Provenance:** issued by ${p.iss}, ${p.iat}; retrieved ${p.retrieved ?? 'unknown or hand-authored'}`, '');
  const u = e.usedBy;
  const used = [];
  if (u.symbol) used.push(`grammar symbol ${code(u.symbol)}` + (u.drawnBy.length ? `, drawn by ${u.drawnBy.map(t => `*${t}*`).join(', ')}` : ', in no grammar'));
  if (u.parameters.length) used.push('parameters ' + u.parameters.map(q =>
    `${code(q.id)} (${q.measured ? 'measured' : q.status})`).join(', '));
  const g = gap(u);
  if (F.has('usedBy')) L.push(`**Used by:** ${used.join('; ') || 'nothing'}${g ? ` · ⚠️ **${g}**` : ''}`, '');
  if (F.has('notes')) for (const n of e.notes) L.push(`> **Note:** ${md(n)}`, '');
  return L.join('\n');
}

export default {
  id: 'glossary',
  audience: 'People reading the project vocabulary (GitHub renders the markdown); tools that want terms as JSON',
  formats: ['glossary.md (dictionary of every term, with gap map)', 'glossary.json (the same entries as data)'],
  run({ records, byId, ofKind, manifest, out }) {
    // The view (sources/views/glossary.json, #182) says which fields and sections this output carries; the target adds the format.
    const view = byId.get('view.glossary').context, F = new Set(view.fields);
    const entries = vocabulary({ records, byId, ofKind, manifest }).filter(e => view.kinds.includes(e.kind));
    const terms = entries.filter(e => e.kind !== 'alias');
    const head = [
      '# lsys-tokens glossary', '',
      `Generated from \`canonical/\` (schema ${manifest.schemaVersion}) by the \`glossary\` target. Do not edit; change the sources and rebuild.`, '',
      `${terms.length} terms and ${entries.length - terms.length} alias${entries.length - terms.length === 1 ? "" : "es"}. Status \`unverified\` means a hand estimate or judgement call; ` +
      '`active` means taken from a public source or measured. Quoted source definitions keep their ontology\'s wording and licence.', '',
      ...(view.sections.includes('gap-map') ? ['## Gap map', '',
      'Where each term is used. ⚠️ marks a term defined but used nowhere, or used but measured nowhere.', '',
      '| Term | Kind | Status | Symbol | Plants | Parameters | Measured |', '|---|---|---|---|---|---|---|',
      ...terms.map(e => {
        const u = e.usedBy, g = gap(u);
        return `| ${link(e.id, e.label)}${g ? ' ⚠️' : ''} | ${e.kind} | ${e.status} | ${u.symbol ? code(u.symbol) : ''} | ` +
          `${u.plants.map(t => `*${md(t)}*`).join(', ')} | ${u.parameters.length} | ${u.measured ? 'yes' : g ? g : 'no'} |`;
      }),
      ''] : []), '## Terms', '',
    ];
    writeFileSync(join(out, 'glossary.md'), [...head, entries.map(e => entryMd(e, F)).join('\n')].join('\n').trimEnd() + '\n');
    writeFileSync(join(out, 'glossary.json'), JSON.stringify({ schemaVersion: manifest.schemaVersion, entries }, null, 1) + '\n');
    const gaps = terms.filter(e => gap(e.usedBy)).length;
    return ['glossary.md', 'glossary.json', `${entries.length} entries`, `${gaps} gaps`];
  },
};
