// Darwin Core archive: occurrence.csv + meta.xml + eml.xml, as a folder and as archive.zip.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCSV, toCSV, xmlEsc, zipStore } from '../lib.mjs';

const REPO = 'https://github.com/mhewson/lsys-tokens';

/** Dataset metadata (EML 2.1.1, GBIF profile). Only canonical data, no timestamps. */
function eml({ manifest, ofKind, rows }) {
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
   <para>${rows.length} occurrence records of ${taxa.length} taxa, gathered from public sources and normalized into one canonical schema by lsys-tokens. Values are passed through unchanged from each source.</para>
  </abstract>
  <intellectualRights>
   <para>Each record carries its own licence, rights holder and citation (columns license, rightsHolder, bibliographicCitation) exactly as its source gave them, and keeps the citation requirements of the dataset it came from; see the sources listed under methods. Where a row and its dataset disagree, the row value is exported as received.</para>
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
  formats: ['occurrence.csv', 'meta.xml (DwC-A descriptor)', 'eml.xml (dataset metadata)', 'archive.zip (the three files as a DwC-A; fixed timestamps)'],
  run({ ofKind, manifest, out }) {
    const fields = ofKind('field').sort((a, b) => a.context.column - b.context.column);
    const cols = fields.map(f => f.sources[0].id);
    const rows = ofKind('occurrence').map(o => o.context.dwc);
    const files = {
      'occurrence.csv': toCSV(cols, rows),
      'meta.xml': `<?xml version="1.0" encoding="UTF-8"?>
<archive xmlns="http://rs.tdwg.org/dwc/text/" metadata="eml.xml">
 <core encoding="UTF-8" fieldsTerminatedBy="," linesTerminatedBy="\\n" fieldsEnclosedBy="&quot;" ignoreHeaderLines="1" rowType="http://rs.tdwg.org/dwc/terms/Occurrence">
  <files><location>occurrence.csv</location></files>
  <id index="0"/>
${fields.map((f, i) => `  <field index="${i}" term="${f.value}"/>`).join('\n')}
 </core>
</archive>
`,
      'eml.xml': eml({ manifest, ofKind, rows }),
    };
    for (const [name, text] of Object.entries(files)) writeFileSync(join(out, name), text);
    writeFileSync(join(out, 'archive.zip'), zipStore(Object.entries(files)));
    // round-trip: what we wrote must read back identically
    const back = parseCSV(readFileSync(join(out, 'occurrence.csv'), 'utf8'));
    const same = back.length === rows.length && rows.every((r, i) => cols.every(c => String(r[c] ?? '') === back[i][c]));
    if (!same) throw new Error('darwin-core: occurrence.csv does not round-trip');
    return [...Object.keys(files), 'archive.zip', `round-trip ok (${rows.length} rows)`];
  },
};
