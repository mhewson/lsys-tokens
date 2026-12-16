import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { expand, interpret, render } from '@/lib/lsystem';
import { ruleLines } from '@/lib/grammar';
import { allAsZip, formats, licenceFile, tables } from '@/lib/downloads';
import {
  BUILT_FOR_SCHEMA, T, isToken, meta, resolveRef, resolveValue, schemaMatches, schemaVersion, tokenNumber, tokenProfile, turnBindings,
  type Status, type Token,
} from '@/lib/tokens';

const species = Object.keys(T.lsystem);
const label = (s: string) => s.replace('-', ' ');

function StatusBadge({ status }: { status: Status }) {
  return <Badge variant={status === 'active' ? 'active' : 'unverified'}>{status === 'active' ? '● active' : '◌ unverified'}</Badge>;
}

/** Status badge that opens the token's provenance (iss, iat, retrieved, sources) on hover. */
function Provenance({ token, children }: { token: Token; children?: ReactNode }) {
  const m = meta(token);
  return (
    <HoverCard openDelay={150}>
      <HoverCardTrigger asChild>
        <button type="button" className="cursor-help">{children ?? <StatusBadge status={m.status} />}</button>
      </HoverCardTrigger>
      <HoverCardContent className="space-y-2">
        <div className="flex items-center justify-between gap-2"><span className="font-semibold">{token.key ?? 'token'}</span><StatusBadge status={m.status} /></div>
        {token.$description && <p className="text-muted-foreground">{token.$description}</p>}
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
          <dt className="text-muted-foreground">iss</dt><dd>{m.provenance.iss}</dd>
          <dt className="text-muted-foreground">iat</dt><dd>{m.provenance.iat ?? '—'}</dd>
          <dt className="text-muted-foreground">retrieved</dt><dd>{m.provenance.retrieved ?? 'not recorded'}</dd>
          {m.context?.aggregate != null && <><dt className="text-muted-foreground">aggregate</dt><dd>{String(m.context.aggregate)} of n={String(m.context.n)}</dd></>}
          {m.context?.handEstimate != null && <><dt className="text-muted-foreground">hand estimate</dt><dd>{String(m.context.handEstimate)}</dd></>}
        </dl>
        {m.sources.length > 0 && (
          <ul className="space-y-0.5">
            {m.sources.map(s => <li key={s.iri}><a className="underline" href={s.iri} target="_blank" rel="noreferrer">{s.system} {s.id}</a></li>)}
          </ul>
        )}
      </HoverCardContent>
    </HoverCard>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card className="gap-2 py-3">
      <CardHeader className="px-3"><CardTitle className="text-sm">{title}</CardTitle>{description && <CardDescription className="text-xs">{description}</CardDescription>}</CardHeader>
      <CardContent className="px-3">{children}</CardContent>
    </Card>
  );
}

function SchemaMismatch() {
  return (
    <div className="m-auto max-w-md rounded-xl border border-destructive/40 bg-card p-6 text-sm">
      <h1 className="mb-2 font-semibold text-destructive">Contract version mismatch</h1>
      <p>This viewer was built for schema <code>{BUILT_FOR_SCHEMA}</code>, but <code>@lsys-tokens/core</code> publishes <code>{schemaVersion}</code>.
        Update the viewer for the new schema before using it.</p>
    </div>
  );
}

export function App() {
  if (!schemaMatches) return <div className="flex h-screen"><SchemaMismatch /></div>;
  return <Viewer />;
}

