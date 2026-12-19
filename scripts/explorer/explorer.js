// lsys-tokens explorer (#188): draws core/dist/graph/graph.json. Plain JS, no build step, no dependencies.
// Everything on the page comes from graph.json, except chains.json, which is labelled as illustration wherever it shows.
const [G, C] = await Promise.all([fetch('/explore/graph.json').then(r => r.json()), fetch('/explore/chains.json').then(r => r.json())]);
const N = new Map(G.nodes.map(n => [n.id, n]));
const out = new Map(), inn = new Map();
for (const e of G.edges) { (out.get(e.from) ?? out.set(e.from, []).get(e.from)).push(e); (inn.get(e.to) ?? inn.set(e.to, []).get(e.to)).push(e); }
const OUT = id => out.get(id) ?? [], IN = id => inn.get(id) ?? [];
const short = id => id.replace(/^lsystem\./, '');
const name = id => N.get(id)?.label ?? id;
const BASIS = { measured: 'measured (5 or more images)', provisional: 'provisional (some images, fewer than 5)', 'hand-set': 'hand-set, unverified (a placeholder where it is a number)',
  'public-source': 'from a public source', 'layer-estimate': 'grid-cell estimate from a dataset', predicted: 'model prediction (unverified)' };
const BADGE = { measured: 'measured', provisional: 'provisional', 'hand-set': 'hand-set', 'public-source': 'public', 'layer-estimate': 'grid cell', predicted: 'predicted' };

