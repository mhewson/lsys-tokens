// Part pages (#183, docs/PART-FIRST.md 3): one markdown page per part with the sections anatomy, properties, geometry,
// behaviour, tokens, uncertainty, examples and history. Read only from canonical; every value is printed with its
// status and provenance (decision 0040); every relationship is a link to another page or an id, so a graph can be
// generated from the same records (#188). Deterministic, never hand-edited.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { refId } from '../lib.mjs';

const md = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const code = s => '`' + String(s).replace(/`/g, "'") + '`';
const table = (head, rows) => rows.length ? ['| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|', ...rows.map(r => '| ' + r.map(md).join(' | ') + ' |')].join('\n') : '_none_';
const pageOf = id => id.replace(/^part\./, '') + '.md';
const prov = r => `${r.provenance.iss}, ${r.provenance.iat}`;

export default {
  id: 'parts',
  audience: 'Botanists, modellers, reviewers: what a part is and what rests on a guess (`npm run dev` renders it)',
  formats: ['<part>.md, one page per part (eight sections)', 'README.md (index)'],
  run({ ofKind, byId, manifest, out }) {
    const parts = ofKind('part'), slots = ofKind('slot'), plants = ofKind('plant'), examples = ofKind('example'), bindings = ofKind('binding');
    const label = id => byId.get(refId(id) ?? id)?.label ?? refId(id) ?? id;
    const link = id => { const i = refId(id) ?? id; return byId.get(i)?.kind === 'part' ? `[${label(i)}](${pageOf(i)})` : code(i); };
    const state = v => { const i = refId(v); return i ? `${label(i)} (${code(i)})` : String(v); };
    const unitOf = (t, p) => t.context.unit ?? p?.unit ?? '';
    const shown = (t, p) => `${typeof t.value === 'string' ? state(t.value) : t.value}${unitOf(t, p) ? ' ' + unitOf(t, p) : ''}`;
    const basis = t => t.status === 'active' ? 'measured' : (t.context.n ?? 0) > 0 ? 'provisional' : 'hand-set';
    const head = ['Generated from `canonical/` (schema ' + manifest.schemaVersion + ', data ' + manifest.dataVersion + ') by the `parts` target. Do not edit; change `sources/parts/` and rebuild.'];

    for (const part of parts) {
      const c = part.context, pid = part.id, props = c.props ?? {};
      const myPlants = plants.filter(pl => pl.context.parts.map(refId).includes(pid));
      const fills = myPlants.flatMap(pl => pl.context.fills.filter(f => refId(f.part) === pid).map(f => ({ pl, f, t: byId.get(refId(f.token)) })));
      const mySlots = slots.filter(s => refId(s.context.part) === pid), usedIn = slots.filter(s => s.context.accepts.map(refId).includes(pid));
      const L = [`# ${part.label} (${code(pid)})`, '', ...head, '', `> ${part.definition}`, '',
        `Part version ${code(c.partVersion)} · role ${c.role} · status **${part.status}** (hand-mapped: ${prov(part)}).`, ''];

      L.push('## Anatomy', '');
      const src = part.sources[0];
      L.push(src ? `**Ontology:** ${code(src.id)} ${src.label} ([${src.system}](${src.iri})), match ${code(src.match)}${c.alias ? `; our name for it: "${c.alias}"` : ''}.` : '**Ontology:** no term maps to this part.', '');
      if (c.ontologyNote) L.push(`> ${c.ontologyNote}`, '');
      const inc = c.includes;
      if (inc) L.push(`**Includes:** required ${inc.required.map(link).join(', ') || 'none'}; optional ${inc.optional.map(link).join(', ') || 'none'}; excluded on purpose ${inc.excluded.map(link).join(', ') || 'none'}.`, ...(c.excludedNote ? [`> ${c.excludedNote}`] : []), '');
      L.push('**Slots:**', '', table(['Slot', 'Accepts', 'Min', 'Max', 'Arrangement'], mySlots.map(s => [code(s.id), s.context.accepts.map(link).join(', '), s.context.min, s.context.max ?? 'no limit',
        typeof s.context.arrangement === 'object' ? Object.values(s.context.arrangement).map(v => state(v)).join(', ') : (s.context.arrangement ?? '')])), '');
      L.push(`**Used in:** ${usedIn.map(s => `${link(s.context.part)} (${code(s.id)})`).join(', ') || 'no slot accepts this part'}.`, '');

      L.push('## Properties', '', 'What a plant may set. A property takes a shared quality; the value comes from the plant, never from the part.', '',
        table(['Prop', 'Quality', 'Type', 'Unit', 'Range / enum', 'Default', 'Meaning'], Object.entries(props).map(([k, p]) => [k, p.quality ? code(refId(p.quality)) : '_none_', p.type, p.unit ?? '',
          p.enum ? p.enum.map(e => label(e)).join(', ') : [p.minimum != null ? `min ${p.minimum}` : '', p.maximum != null ? `max ${p.maximum}` : ''].filter(Boolean).join(', '),
          p.default != null ? state(p.default) : '', p.meaning ?? ''])), '');

      L.push('## Geometry', '', 'How each plant draws this part: the grammar module (from the binding) and the angle, ratio and count values that shape it, with the turn symbols that use them.', '');
      const geo = myPlants.flatMap(pl => {
        const b = bindings.flatMap(x => x.context.plants).find(x => refId(x.plant) === pl.id);
        const symOf = id => b?.symbols.find(s => refId(s.part) === id)?.symbol;
        const own = symOf(pid), subs = (c.includes?.required ?? []).map(refId).filter(symOf).map(i => `${code(symOf(i))} (${label(i)})`);
        const draws = own ? code(own) : subs.length ? 'by its sub-parts: ' + subs.join(', ') : 'no module of its own';
        const turns = b ? Object.entries(byId.get(refId(b.turns))?.value ?? {}) : [];
        const rows = [];
        for (const { f, t, pl: p2 } of fills.filter(x => x.pl === pl && ['deg', 'ratio', 'count'].includes(props[x.f.prop]?.unit ?? x.t?.context.unit))) {
          const using = turns.filter(([, v]) => refId(v.angle) === t.id).map(([k, v]) => `${code(k)} (${v.sign > 0 ? '+' : '-'})`).join(' ');
          rows.push([pl.label, draws, f.prop, `${shown(t, props[f.prop])}`, using || 'not a turn', t.status, prov(t)]);
        }
        return rows.length ? rows : [[pl.label, draws, '', '', '', '', '']];
      });
      L.push(table(['Plant', 'Drawn as', 'Geometric prop', 'Value', 'Turn symbols', 'Status', 'Provenance'], geo), '');

      L.push('## Behaviour', '', 'Variants switch slots on or off by a prop configuration; a slot may repeat or fan.', '');
      L.push(table(['When', 'Slot', 'Then', 'Note'], (c.variants ?? []).flatMap(v => Object.entries(v.set).map(([s, how]) => [Object.entries(v.configuration).map(([k, x]) => `${k} = ${label(x)}`).join(', '), code(s), how, v.note ?? '']))), '');
      for (const s of mySlots) if (s.context.repeat || s.context.nullable) L.push(`- ${code(s.id)}: ${[s.context.repeat ? `repeats by prop ${code(s.context.repeat)}` : '', s.context.nullable ? 'may be empty' : ''].filter(Boolean).join(', ')}.`);
      L.push('');

      L.push('## Tokens', '', 'Every token a plant uses to fill a prop of this part: the value, its status and where it came from.', '',
        table(['Plant', 'Prop', 'Token', 'Value', 'Status', 'Provenance'], fills.map(({ pl, f, t }) => [pl.label, f.prop, code(t.id), shown(t, props[f.prop]), t.status, prov(t)])), '');
      const free = Object.entries(props).filter(([k]) => !fills.some(x => x.f.prop === k) && !(c.props[k].required));
      if (free.length) L.push(`Props filled by no plant (default applies): ${free.map(([k]) => code(k)).join(', ')}.`, '');

      L.push('## Uncertainty', '', 'How well founded each filled value is. `hand-set` means an unverified estimate with no measurement behind it; spread is the half interquartile range of per-image medians once there are 5 images (decision 0025).', '',
        table(['Plant', 'Prop', 'Basis', 'n', 'Median', 'Spread (IQR)', 'Range'], fills.map(({ pl, f, t }) => { const x = t.context, b = basis(t);
          return [pl.label, f.prop, b, x.n ?? 0, shown(t, props[f.prop]), x.iqr != null ? `${x.iqr} ${t.context.unit ?? ''}` : 'none', x.min != null ? `${x.min} to ${x.max}` : 'none']; })), '');
      const noq = Object.entries(props).filter(([, p]) => !p.quality).map(([k]) => code(k));
      if (noq.length) L.push(`Props with no quality (a gap in the contract): ${noq.join(', ')}.`, '');

      L.push('## Examples', '');
      const ex = examples.filter(e => refId(e.context.part) === pid);
      L.push(table(['Example', 'Kind', 'Plant', 'Seed', 'Chooses', 'Status', 'Provenance'], ex.map(e => [code(e.id), e.context.exampleKind, e.context.plant ? label(e.context.plant) : 'none', e.context.seed ?? '',
        [...Object.entries(e.context.configuration ?? {}).map(([k, v]) => `${k} = ${label(v)}`), ...e.context.slotContent.map(s => `${code(refId(s.slot))} ← ${s.content === 'plant-default' ? 'plant default' : link(s.content)}`)].join('; '), e.status, prov(e)])), '');
      for (const e of ex) L.push(`- ${code(e.id)}: ${e.definition}`);
      L.push('');

      L.push('## History', '', `Part version ${code(c.partVersion)}, authored ${prov(part)}, status ${part.status}. The part carries only its version here: what changed between versions is in [docs/CHANGELOG.md](../../../docs/CHANGELOG.md) and [docs/DECISIONS.md](../../../docs/DECISIONS.md), which targets do not read (they read canonical only).`, '');
      L.push('---', `Relationships on this page, as ids: includes ${(inc ? [...inc.required, ...inc.optional] : []).map(refId).join(', ') || 'none'}; slots ${mySlots.map(s => s.id).join(', ') || 'none'}; used in ${usedIn.map(s => s.id).join(', ') || 'none'}; plants ${myPlants.map(p => p.id).join(', ') || 'none'}.`);
      writeFileSync(join(out, pageOf(pid)), L.join('\n') + '\n');
    }
    const idx = ['# Part pages', '', ...head, '',
      table(['Part', 'Role', 'Ontology', 'Version', 'Plants', 'Examples', 'Status'], parts.map(p => [link(p.id), p.context.role, p.sources[0] ? `${p.sources[0].id} (${p.sources[0].match})` : 'none', p.context.partVersion,
        plants.filter(pl => pl.context.parts.map(refId).includes(p.id)).map(pl => pl.label).join(', ') || 'none', examples.filter(e => refId(e.context.part) === p.id).length, p.status])), ''];
    writeFileSync(join(out, 'README.md'), idx.join('\n'));
    return [`${parts.length} part pages`, 'README.md'];
  },
};
