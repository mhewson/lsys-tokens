// Darwin Core archive: occurrence.csv (core) + measurementorfact.csv (extension: measurements #32, environment covariates #104) + meta.xml + eml.xml,
// as a folder and as archive.zip.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCSV, refId, toCSV, xmlEsc, zipStore } from '../lib.mjs';

const REPO = 'https://github.com/mhewson/lsys-tokens';
const DWC = 'http://rs.tdwg.org/dwc/terms/';
// MeasurementOrFact columns after coreid; all are Darwin Core terms (http://rs.tdwg.org/dwc/terms/<name>).
const MOF = ['measurementID', 'measurementType', 'measurementTypeID', 'measurementValue', 'measurementAccuracy', 'measurementUnit', 'measurementUnitID',
  'measurementDeterminedBy', 'measurementDeterminedDate', 'measurementMethod', 'measurementRemarks'];
// A quality's ontology term goes into measurementTypeID only when it names the same quantity (docs/DECISIONS.md 0029).
const SAME = new Set(['skos:exactMatch', 'skos:closeMatch']);

/** One MeasurementOrFact row per `measurement` record, linked to its occurrence by the GBIF key in its sources. */
function measurementRows({ ofKind, byId }, occurrenceByKey) {
  return ofKind('measurement').map(m => {
    const gbif = m.sources.find(s => s.system === 'GBIF');
    const occ = gbif && occurrenceByKey.get(gbif.id);
    if (!occ) throw new Error(`darwin-core: ${m.id} has no occurrence record (GBIF ${gbif?.id})`);
    const c = m.context, param = byId.get(refId(c.parameter)), quality = param && byId.get(refId(param.context.quality));
    const typeId = quality?.sources.find(s => SAME.has(s.match))?.iri ?? '';
    const unitId = quality?.context.unitTerm?.match && SAME.has(quality.context.unitTerm.match) ? quality.context.unitTerm.iri : '';
    const name = param.label.startsWith('angle.') ? `${param.label.slice(6).replace(/-/g, ' ')} angle` : param.label;
    const u = c.uncertainty;
    return {
      coreid: occ.context.dwc.occurrenceID,
      measurementID: m.id,
      measurementType: name,
      measurementTypeID: typeId,
      measurementValue: m.value,
      measurementAccuracy: u ? u.value : '',
      measurementUnit: c.unit,
      measurementUnitID: unitId,
      measurementDeterminedBy: m.provenance.iss,
      measurementDeterminedDate: m.provenance.iat,
      measurementMethod: [`${m.definition}: angles computed from TPS landmarks, value is the median of the parts (${REPO}/blob/main/docs/MEASUREMENT.md)`,
        u ? `accuracy: ${u.method}${u.note ? ` (${u.note})` : ''}` : ''].filter(Boolean).join('; '),
      measurementRemarks: [`image ${c.image}`, c.rendition ? `measured on ${c.rendition.name} ${c.rendition.width}x${c.rendition.height}` : '',
        `licence ${c.licence}`, c.rightsHolder ? `rights holder ${c.rightsHolder}` : '', c.creator ? `creator ${c.creator}` : '', `status ${m.status}`,
        c.counted ? 'counted' : 'not counted', quality ? `quality ${quality.id} (${quality.label})` : '', c.note ? `note: ${c.note}` : '']
        .filter(Boolean).join('; '),
    };
  });
}

/** One MeasurementOrFact row per `environment` record (#104), linked through `context.occurrence`. The row says in
 * measurementMethod which dataset, version and resolution the value comes from and in measurementRemarks that it is
 * a grid-cell value, not a site measurement (docs/DECISIONS.md 0033, 0039). */
