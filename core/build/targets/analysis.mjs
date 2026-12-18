// One tidy table for R / pandas users (#41): every measurement joined with its occurrence, taxon, environment
// covariates (#33) and the parameter it measures, plus a Frictionless Data Package describing every column.
// Reads only canonical. Missing values are empty strings, never guessed (decision 0034).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { refId, toCSV } from '../lib.mjs';

// Environment variable (environment record context.variable) -> column. Named by meaning and unit.
const ENV = {
  'annual-mean-temperature': 'annual_mean_temperature_c',
  'annual-precipitation': 'annual_precipitation_mm',
  'soil-ph-0-30cm': 'soil_ph_0_30cm',
};

// name, Frictionless type, unit ('' when none), source kind, description
const FIELDS = [
  ['measurement_id', 'string', '', 'measurement', 'Canonical id of the measurement record (primary key).'],
  ['quantity', 'string', '', 'measurement', 'What was measured (docs/MEASUREMENT.md), e.g. frond-spread.'],
  ['value', 'number', 'deg', 'measurement', 'The measured angle, computed from landmarks under the protocol.'],
  ['counted', 'boolean', '', 'measurement', 'Whether this measurement counts toward its parameter\'s aggregate (screening order, one image per occurrence).'],
  ['protocol', 'string', '', 'measurement', 'Measurement protocol version (docs/MEASUREMENT.md).'],
  ['annotator', 'string', '', 'measurement', 'Who placed the landmarks (provenance iss).'],
  ['annotated_on', 'date', '', 'measurement', 'When the landmarks were placed (provenance iat).'],
  ['image', 'string', '', 'measurement', 'IRI of the measured image.'],
  ['image_licence', 'string', '', 'measurement', 'Licence of the measured image (CC0 or CC BY 4.0).'],
  ['image_rights_holder', 'string', '', 'measurement', 'Rights holder to credit for the image.'],
  ['basis_of_record', 'string', '', 'measurement', 'Darwin Core basisOfRecord of the occurrence, as GBIF gives it.'],
  ['gbif_occurrence', 'string', '', 'measurement', 'GBIF occurrence key of the photographed or pressed plant.'],
  ['taxon', 'string', '', 'taxon', 'Scientific name with authorship, from the GBIF backbone.'],
  ['taxon_gbif_key', 'string', '', 'taxon', 'GBIF backbone taxon key.'],
  ['decimal_latitude', 'number', 'deg', 'occurrence', 'Occurrence latitude (WGS84), from its occurrence record, else from its environment records\' query point.'],
  ['decimal_longitude', 'number', 'deg', 'occurrence', 'Occurrence longitude (WGS84), as for decimal_latitude.'],
  ['coordinate_uncertainty_m', 'number', 'm', 'occurrence', 'Coordinate uncertainty in metres, where the occurrence gives one.'],
  ['event_date', 'string', '', 'occurrence', 'Darwin Core eventDate as published (may be a year, month or day); empty while the occurrence has no canonical occurrence record.'],
  ['annual_mean_temperature_c', 'number', 'Cel', 'environment', 'Annual mean air temperature 1991-2020 in the 10 km model cell (CMIP6 MRI-AGCM3-2-S via Open-Meteo). A grid-cell value, not a site measurement.'],
  ['annual_precipitation_mm', 'number', 'mm', 'environment', 'Annual precipitation 1991-2020 in the 10 km model cell (CMIP6 MRI-AGCM3-2-S via Open-Meteo). A grid-cell value, not a site measurement.'],
  ['soil_ph_0_30cm', 'number', 'pH', 'environment', 'Soil pH in water, 0-30 cm thickness-weighted mean, SoilGrids 2.0 250 m cell. A grid-cell value, not a site measurement.'],
  ['parameter_id', 'string', '', 'parameter', 'Canonical id of the L-system parameter this measurement informs.'],
  ['structure_term', 'string', '', 'structure', 'Plant Ontology term of the structure the parameter is about.'],
  ['structure_label', 'string', '', 'structure', 'Name of that structure.'],
  ['parameter_value', 'number', 'deg', 'parameter', 'The parameter\'s current value: the measured median when active, else the hand estimate.'],
  ['parameter_status', 'string', '', 'parameter', 'active (from at least 5 counted images) or unverified (hand estimate).'],
  ['parameter_measured_median', 'number', 'deg', 'parameter', 'Median of per-image medians of the counted measurements (equals parameter_value when active).'],
  ['parameter_n', 'integer', '', 'parameter', 'Number of counted images behind the parameter\'s median.'],
];

const blank = v => (v === undefined || v === null ? '' : v);

