// Flat tables: one CSV per record kind, every record field as a column; plus covariates.csv, the environment
// records as a tidy table keyed by occurrence (#33); and prediction-comparison.csv, each model prediction beside the
// parameter it concerns, both statuses visible (#72).
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toCSV, refId } from '../lib.mjs';

const COLS = ['id', 'label', 'kind', 'value', 'type', 'status', 'iss', 'iat', 'retrieved',
  'source_system', 'source_id', 'source_iri', 'definition', 'context'];
// Spread and uncertainty (#40) as their own columns, so a spreadsheet need not parse the context JSON.
const EXTRA = {
  measurement: ['unit', 'uncertainty', 'uncertainty_method'],
  parameter: ['unit', 'basis', 'n', 'uncertainty', 'uncertainty_method', 'min', 'max', 'q1', 'q3', 'iqr'],
  prediction: ['basis', 'uncertainty', 'uncertainty_method'],
};
// How much to trust a value (#116, decision 0058): derived from fields already stored, so no record shape changes.
// A parameter is measured (active: >= 5 images), provisional (some images, unverified) or hand-set (n = 0).
// Its uncertainty is half the IQR of the per-image medians (0025's method, one level up), only from 5 images; below
// that the reason is written in the method column instead of a blank. A prediction's is the model's residual SE.
const trust = r => {
  if (r.kind === 'prediction') return { basis: 'predicted', uncertainty: r.context.model?.fit?.RSE, uncertainty_method: 'model-residual-se' };
  if (r.kind !== 'parameter') return {};
  const n = r.context.n ?? 0;
  const basis = r.status === 'active' ? 'measured' : n > 0 ? 'provisional' : 'hand-set';
  if (n >= 5 && r.context.iqr !== undefined) return { basis, n, uncertainty: Math.round(r.context.iqr / 2 * 100) / 100, uncertainty_method: 'half-iqr-of-image-medians' };
  return { basis, n, uncertainty: '', uncertainty_method: n === 0 ? 'none: n=0' : `none: n=${n}, fewer than 5 images` };
};
const extra = r => ({ unit: r.context.unit, uncertainty: r.context.uncertainty?.value,
  uncertainty_method: r.context.uncertainty?.method,
  ...Object.fromEntries(['min', 'max', 'q1', 'q3', 'iqr'].map(k => [k, r.context[k]])), ...trust(r) });

// Licence and citation that travel with the CSVs (#123). Version read from CITATION.cff so it never drifts.
const cff = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../../CITATION.cff'), 'utf8');
const version = cff.match(/^version:\s*(\S+)/m)[1], year = cff.match(/^date-released:\s*"?(\d{4})/m)[1];
const LICENCE_AND_CITATION = `lsys-tokens tables: licence and citation

Licence
  What this project contributes (the schema, computed measurements and parameters, grammars, hand estimates,
  and the selection and arrangement of the data) is CC BY 4.0: https://creativecommons.org/licenses/by/4.0/legalcode
  Third-party records passed through unchanged keep their own licence, rights holder and citation; every image
  and occurrence is listed in core/dist/credits/CREDITS.md in the repository. Occurrence records under CC BY-NC are
  left out. Details: https://github.com/mhewson/lsys-tokens/blob/main/LICENSE-DATA.md

How to cite (there is no DOI yet, so cite the version you downloaded)
  Hewson, M. (${year}). lsys-tokens: semantic design tokens for L-system plant models, built from plant
  vocabularies and measured specimens (version ${version}) [Data set]. https://github.com/mhewson/lsys-tokens
  If you reuse a measurement, also credit the photographers listed in the credits file.

Reading the tables
  Values with status "unverified" are hand estimates, not measurements. Each row carries its provenance columns
  (iss, iat, retrieved, source_system, source_id, source_iri).
`;

export default {
  id: 'tables',
  audience: 'Data analysis (R, pandas, spreadsheets, SQL import)',
  formats: ['<kind>.csv per record kind; value and context are JSON when not plain text; measurement.csv adds unit and uncertainty, parameter.csv unit, basis (measured, provisional, hand-set), n, uncertainty and its method, and spread (min, max, q1, q3, iqr); prediction.csv basis and uncertainty (#116)',
    'covariates.csv: one row per occurrence x environment variable (grid-cell values, with dataset and resolution)',
    'LICENCE-AND-CITATION.txt: the licence and a copy-paste citation, for the CSVs to travel with (#123)',
    'prediction-comparison.csv: one row per model prediction beside its parameter (value, status, measured median, n), with the model\'s fit'],
  run({ records, ofKind, byId, out }) {
    const kinds = [...new Set(records.map(r => r.kind))].sort();
    for (const k of kinds) {
      const rows = records.filter(r => r.kind === k).map(r => ({ ...r, ...r.provenance, ...extra(r),
        source_system: r.sources[0]?.system, source_id: r.sources[0]?.id, source_iri: r.sources[0]?.iri }));
      const cols = [...COLS.slice(0, 4), ...(EXTRA[k] ?? []), ...COLS.slice(4)];
      writeFileSync(join(out, `${k}.csv`), toCSV(cols, rows));
    }
    const env = ofKind('environment');
    if (env.length) {
      const rows = env.map(r => ({ gbif_occurrence: byId.get(refId(r.context.occurrence))?.sources.find(s => s.system === 'GBIF')?.id ?? '', occurrence: refId(r.context.occurrence), variable: r.context.variable, value: r.value,
        unit: r.context.unit, scope: r.context.scope, dataset: r.context.dataset, model: r.context.model ?? '',
        resolution: r.context.resolution, period: r.context.period ?? '', depth: r.context.depth ?? '',
        cell_latitude: r.context.cell?.[0] ?? '', cell_longitude: r.context.cell?.[1] ?? '',
        coordinate_uncertainty_m: r.context.coordinateUncertaintyInMeters ?? '', status: r.status, licence: r.context.licence, id: r.id }))
        .sort((a, b) => a.gbif_occurrence.localeCompare(b.gbif_occurrence) || a.variable.localeCompare(b.variable));
      writeFileSync(join(out, 'covariates.csv'), toCSV(Object.keys(rows[0]), rows));
    }
    const preds = ofKind('prediction');
    if (preds.length) {
      const rows = preds.map(r => {
        const p = byId.get(refId(r.context.parameter)), c = p.context;
        const measured = p.status === 'active' ? p.value : c.measuredMedian ?? '';
        return { parameter: p.id, parameter_value: p.value, parameter_status: p.status, n_measured: c.n ?? 0,
          measured_median: measured, predicted: r.value, predicted_status: r.status,
          predicted_minus_parameter: Math.round((r.value - p.value) * 10) / 10, unit: r.context.unit,
          model_r2: r.context.model.fit.R2, model_rse: r.context.model.fit.RSE, model: r.context.model.citation, prediction: r.id };
      }).sort((a, b) => a.parameter.localeCompare(b.parameter));
      writeFileSync(join(out, 'prediction-comparison.csv'), toCSV(Object.keys(rows[0]), rows));
    }
    writeFileSync(join(out, 'LICENCE-AND-CITATION.txt'), LICENCE_AND_CITATION);
    return kinds.map(k => `${k}.csv`).concat(env.length ? ['covariates.csv'] : [], preds.length ? ['prediction-comparison.csv'] : [], ['LICENCE-AND-CITATION.txt']);
  },
};