function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); }
  for (const k of kids.flat(Infinity)) if (k !== null && k !== undefined && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
import { renderCanvas } from '/explore/canvas.js';
const st = { tab: 'canvas', sel: null, open: new Set(), a: 'role', b: 'botanist' };
const view = document.getElementById('view'), panel = document.getElementById('panel');

// ---- legend and tabs ----
document.getElementById('legend').append(h('strong', {}, 'Colour = how the value was obtained: '),
  ...Object.entries(BASIS).map(([k, v]) => h('span', { class: 'key' }, h('span', { class: `sw b-${k}` }), v)),
  h('span', { class: 'key' }, h('span', { class: 'sw', style: 'border:2px dotted #b55' }), 'proposed, no record'));
const TABS = [['canvas', 'Canvas'], ['layers', 'Layers'], ['tree', 'Parts and props'], ['regroup', 'Regroup'], ['chains', 'Response chains'], ['gaps', 'Gaps']];
const tabs = document.getElementById('tabs');
function drawTabs() { tabs.replaceChildren(...TABS.map(([id, t]) => h('button', { 'aria-pressed': st.tab === id, onclick: () => { st.tab = id; render(); } }, t))); }

// ---- shared pieces ----
const chipClass = n => `chip b-${n.basis}`;
function chip(id, extra = '') {
  const n = N.get(id);
  return h('button', { class: `${chipClass(n)} ${extra}`, 'data-id': id, title: `${n.id}\n${BASIS[n.basis]}`, onclick: ev => { ev.stopPropagation(); select(id); } },
    short(n.kind === 'part' || n.kind === 'plant' ? n.label : n.id.replace(/^(structure|quality|state|occurrence|taxon)\./, '')),
    h('span', { class: 'badge' }, BADGE[n.basis]));
}
const val = n => (n.value !== undefined ? `${n.value}${n.unit ? ' ' + n.unit : ''}` : '');
function select(id) { st.sel = id; render(); }

// ---- the side panel: everything a record connects to, in words ----
function drawPanel() {
  const n = N.get(st.sel);
  if (!n) return panel.replaceChildren(h('p', { class: 'mute' }, 'Click any box to see what it connects to, in words.'));
  const line = (e, dir) => {
    const other = dir === 'out' ? e.to : e.from;
    const pre = dir === 'out' ? e.relation : { fills: 'filled by', 'supplies token': 'supplied by', 'uses part': 'used by', 'is about': 'a quality of', 'of taxon': 'is the taxon of', 'measured from': 'measured by', 'measures token': 'measured by',
      'taken at': 'location of', 'includes (required)': 'required by', 'includes (optional)': 'optional in', of: 'slot of', accepts: 'accepted in', 'is a kind of': 'has kinds', 'takes state': 'taken by', 'claims': 'claimed by' }[e.relation] ?? `${e.relation} (from)`;
    return h('li', {}, pre, e.prop ? ` [prop ${e.prop}]` : '', e.symbol ? ` [symbol ${e.symbol}]` : '', ' ', h('a', { href: '#', onclick: ev => { ev.preventDefault(); select(other); } }, short(name(other))), ' ', h('span', { class: 'mute' }, N.get(other) ? `(${N.get(other).kind})` : ''));
  };
  const group = (list, dir) => {
    const by = new Map(); for (const e of list) { const k = e.relation; (by.get(k) ?? by.set(k, []).get(k)).push(e); }
    return [...by.values()].flatMap(es => es.slice(0, 12).map(e => line(e, dir)).concat(es.length > 12 ? [h('li', { class: 'mute' }, `... and ${es.length - 12} more ${es[0].relation}`)] : []));
  };
  const o = group(OUT(n.id), 'out'), i = group(IN(n.id), 'in');
  panel.replaceChildren(h('h3', {}, n.label), h('div', { class: `chip b-${n.basis}`, style: 'display:inline-block;cursor:default' }, BASIS[n.basis]),
    h('p', {}, h('code', {}, n.id), h('br'), `${n.kind}, layer: ${n.layer}, status: ${n.status}`, val(n) ? h('br') : null, val(n) ? `value: ${val(n)}` : null, n.n !== undefined ? h('br') : null, n.n !== undefined ? `images behind it (n): ${n.n}` : null),
    o.length ? h('div', {}, h('strong', {}, 'It points at'), h('ul', {}, o)) : null, i.length ? h('div', {}, h('strong', {}, 'Pointed at by'), h('ul', {}, i)) : null,
    !o.length && !i.length ? h('p', { class: 'mute' }, 'Nothing links to or from this record.') : null);
}

// ---- 1. layers ----
function evidenceGroups() {
  const g = new Map(), put = (key, label, n) => { (g.get(key) ?? g.set(key, { key, label, ids: [] }).get(key)).ids.push(n.id); };
  for (const n of G.nodes.filter(n => n.layer === 'evidence')) {
    if (n.kind === 'measurement') { const t = OUT(n.id).find(e => e.relation === 'measures token')?.to; put('m:' + t, `measurements of ${short(t ?? 'no token')}`, n); }
    else if (n.kind === 'environment') put('e:' + n.variable, `environment: ${n.variable}`, n);
    else put('occ', 'occurrence records', n);
  }
  return [...g.values()].sort((a, b) => a.key.localeCompare(b.key));
}
function renderLayers() {
  const stage = h('div', { id: 'stage' });
  const reg = new Map(); // id -> element to attach lines to
  for (const L of G.layers) {
    const band = h('section', { class: `band ${L.gap ? 'gap' : ''}` }, h('h2', {}, `${L.title} `, h('span', { class: 'mute' }, L.gap ? '(gap: nothing recorded as a driver)' : `(${L.count})`)), h('p', {}, L.note.replace(/`/g, '')));
    const chips = h('div', { class: 'chips' });
    if (L.gap) for (const p of L.planned) chips.append(h('span', { class: 'chip proposed', title: 'Proposed in docs/DRIVERS.md; no record exists' }, p));
    else if (L.id === 'evidence') {
      for (const g of evidenceGroups()) {
        const open = st.open.has(g.key);
        const gel = h('button', { class: `chip ${open ? 'sel' : ''} b-${N.get(g.ids[0]).basis}`, onclick: () => { open ? st.open.delete(g.key) : st.open.add(g.key); render(); } }, `${open ? '▾' : '▸'} ${g.label} ×${g.ids.length}`);
        chips.append(gel); g.ids.forEach(id => reg.set(id, gel));
        if (open) for (const id of g.ids) { const c = chip(id); chips.append(c); reg.set(id, c); }
      }
    } else for (const n of G.nodes.filter(n => n.layer === L.id)) { const c = chip(n.id, n.id === st.sel ? 'sel' : ''); chips.append(c); reg.set(n.id, c); }
    band.append(chips); stage.append(band);
  }
  const rel = new Set(st.sel ? [...OUT(st.sel).map(e => e.to), ...IN(st.sel).map(e => e.from)] : []);
  view.replaceChildren(h('p', { class: 'mute' }, 'Top = what a person sees; bottom = what it stands on. Click a box: its links are drawn and its neighbours outlined in gold. Click a ▸ group to open it. Dashed grey = hand-set and unverified: nobody has measured it.'), stage);
  for (const [id, el] of reg) { if (id === st.sel) el.classList.add('sel'); else if (rel.has(id)) el.classList.add('rel'); else if (st.sel) el.classList.add('dim'); }
  if (st.sel) requestAnimationFrame(() => drawLines(stage, reg, rel));
}
function drawLines(stage, reg, rel) {
  const me = reg.get(st.sel); if (!me) return;
  const box = stage.getBoundingClientRect(), NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.id = 'lines'; svg.setAttribute('width', box.width); svg.setAttribute('height', box.height);
  const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; };
  const [x1, y1] = mid(me);
  for (const id of rel) {
    const el = reg.get(id); if (!el || el === me) continue;
    const [x2, y2] = mid(el), p = document.createElementNS(NS, 'path'), dy = (y2 - y1) / 2;
    p.setAttribute('d', `M${x1},${y1} C${x1},${y1 + dy} ${x2},${y2 - dy} ${x2},${y2}`); p.setAttribute('fill', 'none'); p.setAttribute('stroke', '#e2a400'); p.setAttribute('stroke-width', '1.5'); p.setAttribute('opacity', '.7');
    svg.append(p);
  }
  stage.append(svg);
}

// ---- 2. parts and props ----
const parts = G.nodes.filter(n => n.kind === 'part');
function children(pid) {
  const kids = new Map(), add = (id, via) => { if (!kids.has(id)) kids.set(id, via); };
  for (const e of OUT(pid)) if (e.relation.startsWith('includes')) add(e.to, e.relation.replace('includes ', 'includes ').replace('(', '').replace(')', ''));
  for (const s of IN(pid).filter(e => e.relation === 'of' && N.get(e.from)?.kind === 'slot')) for (const a of OUT(s.from).filter(e => e.relation === 'accepts')) add(a.to, `slot "${name(s.from)}"`);
  return kids;
}
const held = new Set(parts.flatMap(p => [...children(p.id).keys()]));
function partCard(p, via, seen = new Set()) {
  const term = OUT(p.id).find(e => e.relation === 'is a kind of')?.to;
  const rows = (p.props ?? []).map(pr => {
    const fills = IN(p.id).filter(e => e.relation === 'fills' && e.prop === pr.name);
    return h('tr', {}, h('td', {}, h('code', {}, pr.name)), h('td', {}, pr.quality ? short(name(pr.quality)) : h('span', { class: 'mute' }, 'no quality')), h('td', {}, pr.unit ?? ''),
      h('td', {}, fills.length ? fills.map(f => [chip(f.from), h('span', { class: 'mute' }, ` ${val(N.get(f.from))} in ${name(f.plant)} `)]) : h('span', { style: 'color:#833' }, 'no token fills this prop')));
  });
  const kids = children(p.id), card = h('div', { class: 'card' },
    h('h3', { style: 'margin:0' }, chip(p.id), via ? h('span', { class: 'mute' }, `  ${via}`) : ''),
    h('div', { class: 'mute' }, `role: ${p.role}; botanical term: `, term ? name(term) : h('span', { style: 'color:#833' }, 'none yet (gap)')),
    rows.length ? h('table', { class: 't' }, h('tr', {}, h('th', {}, 'prop'), h('th', {}, 'what it states'), h('th', {}, 'unit'), h('th', {}, 'filled by (token, value, plant)')), rows) : h('div', { style: 'color:#833' }, 'No props defined: nothing can be set on this part yet.'));
  if (kids.size) card.append(h('div', { class: 'tree' }, [...kids].map(([id, v]) => (seen.has(id) ? null : partCard(N.get(id), v, new Set([...seen, p.id]))))));
  return card;
}
function renderTree() {
  view.replaceChildren(h('p', { class: 'mute' }, 'Each part with its props. A prop is a slot a value can fill; the chip in its last column is the token that fills it, coloured by how that value was obtained. Parts nest inside the part that includes them or has a slot for them.'),
    h('div', { class: 'tree', style: 'margin-left:-1.4rem' }, parts.filter(p => !held.has(p.id)).map(p => partCard(p, ''))),
    h('h3', {}, 'Plants and what they import'), h('table', { class: 't' }, h('tr', {}, h('th', {}, 'plant'), h('th', {}, 'parts it uses'), h('th', {}, 'tokens it supplies to part props'), h('th', {}, 'other claims')),
      G.nodes.filter(n => n.kind === 'plant').map(pl => h('tr', {}, h('td', {}, chip(pl.id)), h('td', {}, OUT(pl.id).filter(e => e.relation === 'uses part').map(e => chip(e.to)), OUT(pl.id).some(e => e.relation === 'uses part') ? '' : h('span', { style: 'color:#833' }, 'no parts (#186)')),
        h('td', {}, OUT(pl.id).filter(e => e.relation === 'supplies token').map(e => [chip(e.to), h('span', { class: 'mute' }, ` → ${name(e.part)}.${e.prop} `)])), h('td', {}, `${OUT(pl.id).filter(e => e.relation === 'claims').length} tokens`)))));
}

// ---- 3. regroup ----
const GR = Object.fromEntries(G.groupings.map(g => [g.id, g]));
const groupsOf = (g, id) => g.groups.filter(x => x.members.includes(id)).map(x => x.label);
function partChip(id) {
  const ev = groupsOf(GR.evidence, id)[0], n = N.get(id);
  const cls = ev === 'has a measured prop' ? 'b-measured' : ev === 'only hand-set props filled' ? 'b-hand-set' : 'proposed';
  return h('button', { class: `chip ${cls}`, title: `${ev}`, onclick: () => select(id) }, n.label);
}
function renderRegroup() {
  const A = GR[st.a], B = st.b === 'none' ? null : GR[st.b];
  const pick = (key, val, none) => h('select', { onchange: ev => { st[key] = ev.target.value; render(); } }, none ? h('option', { value: 'none', selected: val === 'none' }, '(none)') : null, G.groupings.map(g => h('option', { value: g.id, selected: g.id === val }, g.title)));
  const crossOf = (g, id) => groupsOf(g, id).length > 1 ? h('span', { class: 'badge', title: groupsOf(g, id).join(', ') }, `also in ${groupsOf(g, id).length - 1} more`) : null;
  let body;
  if (!B || B === A) body = h('div', { class: 'cols' }, A.groups.map(x => h('div', { class: 'col' }, h('h3', {}, x.label), h('div', { class: 'chips' }, x.members.map(id => [partChip(id), crossOf(A, id)])))));
  else body = h('table', { class: 't' }, h('tr', {}, h('th', {}, `${B.title} ↓   ${A.title} →`), A.groups.map(x => h('th', {}, x.label))),
    B.groups.map(y => h('tr', {}, h('th', {}, y.label), A.groups.map(x => { const m = x.members.filter(id => y.members.includes(id)); return h('td', { style: m.length ? '' : 'background:#f3f3f3' }, h('div', { class: 'chips' }, m.map(partChip))); }))));
  const notes = [];
  if (B && B !== A) {
    const split = A.groups.filter(x => x.members.length > 1 && new Set(x.members.map(id => groupsOf(B, id).join('|'))).size > 1);
    const same = A.groups.every(x => new Set(x.members.map(id => groupsOf(B, id).join('|'))).size === 1) && B.groups.every(y => new Set(y.members.map(id => groupsOf(A, id).join('|'))).size === 1);
    notes.push(same ? h('div', { class: 'warn' }, `These two groupings sort the parts the same way: regrouping by "${B.title}" instead of "${A.title}" changes nothing for these parts.`)
      : h('div', { class: 'card' }, h('strong', {}, 'Where the groupings cross over'), h('ul', {}, split.length ? split.map(x => h('li', {}, `The ${x.members.length} parts grouped as "${x.label}" (${x.members.map(name).join(', ')}) land in different "${B.title}" groups: ${[...new Set(x.members.flatMap(id => groupsOf(B, id)))].join('; ')}.`)) : h('li', {}, `No group of "${A.title}" is split by "${B.title}", but the grouping differs (the other direction splits).`))));
  }
  view.replaceChildren(h('p', { class: 'mute' }, 'The same parts, sorted by a different question. Pick one grouping, or two to see where they cross over (a part in several boxes, or one box whose parts land in different boxes of the other grouping). Chip colour: how far the part\'s props rest on measurement (green = a measured prop; dashed grey = only hand-set props; dotted red = no prop filled).'),
    h('p', {}, 'Group by ', pick('a', st.a), '   then cross with ', pick('b', st.b, true)), body, ...notes,
    h('div', { class: 'card' }, h('strong', {}, A.title), h('div', {}, A.question), h('div', { class: 'mute' }, A.caveat), B && B !== A ? [h('hr'), h('strong', {}, B.title), h('div', {}, B.question), h('div', { class: 'mute' }, B.caveat)] : null),
    h('div', { class: 'warn' }, `Only ${parts.length} parts exist, all for one plant, so this is the machinery for regrouping, not yet a finding about plants. More parts (#186) make the crossovers mean something.`));
}

// ---- 4. response chains ----
function renderChains() {
  const env = {}; for (const n of G.nodes.filter(n => n.kind === 'environment')) env[n.variable] = (env[n.variable] ?? 0) + 1;
  const chainEls = C.chains.map(ch => {
    const flow = h('div', { class: 'flow' });
    ch.steps.forEach((s, i) => {
      const n = s.ref ? N.get(s.ref) : null;
      flow.append(h('div', { class: `step ${n ? 'b-' + n.basis : 'prop'}`, onclick: () => { st.sel = s.ref; stepNote(s); } },
        h('small', {}, s.role), s.label, n ? h('small', {}, `${BADGE[n.basis]}${val(n) ? ', ' + val(n) : ''}`) : h('small', {}, 'proposed, no record')));
      if (i < ch.links.length) flow.append(h('div', { class: 'arrow' }, '→', h('br'), ch.links[i]));
    });
    return h('div', { class: 'card' }, h('h3', { style: 'margin:0' }, ch.title), h('div', {}, ch.question), h('div', { class: 'mute' }, `Source: ${ch.source}`), flow);
  });
  const rows = G.layers[0].planned.map(p => h('li', {}, p, ' ', h('span', { class: 'mute' }, 'not recorded')));
  view.replaceChildren(h('div', { class: 'warn' }, h('strong', {}, 'Illustration, not data. '), C.about.split('. ').slice(0, 2).join('. ') + '. Solid-coloured boxes are real records; dotted red boxes are proposals nothing backs; every arrow says what evidence supports it, and today that is none for the links that matter.'),
    ...chainEls,
    h('div', { class: 'card' }, h('strong', {}, 'Which drivers exist as data today'), h('ul', {}, Object.entries(env).map(([k, c]) => h('li', {}, `${k}: ${c} grid-cell records, one per occurrence: a value for the grid cell, not a site measurement`)), rows)));
}
function stepNote(s) {
  const n = s.ref ? N.get(s.ref) : null;
  if (n) { st.sel = n.id; drawPanel(); panel.append(h('hr'), h('strong', {}, 'In this illustration'), h('p', {}, s.note)); }
  else { st.sel = null; panel.replaceChildren(h('h3', {}, s.label), h('div', { class: 'chip proposed' }, 'proposed, no record'), h('p', {}, s.note)); }
  if (n && n.kind === 'part' && (n.props ?? []).length) panel.append(h('p', { class: 'mute' }, `Props that could respond (none shown to): ${n.props.map(p => p.name).join(', ')}`));
}

// ---- 5. gaps ----
function renderGaps() {
  const plants = G.nodes.filter(n => n.kind === 'plant'), tok = G.nodes.filter(n => n.kind === 'parameter'), occ = G.nodes.filter(n => n.kind === 'occurrence');
  const noParts = plants.filter(p => !OUT(p.id).some(e => e.relation === 'uses part')), noProps = parts.filter(p => !(p.props ?? []).length);
  const unfilled = parts.flatMap(p => (p.props ?? []).filter(pr => !IN(p.id).some(e => e.relation === 'fills' && e.prop === pr.name)).map(pr => `${p.label}.${pr.name}`));
  const handFilled = parts.flatMap(p => IN(p.id).filter(e => e.relation === 'fills' && N.get(e.from).basis === 'hand-set').map(e => `${p.label}.${e.prop}`));
  const noTerm = parts.filter(p => !OUT(p.id).some(e => e.relation === 'is a kind of'));
  const noEnv = occ.filter(o => !IN(o.id).some(e => e.relation === 'taken at'));
  const by = b => tok.filter(t => t.basis === b).length;
  const item = (title, list, fix) => h('div', { class: 'card' }, h('strong', {}, `${title}: ${list.length}`), list.length ? h('div', { class: 'mute' }, list.map(x => (x.id ? x.label : x)).join(', ')) : h('div', {}, 'none'), fix ? h('div', { class: 'mute' }, fix) : null);
  view.replaceChildren(h('p', { class: 'mute' }, 'Computed from graph.json every time the page loads: what is empty, unmeasured or unlinked. Nothing here is a judgement; each line is a count.'),
    h('div', { class: 'card' }, h('strong', {}, 'Drivers layer: 0 records'), h('div', {}, 'No record kind for climate, soil, nutrients, pests, fungi, soil biota, competition or life stage yet (docs/DRIVERS.md, issues #146 to #152, #161).')),
    item('Plants with no parts', noParts, 'Bracken and Douglas fir only have tokens (#186).'), item('Parts with no props', noProps), item('Props no token fills', unfilled), item('Props filled only by a hand-set value', handFilled),
    item('Parts with no botanical (ontology) term', noTerm), item('Occurrence records with no climate or soil record', [`${noEnv.length} of ${occ.length} occurrence records`], 'Only occurrences with a measurement were given covariates.'),
    h('div', { class: 'card' }, h('strong', {}, `Tokens by how the value was obtained (${tok.length} in all)`), h('ul', {}, ['measured', 'provisional', 'hand-set'].map(b => h('li', {}, `${BASIS[b]}: ${by(b)}`)))));
}

function render() {
  drawTabs();
  document.querySelector('main').classList.toggle('wide', st.tab === 'canvas');
  ({ canvas: () => renderCanvas({ G, N, OUT, IN, view, st, select, short, name, BASIS, BADGE, val, h, rerender: render }), layers: renderLayers, tree: renderTree, regroup: renderRegroup, chains: renderChains, gaps: renderGaps })[st.tab]();
  drawPanel();
}
render();