export default {
  id: 'analysis',
  audience: 'Researchers in R or Python wanting one joined table (readr, pandas, frictionless)',
  formats: ['observations.csv: one row per measurement, joined with occurrence, taxon, environment and parameter',
    'datapackage.json: Frictionless Data Package (column types, units, descriptions, source kind, licence, sources)'],
  run({ manifest, byId, ofKind, out }) {
    const env = new Map();  // gbif key -> environment records
    for (const r of ofKind('environment')) {
      const k = byId.get(refId(r.context.occurrence))?.sources.find(s => s.system === 'GBIF')?.id;
      env.set(k, [...(env.get(k) ?? []), r]);
    }
    const rows = ofKind('measurement').map(m => {
      const c = m.context;
      const gbif = m.sources.find(s => s.system === 'GBIF')?.id ?? '';
      const occ = byId.get(`occurrence.gbif-${gbif}`);
      const e = env.get(gbif) ?? [];
      const taxon = byId.get(refId(c.taxon));
      const p = byId.get(refId(c.parameter));
      const st = p && byId.get(refId(p.context.structure));
      const median = p ? (p.status === 'active' ? p.value : p.context.measuredMedian) : undefined;
      const row = {
        measurement_id: m.id, quantity: c.quantity, value: m.value, counted: c.counted, protocol: c.protocol,
        annotator: m.provenance.iss, annotated_on: m.provenance.iat, image: c.image, image_licence: c.licence,
        image_rights_holder: c.rightsHolder, image_creator: c.creator, basis_of_record: c.basisOfRecord, gbif_occurrence: gbif,
        taxon: taxon?.label, taxon_gbif_key: taxon?.value,
        decimal_latitude: occ?.context.dwc?.decimalLatitude ?? e[0]?.context.coordinates?.[0],
        decimal_longitude: occ?.context.dwc?.decimalLongitude ?? e[0]?.context.coordinates?.[1],
        coordinate_uncertainty_m: occ?.context.dwc?.coordinateUncertaintyInMeters ?? e[0]?.context.coordinateUncertaintyInMeters,
        event_date: occ?.context.dwc?.eventDate,
        parameter_id: p?.id, structure_term: st?.value, structure_label: st?.label,
        parameter_value: p?.value, parameter_status: p?.status, parameter_measured_median: median, parameter_n: p?.context.n,
      };
      for (const r of e) if (ENV[r.context.variable]) row[ENV[r.context.variable]] = r.value;
      return Object.fromEntries(FIELDS.map(([name]) => [name, blank(row[name])]));
    }).sort((a, b) => a.measurement_id.localeCompare(b.measurement_id));
    writeFileSync(join(out, 'observations.csv'), toCSV(FIELDS.map(f => f[0]), rows));

    const src = manifest.sources;
    const pkg = {
      profile: 'tabular-data-package',
      name: 'lsys-tokens-observations',
      title: 'lsys-tokens: plant measurements joined with occurrence, environment and parameter',
      description: 'One row per landmark measurement of an openly licensed specimen or field image, joined with its GBIF '
        + 'occurrence, taxon, environment covariates (grid-cell values, not site measurements) and the L-system parameter '
        + `it informs. Generated from lsys-tokens canonical schema ${manifest.schemaVersion}, data ${manifest.dataVersion}; see docs/TARGETS.md. `
        + 'Cite the image rights holders (image_rights_holder) and the sources listed here.',
      version: manifest.dataVersion, // a data package's version is the data's, not the schema's (decision 0064)
      homepage: 'https://github.com/mhewson/lsys-tokens',
      licenses: [{ name: 'CC-BY-4.0', path: 'https://creativecommons.org/licenses/by/4.0/',
        title: 'Creative Commons Attribution 4.0: the licence of the data lsys-tokens contributes (LICENSE-DATA.md). Every row here comes from CC0 or CC BY 4.0 inputs (images, SoilGrids, Open-Meteo CMIP6 data), so none is more restrictive; cite as in CITATION.cff and keep the image rights holders.' }],
      sources: [
        { title: 'GBIF occurrences and media (measured images)', path: 'https://www.gbif.org/' },
        { title: 'GBIF Backbone Taxonomy', path: 'https://www.gbif.org/dataset/d7dddbf4-2cf0-4f39-9b2a-bb099caae36c' },
        { title: 'Plant Ontology', path: 'http://purl.obolibrary.org/obo/po.owl' },
        ...(src.environment ? [{ title: `Environment covariates: ${src.environment.version}`, path: src.environment.url.split(' ; ')[0],
          description: src.environment.citation }] : []),
      ],
      resources: [{
        name: 'observations', path: 'observations.csv', profile: 'tabular-data-resource', format: 'csv',
        mediatype: 'text/csv', encoding: 'utf-8',
        schema: {
          fields: FIELDS.map(([name, type, unit, kind, description]) => ({ name, type, description,
            ...(unit ? { unit } : {}), sourceKind: kind, ...(name === 'measurement_id' ? { constraints: { required: true, unique: true } } : {}) })),
          missingValues: [''], primaryKey: 'measurement_id',
        },
      }],
    };
    writeFileSync(join(out, 'datapackage.json'), JSON.stringify(pkg, null, 1) + '\n');
    return ['observations.csv', 'datapackage.json', `${rows.length} rows`];
  },
};
