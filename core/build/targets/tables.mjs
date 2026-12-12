// Flat tables: one CSV per record kind, every record field as a column; plus covariates.csv, the environment
// records as a tidy table keyed by occurrence (#33).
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
  formats: ['<kind>.csv per record kind; value and context are JSON when not plain text; measurement.csv adds unit and uncertainty, parameter.csv unit and spread (n, min, max, q1, q3, iqr)',
    'covariates.csv: one row per occurrence x environment variable (grid-cell values, with dataset and resolution)'],
  run({ records, ofKind, out }) {
    const kinds = [...new Set(records.map(r => r.kind))].sort();
    for (const k of kinds) {
      const rows = records.filter(r => r.kind === k).map(r => ({ ...r, ...r.provenance, ...extra(r),
        source_system: r.sources[0]?.system, source_id: r.sources[0]?.id, source_iri: r.sources[0]?.iri }));
      const cols = [...COLS.slice(0, 4), ...(EXTRA[k] ?? []), ...COLS.slice(4)];
      writeFileSync(join(out, `${k}.csv`), toCSV(cols, rows));
    }
    const env = ofKind('environment');
    if (env.length) {
      const rows = env.map(r => ({ gbif_occurrence: r.context.gbifOccurrence, variable: r.context.variable, value: r.value,
        unit: r.context.unit, scope: r.context.scope, dataset: r.context.dataset, model: r.context.model ?? '',
        resolution: r.context.resolution, period: r.context.period ?? '', depth: r.context.depth ?? '',
        cell_latitude: r.context.cell?.[0] ?? '', cell_longitude: r.context.cell?.[1] ?? '',
        coordinate_uncertainty_m: r.context.coordinateUncertaintyInMeters ?? '', status: r.status, licence: r.context.licence, id: r.id }))
        .sort((a, b) => a.gbif_occurrence.localeCompare(b.gbif_occurrence) || a.variable.localeCompare(b.variable));
      writeFileSync(join(out, 'covariates.csv'), toCSV(Object.keys(rows[0]), rows));
    }
    return kinds.map(k => `${k}.csv`).concat(env.length ? ['covariates.csv'] : []);
  },
};
