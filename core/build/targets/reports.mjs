// Catalog reports (#182, docs/PART-FIRST.md 7): whole-catalog questions answered by querying parts, plants, examples and
// parameters. Deterministic, regenerated, no values of their own: each row points at records. reports.md is the readable
// form, one JSON file per report is the data.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { refId } from '../lib.mjs';

const md = s => String(s).replace(/\|/g, '\\|');
const table = (head, rows) => rows.length ? ['| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|',
  ...rows.map(r => '| ' + r.map(md).join(' | ') + ' |')].join('\n') : '_none_';
const NUM = new Set(['number', 'integer']);

export default {
  id: 'reports',
  audience: 'Reviewers of the catalog (design-systems leads, plant modellers): what is used, what rests on a hand estimate, what has no example',
  formats: ['reports.md (five reports, readable)', '<report>.json (the same rows as data)'],
  run({ ofKind, byId, out }) {
    const parts = ofKind('part'), plants = ofKind('plant'), examples = ofKind('example'), params = ofKind('parameter');
    const props = parts.flatMap(p => Object.entries(p.context.props ?? {}).map(([name, d]) => ({ part: p.id, name, ...d })));

    // 1. quality usage: which parts (props) and parameters use each quality
    const quality = ofKind('quality').map(q => ({
      quality: q.id,
      props: props.filter(p => refId(p.quality) === q.id).map(p => `${p.part}.${p.name}`),
      parameters: params.filter(r => refId(r.context.quality) === q.id).map(r => r.id).sort(),
    }));
    const usage = { rows: quality, unusedByParts: quality.filter(r => !r.props.length).map(r => r.quality),
      unusedAnywhere: quality.filter(r => !r.props.length && !r.parameters.length).map(r => r.quality) };

    // 2. status by part: for each plant, what fills each prop of each selected part and how far it can be trusted
    const status = plants.flatMap(pl => pl.context.parts.map(refId).filter(id => byId.get(id)).flatMap(pid => {
      const fills = new Map(pl.context.fills.filter(f => refId(f.part) === pid).map(f => [f.prop, byId.get(refId(f.token))]));
      return Object.entries(byId.get(pid).context.props ?? {}).map(([name, d]) => {
        const t = fills.get(name);
        return { plant: pl.id, part: pid, prop: name, source: t ? t.id : 'default', status: t ? t.status : 'default',
          basis: !t ? 'default' : t.status === 'active' ? 'measured' : (t.context.n ?? 0) > 0 ? 'provisional' : 'hand-set', quality: refId(d.quality) };
      });
    }));
    const byPart = {};
    for (const r of status) { const k = `${r.plant} / ${r.part}`; (byPart[k] ??= { unverified: 0, active: 0, default: 0 })[r.status]++; }

    // 3. props with no quality, and numbers a part cannot type: parameters of a plant's taxon no prop is filled by
    const noQuality = props.filter(p => !p.quality).map(p => `${p.part}.${p.name}`);
    const untyped = plants.flatMap(pl => {
      const filled = new Set(pl.context.fills.map(f => refId(f.token)));
      return params.filter(r => r.context.taxon === pl.context.taxon && NUM.has(r.type) && !r.context.quality && !filled.has(r.id))
        .map(r => ({ plant: pl.id, parameter: r.id, status: r.status })).sort((a, b) => a.parameter.localeCompare(b.parameter));
    });

    // 4. examples per part
    const perPart = parts.map(p => ({ part: p.id, examples: examples.filter(e => refId(e.context.part) === p.id).map(e => e.id),
      kinds: [...new Set(examples.filter(e => refId(e.context.part) === p.id).map(e => e.context.exampleKind))] }));

    // 5. variants coverage: each state a state prop can take, with the variant that switches on it and the examples that choose it
    const coverage = props.filter(p => p.type === 'state').flatMap(p => p.enum.map(refId).map(s => {
      const part = byId.get(p.part);
      const variant = (part.context.variants ?? []).some(v => refId(v.configuration[p.name]) === s);
      const ex = examples.filter(e => refId(e.context.part) === p.part && refId(e.context.configuration?.[p.name]) === s).map(e => e.id);
      return { part: p.part, prop: p.name, state: s, variant, examples: ex, gap: !ex.length ? (variant ? 'variant, no example' : 'no variant, no example') : null };
    }));

    const R = { 'quality-usage': usage, 'status-by-part': { rows: status, counts: byPart }, 'props-without-quality': { props: noQuality, numbersNoPartCanType: untyped },
      'examples-per-part': { rows: perPart, partsWithNone: perPart.filter(r => !r.examples.length).map(r => r.part) }, 'variants-coverage': { rows: coverage, gaps: coverage.filter(r => r.gap).length } };
    for (const [k, v] of Object.entries(R)) writeFileSync(join(out, k + '.json'), JSON.stringify(v, null, 1) + '\n');

    const L = ['# Catalog reports', '', 'Generated from `canonical/` by the `reports` target. Do not edit. Each report answers one question of `docs/PART-FIRST.md` section 7.', '',
      '## Quality usage', 'Which parts and parameters use each quality.', '',
      table(['Quality', 'Part props', 'Parameters'], quality.map(r => [r.quality, r.props.join(', ') || '(none)', String(r.parameters.length)])), '',
      `Used by no part prop: ${usage.unusedByParts.join(', ') || 'none'}. Used by nothing at all: ${usage.unusedAnywhere.join(', ') || 'none'}.`, '',
      '## Status by part', 'What each prop of each part rests on, per plant. `hand-set` is an unverified value with no measurement behind it.', '',
      table(['Plant', 'Part', 'Prop', 'Filled by', 'Basis'], status.map(r => [r.plant, r.part, r.prop, r.source, r.basis])), '',
      '## Props with no quality, and numbers no part can type', `Part props with no quality: ${noQuality.join(', ') || 'none'}.`, '',
      table(['Plant', 'Parameter (a number no part prop takes)', 'Status'], untyped.map(r => [r.plant, r.parameter, r.status])), '',
      '## Examples per part', '', table(['Part', 'Examples', 'Kinds'], perPart.map(r => [r.part, String(r.examples.length), r.kinds.join(', ')])), '',
      '## Variants coverage', 'Each state a state prop can take: is there a variant that switches on it, and an example that chooses it?', '',
      table(['Part', 'Prop', 'State', 'Variant', 'Examples', 'Gap'], coverage.map(r => [r.part, r.prop, r.state, r.variant ? 'yes' : 'no', String(r.examples.length), r.gap ?? ''])), ''];
    writeFileSync(join(out, 'reports.md'), L.join('\n'));
    return ['reports.md', `${Object.keys(R).length} reports`, `${coverage.filter(r => r.gap).length} variant gaps`];
  },
};
