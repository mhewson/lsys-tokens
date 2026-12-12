// Flat tables: one CSV per record kind, every record field as a column.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { toCSV } from '../lib.mjs';

const COLS = ['id', 'label', 'kind', 'value', 'type', 'status', 'iss', 'iat', 'retrieved',
  'source_system', 'source_id', 'source_iri', 'definition', 'context'];
// Spread and uncertainty (#40) as their own columns, so a spreadsheet need not parse the context JSON.
const EXTRA = {
  measurement: ['unit', 'uncertainty', 'uncertainty_method'],
  parameter: ['unit', 'n', 'min', 'max', 'q1', 'q3', 'iqr'],
};
const extra = r => ({ unit: r.context.unit, uncertainty: r.context.uncertainty?.value,
  uncertainty_method: r.context.uncertainty?.method,
  ...Object.fromEntries(['n', 'min', 'max', 'q1', 'q3', 'iqr'].map(k => [k, r.context[k]])) });

export default {
  id: 'tables',
  audience: 'Data analysis (R, pandas, spreadsheets, SQL import)',
  formats: ['<kind>.csv per record kind; value and context are JSON when not plain text; measurement.csv adds unit and uncertainty, parameter.csv unit and spread (n, min, max, q1, q3, iqr)'],
  run({ records, out }) {
    const kinds = [...new Set(records.map(r => r.kind))].sort();
    for (const k of kinds) {
      const rows = records.filter(r => r.kind === k).map(r => ({ ...r, ...r.provenance, ...extra(r),
        source_system: r.sources[0]?.system, source_id: r.sources[0]?.id, source_iri: r.sources[0]?.iri }));
      const cols = [...COLS.slice(0, 4), ...(EXTRA[k] ?? []), ...COLS.slice(4)];
      writeFileSync(join(out, `${k}.csv`), toCSV(cols, rows));
    }
    return kinds.map(k => `${k}.csv`);
  },
};
