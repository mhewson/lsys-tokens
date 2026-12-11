// Darwin Core text archive (unzipped): occurrence.csv + meta.xml.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCSV, toCSV } from '../lib.mjs';

export default {
  id: 'darwin-core',
  audience: 'Biodiversity tools (GBIF IPT, R rgbif/finch, OpenRefine, any DwC-A reader)',
  formats: ['occurrence.csv', 'meta.xml (DwC-A descriptor; zip the folder to make an archive)'],
  run({ ofKind, out }) {
    const fields = ofKind('field').sort((a, b) => a.context.column - b.context.column);
    const cols = fields.map(f => f.sources[0].id);
    const rows = ofKind('occurrence').map(o => o.context.dwc);
    const csv = toCSV(cols, rows);
    writeFileSync(join(out, 'occurrence.csv'), csv);
    const meta = `<?xml version="1.0" encoding="UTF-8"?>
<archive xmlns="http://rs.tdwg.org/dwc/text/">
 <core encoding="UTF-8" fieldsTerminatedBy="," linesTerminatedBy="\\n" fieldsEnclosedBy="&quot;" ignoreHeaderLines="1" rowType="http://rs.tdwg.org/dwc/terms/Occurrence">
  <files><location>occurrence.csv</location></files>
  <id index="0"/>
${fields.map((f, i) => `  <field index="${i}" term="${f.value}"/>`).join('\n')}
 </core>
</archive>
`;
    writeFileSync(join(out, 'meta.xml'), meta);
    // round-trip: what we wrote must read back identically
    const back = parseCSV(readFileSync(join(out, 'occurrence.csv'), 'utf8'));
    const same = back.length === rows.length && rows.every((r, i) => cols.every(c => String(r[c] ?? '') === back[i][c]));
    if (!same) throw new Error('darwin-core: occurrence.csv does not round-trip');
    return ['occurrence.csv', 'meta.xml', `round-trip ok (${rows.length} rows)`];
  },
};
