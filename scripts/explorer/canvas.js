// The Canvas tab (#188 follow-up): boxes with their properties as rows, ports on the rows, wires between them, in the
// style of Token Studio / node editors. Draggable boxes, pan and zoom. Everything comes from graph.json; nothing is added.
//   evidence -> tokens -> (plants) -> parts nested by depth, one wire per explicit link, wire colour = how the value was obtained.
const COL = { measured: '#3fb950', provisional: '#d29922', 'hand-set': '#8b949e', 'public-source': '#58a6ff', 'layer-estimate': '#39c5cf', predicted: '#bc8cff' };
const W = 235, GX = 70, GY = 22;

export function renderCanvas(env) {
  const { G, N, OUT, IN, view, st, select, short, name, BASIS, BADGE, val, h } = env;
  st.pos ??= {}; st.cam ??= { x: 30, y: 20, s: 0.85 }; st.vocab ??= false;
  const nodes = new Map();        // key -> { el, ports: Map(portKey -> el), col, order, rec }
  const wires = [];               // { from: portKey, to: portKey, color, touches: [nodeKey, nodeKey], title }
  const world = h('div', { class: 'cv-world' });
  const svgNS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('class', 'cv-wires');
  world.append(svg);

  // ---- model: only what the graph holds ----
  const parts = G.nodes.filter(n => n.kind === 'part');
  const children = pid => {
    const out = new Map(), add = (id, via) => { if (!out.has(id)) out.set(id, via); };
    for (const e of OUT(pid)) if (e.relation.startsWith('includes')) add(e.to, e.relation.includes('optional') ? 'optional' : 'required');
    for (const s of IN(pid).filter(e => e.relation === 'of' && N.get(e.from)?.kind === 'slot')) for (const a of OUT(s.from).filter(e => e.relation === 'accepts')) add(a.to, `slot ${name(s.from).split(': ')[1] ?? name(s.from)}`);
    return out;
  };
  const held = new Set(parts.flatMap(p => [...children(p.id).keys()]));
  const depth = new Map(); const walk = (id, d) => { if (!depth.has(id) || depth.get(id) < d) depth.set(id, d); for (const c of children(id).keys()) walk(c, d + 1); };
  parts.filter(p => !held.has(p.id)).forEach(p => walk(p.id, 0));
  const fills = G.edges.filter(e => e.relation === 'fills');
  const partIdx = new Map(parts.map((p, i) => [p.id, i]));
  const plants = G.nodes.filter(n => n.kind === 'plant' && OUT(n.id).some(e => e.relation === 'uses part'));
  const tokenIds = [...new Set(fills.map(e => e.from))].sort((a, b) => {
    const k = id => { const e = fills.find(f => f.from === id); const p = N.get(e.to); return partIdx.get(e.to) * 100 + (p.props ?? []).findIndex(x => x.name === e.prop); };
    return k(a) - k(b);
  });

  // ---- building blocks ----
  const port = (key, side) => h('span', { class: `cv-port ${side}`, 'data-port': key });
  function makeNode(key, { title, sub, color, rows, rec, col, ghost, onclick, noHead }) {
    const ports = new Map();
    const el = h('div', { class: `cv-node ${ghost ? 'ghost' : ''}`, 'data-node': key, style: `width:${W}px;--c:${color}` });
    const head = h('div', { class: 'cv-head' }, h('div', { class: 'cv-title' }, title), sub ? h('div', { class: 'cv-sub' }, sub) : null);
    if (rec && !noHead) { const p = port(`${key}|in|head`, 'l'); head.append(p); ports.set(`${key}|in|head`, p); }
    el.append(head);
    for (const r of rows) {
      const row = h('div', { class: `cv-row ${r.cls ?? ''}`, title: r.title ?? '' }, h('span', { class: 'cv-k' }, r.k), h('span', { class: 'cv-v' }, r.v ?? ''));
      if (r.left) { const p = port(`${key}|in|${r.left}`, 'l'); row.append(p); ports.set(`${key}|in|${r.left}`, p); }
      if (r.right) { const p = port(`${key}|out|${r.right}`, 'r'); row.append(p); ports.set(`${key}|out|${r.right}`, p); }
      el.append(row);
    }
    head.addEventListener('pointerdown', ev => startDrag(ev, key));
    el.addEventListener('click', () => { if (dragMoved) return; (onclick ?? (rec ? () => select(rec) : () => {}))(); });
    nodes.set(key, { el, ports, col, order: nodes.size, rec });
    world.append(el);
  }
  const wire = (from, to, color, a, b, title) => wires.push({ from, to, color, touches: [a, b], title });

  // ---- nodes ----
  // evidence: measurement groups feeding the tokens that fill props, and the environment groups read where they were measured
  const measGroups = new Map();
  for (const t of tokenIds) {
    const ms = IN(t).filter(e => e.relation === 'measures token').map(e => e.from);
    if (ms.length) measGroups.set(t, ms);
  }
  const envOf = new Map(); // variable -> Set(token)
  for (const [t, ms] of measGroups) for (const m of ms) for (const e of IN(m).filter(e => e.relation === 'read where measured')) {
    const v = N.get(e.from).variable; (envOf.get(v) ?? envOf.set(v, new Map()).get(v)).set(t, (envOf.get(v).get(t) ?? 0) + 1);
  }
  const envCount = v => G.nodes.filter(n => n.kind === 'environment' && n.variable === v).length;
  for (const [v, ts] of [...envOf].sort()) makeNode(`env:${v}`, { title: v, sub: 'environment (grid cell)', color: COL['layer-estimate'], col: 0,
    rows: [{ k: 'records', v: `${envCount(v)} grid-cell values` }, { k: 'is a', v: 'estimate, not a site measurement' }, ...[...ts].map(([t, c]) => ({ k: `read for ${c} of ${short(name(t)).replace(/^.*angle\./, '')}`, right: t }))] });
  for (const [t, ms] of measGroups) makeNode(`meas:${t}`, { title: `${ms.length} measurements`, sub: 'from specimen images', color: COL.measured, col: 1,
    rows: [{ k: 'protocol', v: N.get(ms[0]).label.split(' ')[0] }, { k: 'unit', v: N.get(t).unit ?? '' }, { k: 'measures', v: short(t).replace(/^.*angle\./, ''), right: 'out', left: 'env' }] });
  for (const [v, ts] of envOf) for (const [t] of ts) wire(`env:${v}|out|${t}`, `meas:${t}|in|env`, COL['layer-estimate'], `env:${v}`, `meas:${t}`, 'read where measured');

  // tokens that fill props
  for (const t of tokenIds) {
    const n = N.get(t), f = fills.filter(e => e.from === t);
    makeNode(t, { title: short(n.label), sub: `${name(f[0].plant)} · token`, color: COL[n.basis], col: 2, rec: t,
      rows: [{ k: 'value', v: val(n) || '(structured)', cls: 'big' }, { k: 'obtained', v: BADGE[n.basis] }, n.n !== undefined ? { k: 'n (images)', v: n.n } : null, { k: 'status', v: n.status },
        ...f.map(e => ({ k: `fills ${name(e.to)}.${e.prop}`, right: `${e.to}.${e.prop}`, cls: 'link' }))].filter(Boolean) });
    if (measGroups.has(t)) wire(`meas:${t}|out|out`, `${t}|in|head`, COL.measured, `meas:${t}`, t, 'measured from');
  }
  // plants
  const plantCol = 3;
  for (const pl of plants) makeNode(pl.id, { title: pl.label, sub: 'plant', color: COL[pl.basis], col: plantCol, rec: pl.id, noHead: true,
    rows: [{ k: 'taxon', v: short(name(OUT(pl.id).find(e => e.relation === 'of taxon')?.to ?? '')) }, ...OUT(pl.id).filter(e => e.relation === 'uses part').map(e => ({ k: `uses ${name(e.to)}`, right: e.to, cls: 'link' })),
      { k: 'other claims', v: `${OUT(pl.id).filter(e => e.relation === 'claims').length} tokens` }] });
  // parts
  const q = st.vocab;
  for (const p of parts) {
    const kids = children(p.id), d = depth.get(p.id) ?? 0;
    makeNode(p.id, { title: p.label, sub: `part · ${p.role}`, color: COL[p.basis], col: plantCol + 1 + d, rec: p.id,
      rows: [...(p.props ?? []).map(pr => {
        const filled = fills.some(e => e.to === p.id && e.prop === pr.name);
        return { k: pr.name, v: `${pr.quality ? short(name(pr.quality)) : 'no quality'}${pr.unit ? ' (' + pr.unit + ')' : ''}`, left: pr.name, right: q && pr.quality ? `q:${pr.name}` : null, cls: filled ? 'prop' : 'prop empty', title: filled ? '' : 'nothing fills this prop' };
      }), ...(p.props ?? []).length ? [] : [{ k: 'no props yet', cls: 'empty' }],
      ...[...kids].map(([c, via]) => ({ k: `${via} →`, v: name(c), right: c, cls: 'link' }))] });
  }
  // wires: token -> prop, part -> child part, plant -> part
  for (const e of fills) wire(`${e.from}|out|${e.to}.${e.prop}`, `${e.to}|in|${e.prop}`, COL[N.get(e.from).basis], e.from, e.to, `${short(e.from)} fills ${e.to}.${e.prop}`);
  for (const p of parts) for (const c of children(p.id).keys()) wire(`${p.id}|out|${c}`, `${c}|in|head`, '#8aa0b8', p.id, c, 'holds');
  for (const pl of plants) for (const e of OUT(pl.id).filter(e => e.relation === 'uses part')) wire(`${pl.id}|out|${e.to}`, `${e.to}|in|head`, '#6e7681', pl.id, e.to, 'uses part');
  // vocabulary: the quality each prop states
  if (q) {
    const used = [...new Set(parts.flatMap(p => (p.props ?? []).map(pr => pr.quality).filter(Boolean)))].sort();
    for (const id of used) { const n = N.get(id); makeNode(id, { title: n.label, sub: 'quality', color: COL[n.basis], col: plantCol + 6, rec: id, rows: [{ k: 'obtained', v: BADGE[n.basis] }, { k: 'is about', v: short(n.id) }] }); }
    for (const p of parts) for (const pr of p.props ?? []) if (pr.quality) wire(`${p.id}|out|q:${pr.name}`, `${pr.quality}|in|head`, '#58a6ff55', p.id, pr.quality, 'states quality');
  }
  // the empty layer, drawn as a ghost
  const dr = G.layers.find(l => l.id === 'driver');
  makeNode('ghost:drivers', { title: 'Drivers', sub: 'no records yet (proposed: docs/DRIVERS.md)', color: '#b55', col: 0, ghost: true, rows: dr.planned.map(p => ({ k: p, v: 'none', cls: 'empty' })), onclick: () => {} });

  // ---- layout: columns left to right, stacked by order ----
  const cols = [...new Set([...nodes.values()].map(n => n.col))].sort((a, b) => a - b);
  const stage = h('div', { class: 'cv-stage' }, world);
  const bar = h('div', { class: 'cv-bar' },
    h('label', {}, h('input', { type: 'checkbox', checked: st.vocab, onchange: ev => { st.vocab = ev.target.checked; st.pos = {}; env.rerender(); } }), ' show the quality each prop states'),
    h('button', { onclick: () => { st.pos = {}; layout(); fit(); } }, 'Re-layout'), h('button', { onclick: fit }, 'Fit'),
    h('span', { class: 'mute' }, ' Drag a box by its title, drag the background to pan, scroll to zoom, click a box for its links.'));
  view.replaceChildren(bar, stage);
  function layout() {
    for (const c of cols) {
      let y = 0;
      for (const [key, n] of [...nodes].filter(([, n]) => n.col === c)) {
        if (!st.pos[key]) st.pos[key] = { x: cols.indexOf(c) * (W + GX), y };
        y += n.el.offsetHeight + GY;
      }
    }
    for (const [key, n] of nodes) place(key, n);
    drawWires();
  }
  const place = (key, n) => { n.el.style.left = st.pos[key].x + 'px'; n.el.style.top = st.pos[key].y + 'px'; };
  function off(el, root) { let x = 0, y = 0; while (el && el !== root) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return [x, y]; }
  function portPos(pk) {
    const key = pk.split('|')[0], n = nodes.get(key); const p = n?.ports.get(pk); if (!p) return null;
    const [ox, oy] = off(p, n.el);
    return [st.pos[key].x + ox + p.offsetWidth / 2, st.pos[key].y + oy + p.offsetHeight / 2];
  }
  function drawWires() {
    svg.replaceChildren();
    const sel = st.sel;
    for (const w of wires) {
      const a = portPos(w.from), b = portPos(w.to); if (!a || !b) continue;
      const dx = Math.max(60, Math.abs(b[0] - a[0]) / 2), p = document.createElementNS(svgNS, 'path');
      p.setAttribute('d', `M${a[0]},${a[1]} C${a[0] + dx},${a[1]} ${b[0] - dx},${b[1]} ${b[0]},${b[1]}`);
      const hot = sel && w.touches.includes(sel);
      p.setAttribute('stroke', hot ? '#ffd33d' : w.color); p.setAttribute('stroke-width', hot ? 3.5 : 2); p.setAttribute('fill', 'none');
      p.setAttribute('opacity', sel && !hot ? 0.25 : 0.95);
      const t = document.createElementNS(svgNS, 'title'); t.textContent = w.title; p.append(t); svg.append(p);
    }
    for (const [key, n] of nodes) n.el.classList.toggle('sel', key === sel);
  }
  // ---- interaction ----
  let dragMoved = false;
  const apply = () => { world.style.transform = `translate(${st.cam.x}px,${st.cam.y}px) scale(${st.cam.s})`; };
  function startDrag(ev, key) {
    ev.preventDefault(); ev.stopPropagation(); dragMoved = false;
    const start = { x: ev.clientX, y: ev.clientY, px: st.pos[key].x, py: st.pos[key].y };
    const move = e => { const dx = (e.clientX - start.x) / st.cam.s, dy = (e.clientY - start.y) / st.cam.s; if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true; st.pos[key] = { x: start.px + dx, y: start.py + dy }; place(key, nodes.get(key)); drawWires(); };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); setTimeout(() => { dragMoved = false; }, 0); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  }
  stage.addEventListener('pointerdown', ev => {
    if (ev.target.closest('.cv-node')) return;
    const s = { x: ev.clientX, y: ev.clientY, cx: st.cam.x, cy: st.cam.y };
    const move = e => { st.cam.x = s.cx + e.clientX - s.x; st.cam.y = s.cy + e.clientY - s.y; apply(); };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  });
  stage.addEventListener('wheel', ev => {
    ev.preventDefault(); const r = stage.getBoundingClientRect(), s0 = st.cam.s, s1 = Math.min(1.6, Math.max(0.25, s0 * (ev.deltaY < 0 ? 1.1 : 0.9)));
    const mx = ev.clientX - r.left, my = ev.clientY - r.top; st.cam.x = mx - (mx - st.cam.x) * s1 / s0; st.cam.y = my - (my - st.cam.y) * s1 / s0; st.cam.s = s1; apply();
  }, { passive: false });
  function fit() {
    const xs = [...nodes].map(([k, n]) => [st.pos[k].x, st.pos[k].x + W, st.pos[k].y, st.pos[k].y + n.el.offsetHeight]);
    const x0 = Math.min(...xs.map(a => a[0])), x1 = Math.max(...xs.map(a => a[1])), y0 = Math.min(...xs.map(a => a[2])), y1 = Math.max(...xs.map(a => a[3]));
    const r = stage.getBoundingClientRect(), s = Math.min(1, Math.min(r.width / (x1 - x0 + 60), r.height / (y1 - y0 + 60)));
    st.cam = { s, x: (r.width - (x1 - x0) * s) / 2 - x0 * s, y: 20 - y0 * s }; apply();
  }
  apply();
  requestAnimationFrame(() => { layout(); if (!st.fitted) { fit(); st.fitted = true; } });
}
