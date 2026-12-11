// Flat tables: one CSV per record kind, every record field as a column.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { toCSV } from '../lib.mjs';

const COLS = ['id', 'label', 'kind', 'value', 'type', 'status', 'iss', 'iat', 'retrieved',
  'source_system', 'source_id', 'source_iri', 'definition', 'context'];

export default {
  id: 'tables',
  audience: 'Data analysis (R, pandas, spreadsheets, SQL import)',
  formats: ['<kind>.csv per record kind; value and context are JSON when not plain text'],
  run({ records, out }) {
    const kinds = [...new Set(records.map(r => r.kind))].sort();
    for (const k of kinds) {
      const rows = records.filter(r => r.kind === k).map(r => ({ ...r, ...r.provenance,
        source_system: r.sources[0]?.system, source_id: r.sources[0]?.id, source_iri: r.sources[0]?.iri }));
      writeFileSync(join(out, `${k}.csv`), toCSV(COLS, rows));
    }
    return kinds.map(k => `${k}.csv`);
  },
};