function environmentRows({ ofKind, byId }) {
  return ofKind('environment').map(e => {
    const c = e.context, occ = byId.get(refId(c.occurrence));
    if (!occ) throw new Error(`darwin-core: ${e.id} has no occurrence record (${c.occurrence})`);
    const cell = c.cell ? `model cell at ${c.cell.join(', ')}${c.cellElevation != null ? ` (elevation ${c.cellElevation} m)` : ''}` : '';
    return {
      coreid: occ.context.dwc.occurrenceID,
      measurementID: e.id,
      measurementType: e.label.replace(/ at GBIF occurrence \d+$/, ''),
      measurementTypeID: '',
      measurementValue: e.value,
      measurementAccuracy: '',
      measurementUnit: c.unit,
      measurementUnitID: c.unitTerm?.match && SAME.has(c.unitTerm.match) ? c.unitTerm.iri : '',
      measurementDeterminedBy: e.provenance.iss,
      measurementDeterminedDate: e.provenance.retrieved,
      measurementMethod: [`${c.dataset}, ${e.provenance.iat}`, `resolution: ${c.resolution}`, c.model ? `model ${c.model}` : '',
        c.period ? `period ${c.period}` : '', c.depth ? `depth ${c.depth}` : '', `${e.definition} Queried at the occurrence's coordinates (${e.sources[1].iri})`]
        .filter(Boolean).join('; '),
      measurementRemarks: [`scope ${c.scope}: a value for the grid cell holding the occurrence, not a measurement at the site`, cell,
        `coordinate uncertainty ${c.coordinateUncertaintyInMeters} m`, `licence ${c.licence}`, `status ${e.status}`,
        `measured alongside ${c.measurements.map(refId).join(', ')}`].filter(Boolean).join('; '),
    };
  });
}

/** Dataset metadata (EML 2.1.1, GBIF profile). Only canonical data, no timestamps. */
function eml({ manifest, ofKind, rows, mof }) {
  const taxa = ofKind('taxon');
  const party = tag => `  <${tag}>
   <organizationName>lsys-tokens</organizationName>
   <onlineUrl>${REPO}</onlineUrl>
  </${tag}>`;
  const sources = Object.entries(manifest.sources).filter(([, s]) => s.url);
  return `<?xml version="1.0" encoding="UTF-8"?>
<eml:eml xmlns:eml="eml://ecoinformatics.org/eml-2.1.1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="eml://ecoinformatics.org/eml-2.1.1 http://rs.gbif.org/schema/eml-gbif-profile/1.1/eml.xsd" packageId="lsys-tokens/darwin-core/schema-${xmlEsc(manifest.schemaVersion)}" system="${REPO}" scope="system" xml:lang="en">
 <dataset>
  <title xml:lang="en">lsys-tokens: occurrences of the modelled plant taxa</title>
${party('creator')}
${party('metadataProvider')}
  <language>en</language>
  <abstract>
   <para>${rows.length} occurrence records of ${taxa.length} taxa, and ${mof.length} measurement and environment-covariate rows (grid-cell values, not site measurements) in the MeasurementOrFact extension, gathered from public sources and normalized into one canonical schema by lsys-tokens. Values are passed through unchanged from each source; measurements are computed from landmarks placed on openly licensed images (docs/MEASUREMENT.md).</para>
  </abstract>
  <intellectualRights>
   <para>Data contributed by lsys-tokens (schema, measurements, parameters, compilation) is CC BY 4.0, https://creativecommons.org/licenses/by/4.0/legalcode; cite as in CITATION.cff at https://github.com/mhewson/lsys-tokens. Third-party records are not relicensed: each record carries its own licence, rights holder and citation (columns license, rightsHolder, bibliographicCitation) exactly as its source gave them, and keeps the citation requirements of the dataset it came from; see the sources listed under methods. Where a row and its dataset disagree, the row value is exported as received; records under CC BY-NC are left out of the export (docs/LICENCES.md).</para>
  </intellectualRights>
  <taxonomicCoverage>
${taxa.map(t => `   <taxonomicClassification>
    <taxonRankName>${xmlEsc(t.context.rank)}</taxonRankName>
    <taxonRankValue>${xmlEsc(t.label)}</taxonRankValue>
   </taxonomicClassification>`).join('\n')}
  </taxonomicCoverage>
${party('contact')}
  <methods>
${sources.map(([name, s]) => `   <methodStep>
    <description>
     <para>Source ${xmlEsc(name)}: ${xmlEsc(s.url)} (${xmlEsc(s.version)})${s.license ? `, licence ${xmlEsc(s.license)}` : ''}${s.citation ? `. Cite as: ${xmlEsc(s.citation)}` : ''}</para>
    </description>
   </methodStep>`).join('\n')}
  </methods>
 </dataset>
</eml:eml>
`;
}