function Viewer() {
  const [sp, setSp] = useState(species[0]);
  const P = T.lsystem[sp];
  const angleNames = Object.keys(P.angle).filter(n => isToken(P.angle[n]));
  const tokenAngles = () => Object.fromEntries(angleNames.map(n => [n, P.angle[n].$value]));
  const [angles, setAngles] = useState<Record<string, number>>(tokenAngles);
  const [n, setN] = useState(P.iterations.$value);
  const [seed, setSeed] = useState(1); // random draws of stochastic rules (docs/GRAMMAR-STOCHASTIC.md)
  // Changing species resets the controls to that species' token values (as the old viewer did).
  useEffect(() => { setAngles(tokenAngles()); setN(P.iterations.$value); }, [sp]); // eslint-disable-line react-hooks/exhaustive-deps

  const turns = useMemo(() => turnBindings(sp), [sp]);
  const expanded = useMemo(() => expand(P.axiom.$value, P.rules.$value, n, tokenNumber, undefined, seed, tokenProfile), [sp, n, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const shape = useMemo(
    () => (angleNames.every(a => a in angles) ? interpret(expanded, turns, angles, P.shrink.$value, P.widthRatio.$value) : null),
    [expanded, turns, angles], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !shape) return;
    const draw = () => render(cv, shape.segs, shape.leaves);
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(cv);
    return () => ro.disconnect();
  }, [shape]);

  const taxon = T.taxon[sp];
  const symbols = Object.entries(T.structure).filter(([, t]) => meta(t).context?.lsystemSymbol);
  const turnRows = Object.entries(turns).filter(([, [, sg]]) => sg > 0).map(([sym, [name]]) => {
    const right = Object.keys(turns).find(k => turns[k][0] === name && turns[k][1] < 0);
    return { syms: `${sym} ${right ?? ''}`.trim(), name };
  });

  return (
    <div className="grid h-screen grid-cols-[360px_1fr] text-sm">
      <aside className="space-y-3 overflow-auto border-r bg-card/60 p-4">
        <div>
          <h1 className="text-base font-semibold">lsys-tokens viewer</h1>
          <p className="text-xs text-muted-foreground">Plants grown from DTCG tokens. Structure terms come from the Plant Ontology; most grammar values are hand estimates (unverified). Hover a badge for provenance.</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="species">Species</Label>
          <Select value={sp} onValueChange={setSp}>
            <SelectTrigger id="species" className="bg-card"><SelectValue /></SelectTrigger>
            <SelectContent>{species.map(s => <SelectItem key={s} value={s}>{label(s)}</SelectItem>)}</SelectContent>
          </Select>
          {taxon && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              GBIF <a className="underline" href={meta(taxon).sources[0].iri} target="_blank" rel="noreferrer">{taxon.$value}</a>
              · {String(meta(taxon).context?.family)} · {Number(meta(taxon).context?.occurrencesInWashington).toLocaleString()} WA records
              <Provenance token={taxon} />
            </div>
          )}
        </div>

        <Section title="Parameters">
          <div className="space-y-4">
            {angleNames.map(name => {
              const t = P.angle[name], v = angles[name] ?? t.$value;
              return (
                <div key={sp + name} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label>angle.{name}: {v}°{v !== t.$value && <span className="font-normal text-muted-foreground">(token: {t.$value})</span>}</Label>
                    <Provenance token={t} />
                  </div>
                  <Slider min={0} max={90} step={0.1} value={[v]} onValueChange={([x]) => setAngles(a => ({ ...a, [name]: x }))} />
                </div>
              );
            })}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>iterations: {n}{n !== P.iterations.$value && <span className="font-normal text-muted-foreground">(token: {P.iterations.$value})</span>}</Label>
                <Provenance token={P.iterations} />
              </div>
              <Slider min={1} max={20} step={1} value={[n]} onValueChange={([x]) => setN(x)} />
            </div>
            {JSON.stringify(P.rules.$value).includes('"probability"') && (
              <div className="space-y-2">
                <Label>seed: {seed}<span className="font-normal text-muted-foreground"> (the same seed always grows the same plant)</span></Label>
                <Slider min={1} max={9} step={1} value={[seed]} onValueChange={([x]) => setSeed(x)} />
              </div>
            )}
          </div>
        </Section>

        <Section title="Rules">
          <div className="space-y-1 text-xs">
            <div>axiom <code>{P.axiom.$value}</code></div>
            {Object.entries(P.rules.$value).flatMap(([a, b]) => ruleLines(a, b)).map(l => <div key={l}><code>{l}</code></div>)}
            <div className="flex items-center gap-2 pt-1"><Provenance token={P.rules} /><span className="text-muted-foreground">{meta(P.axiom).provenance.iss}</span></div>
          </div>
        </Section>

        <Section title="Turn symbol → angle token">
          <Table><TableBody>
            {turnRows.map(({ syms, name }) => (
              <TableRow key={syms}>
                <TableCell className="whitespace-nowrap"><code>{syms}</code></TableCell>
                <TableCell>angle.{name}<br /><span className="text-muted-foreground">{P.angle[name].$description}</span></TableCell>
                <TableCell className="whitespace-nowrap">{angles[name]}°</TableCell>
              </TableRow>
            ))}
          </TableBody></Table>
        </Section>

        <Section title="Symbol → Plant Ontology token">
          <Table><TableBody>
            {symbols.map(([k, t]) => (
              <TableRow key={k}>
                <TableCell><code>{String(meta(t).context!.lsystemSymbol)}</code></TableCell>
                <TableCell>{k.replace(/-/g, ' ')}<br /><a className="underline" href={meta(t).sources[0].iri} target="_blank" rel="noreferrer">{t.$value}</a></TableCell>
                <TableCell><Provenance token={t} /></TableCell>
              </TableRow>
            ))}
          </TableBody></Table>
        </Section>

        <Section title="Aliases" description="our name → source term">
          <Table><TableBody>
            {Object.entries(T.alias ?? {}).map(([k, t]) => {
              const target = resolveRef(t.$value), ctx = meta(t).context ?? {};
              return (
                <TableRow key={k}>
                  <TableCell>{t.$description ? <Provenance token={t}><span className="underline decoration-dotted">{k}</span></Provenance> : k}</TableCell>
                  <TableCell>→ {String(ctx.targetLabel)} <code>{String(resolveValue(t))}</code><br /><span className="text-muted-foreground">{String(ctx.match)} · {String(ctx.via)}</span>{target.key && <><br /><span className="text-muted-foreground">{target.key}</span></>}</TableCell>
                  <TableCell><Provenance token={t} /></TableCell>
                </TableRow>
              );
            })}
          </TableBody></Table>
        </Section>

        <Section title="Download" description="tables, tokens and Darwin Core, CC BY 4.0">
          <div className="space-y-2 text-xs">
            <button type="button" className="rounded border bg-card px-2 py-1 font-medium hover:bg-accent" onClick={async () => {
              const url = URL.createObjectURL(await allAsZip());
              Object.assign(document.createElement('a'), { href: url, download: 'lsys-tokens-tables.zip' }).click();
              URL.revokeObjectURL(url);
            }}>All tables + licence and citation (.zip)</button>
            <ul className="space-y-0.5">
              {tables.map(t => <li key={t.file}><a className="underline" href={t.url} download={t.file}>{t.file}</a> <span className="text-muted-foreground">{t.note}</span></li>)}
              {formats.map(t => <li key={t.file}><a className="underline" href={t.url} download={t.file}>{t.file}</a> <span className="text-muted-foreground">{t.note}</span></li>)}
              <li><a className="underline" href={licenceFile.url} download={licenceFile.file}>{licenceFile.file}</a> <span className="text-muted-foreground">licence and how to cite</span></li>
            </ul>
            <p className="text-muted-foreground">A bare CSV cannot carry a header without breaking parsers, so the licence and citation come in the zip and as this file. Excel opens the CSVs directly (import as UTF-8); no .xlsx is offered, see decision 0043.</p>
          </div>
        </Section>

        <p className="text-[11px] text-muted-foreground">Contract schema {schemaVersion} · reads <code>@lsys-tokens/core/dist/design-tokens/tokens.dtcg.json</code></p>
      </aside>
      <canvas ref={canvas} className="h-full w-full" />
    </div>
  );
}