export default {
  id: 'darwin-core',
  audience: 'Biodiversity tools (GBIF IPT, R rgbif/finch, OpenRefine, any DwC-A reader)',
  formats: ['occurrence.csv', 'measurementorfact.csv (MeasurementOrFact extension: one row per measurement and per environment covariate record, linked by occurrenceID)',
    'meta.xml (DwC-A descriptor)', 'eml.xml (dataset metadata)', 'archive.zip (the four files as a DwC-A; fixed timestamps)'],
  run({ ofKind, byId, manifest, out }) {
    const fields = ofKind('field').sort((a, b) => a.context.column - b.context.column);
    const cols = fields.map(f => f.sources[0].id);
    if (cols[0] !== 'occurrenceID') throw new Error('darwin-core: occurrenceID must be the first column (the core id)');
    const occs = ofKind('occurrence');
    const rows = occs.map(o => o.context.dwc);
    const occurrenceByKey = new Map(occs.flatMap(o => o.sources.filter(s => s.system === 'GBIF').map(s => [s.id, o])));
    const mof = [...measurementRows({ ofKind, byId }, occurrenceByKey), ...environmentRows({ ofKind, byId })];
    const mofCols = ['coreid', ...MOF];
    const files = {
      'occurrence.csv': toCSV(cols, rows),
      'measurementorfact.csv': toCSV(mofCols, mof),
      'meta.xml': `<?xml version="1.0" encoding="UTF-8"?>
<archive xmlns="http://rs.tdwg.org/dwc/text/" metadata="eml.xml">
 <core encoding="UTF-8" fieldsTerminatedBy="," linesTerminatedBy="\\n" fieldsEnclosedBy="&quot;" ignoreHeaderLines="1" rowType="http://rs.tdwg.org/dwc/terms/Occurrence">
  <files><location>occurrence.csv</location></files>
  <id index="0"/>
${fields.map((f, i) => `  <field index="${i}" term="${f.value}"/>`).join('\n')}
 </core>
 <extension encoding="UTF-8" fieldsTerminatedBy="," linesTerminatedBy="\\n" fieldsEnclosedBy="&quot;" ignoreHeaderLines="1" rowType="${DWC}MeasurementOrFact">
  <files><location>measurementorfact.csv</location></files>
  <coreid index="0"/>
${MOF.map((t, i) => `  <field index="${i + 1}" term="${DWC}${t}"/>`).join('\n')}
 </extension>
</archive>
`,
      'eml.xml': eml({ manifest, ofKind, rows, mof }),
    };
    for (const [name, text] of Object.entries(files)) writeFileSync(join(out, name), text);
    writeFileSync(join(out, 'archive.zip'), zipStore(Object.entries(files)));
    // round-trip: what we wrote must read back identically
    const back = parseCSV(readFileSync(join(out, 'occurrence.csv'), 'utf8'));
    const same = back.length === rows.length && rows.every((r, i) => cols.every(c => String(r[c] ?? '') === back[i][c]));
    if (!same) throw new Error('darwin-core: occurrence.csv does not round-trip');
    // the extension reads back identically, and every row links to exactly one core row
    const ids = back.map(r => r.occurrenceID);
    if (ids.some(id => !id) || new Set(ids).size !== ids.length) throw new Error('darwin-core: occurrenceID is empty or repeated');
    const backM = parseCSV(readFileSync(join(out, 'measurementorfact.csv'), 'utf8'));
    const sameM = backM.length === mof.length && mof.every((r, i) => mofCols.every(c => String(r[c] ?? '') === backM[i][c]));
    if (!sameM) throw new Error('darwin-core: measurementorfact.csv does not round-trip');
    const core = new Set(ids), orphan = backM.find(r => !core.has(r.coreid));
    if (orphan) throw new Error(`darwin-core: ${orphan.measurementID} links to no occurrence (${orphan.coreid})`);
    return [...Object.keys(files), 'archive.zip', `round-trip ok (${rows.length} rows; ${mof.length} MoF rows, all linked)`];
  },
};
