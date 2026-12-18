// The tables output, offered as downloads (#123). URLs come from the package contract (`dist/tables/*`); Vite copies
// each file into the build with a relative URL, so the links work on the hosted page and locally. test/downloads.mjs
// fails if a table in dist/tables is missing here.
import alias from '@lsys-tokens/core/dist/tables/alias.csv?url';
import covariates from '@lsys-tokens/core/dist/tables/covariates.csv?url';
import environment from '@lsys-tokens/core/dist/tables/environment.csv?url';
import field from '@lsys-tokens/core/dist/tables/field.csv?url';
import example from '@lsys-tokens/core/dist/tables/example.csv?url';
import view from '@lsys-tokens/core/dist/tables/view.csv?url';
import binding from '@lsys-tokens/core/dist/tables/binding.csv?url';
import measurement from '@lsys-tokens/core/dist/tables/measurement.csv?url';
import occurrence from '@lsys-tokens/core/dist/tables/occurrence.csv?url';
import parameter from '@lsys-tokens/core/dist/tables/parameter.csv?url';
import part from '@lsys-tokens/core/dist/tables/part.csv?url';
import plant from '@lsys-tokens/core/dist/tables/plant.csv?url';
import predictionComparison from '@lsys-tokens/core/dist/tables/prediction-comparison.csv?url';
import prediction from '@lsys-tokens/core/dist/tables/prediction.csv?url';
import quality from '@lsys-tokens/core/dist/tables/quality.csv?url';
import slot from '@lsys-tokens/core/dist/tables/slot.csv?url';
import state from '@lsys-tokens/core/dist/tables/state.csv?url';
import structure from '@lsys-tokens/core/dist/tables/structure.csv?url';
import taxon from '@lsys-tokens/core/dist/tables/taxon.csv?url';
import tokensJson from '@lsys-tokens/core/dist/design-tokens/tokens.dtcg.json?url';
import dwcArchive from '@lsys-tokens/core/dist/darwin-core/archive.zip?url';
import licence from '@lsys-tokens/core/dist/tables/LICENCE-AND-CITATION.txt?url';
import { zip } from '@/lib/zip';

export const tables: { file: string; url: string; note: string }[] = [
  { file: 'parameter.csv', url: parameter, note: 'measured and hand-set parameters, with spread' },
  { file: 'measurement.csv', url: measurement, note: 'individual landmark measurements' },
  { file: 'taxon.csv', url: taxon, note: 'species' },
  { file: 'occurrence.csv', url: occurrence, note: 'GBIF occurrences used' },
  { file: 'covariates.csv', url: covariates, note: 'environment values per occurrence' },
  { file: 'environment.csv', url: environment, note: 'environment records' },
  { file: 'prediction-comparison.csv', url: predictionComparison, note: 'model predictions beside parameters' },
  { file: 'prediction.csv', url: prediction, note: 'model predictions' },
  { file: 'structure.csv', url: structure, note: 'plant structures (Plant Ontology)' },
  { file: 'state.csv', url: state, note: 'states' },
  { file: 'field.csv', url: field, note: 'fields' },
  { file: 'alias.csv', url: alias, note: 'our names mapped to source terms' },
  { file: 'quality.csv', url: quality, note: 'quality records' },
  { file: 'binding.csv', url: binding, note: 'L-system turn and part symbols (unverified)' },
  { file: 'part.csv', url: part, note: 'plant parts (unverified)' },
  { file: 'plant.csv', url: plant, note: 'which parts a taxon uses and what fills each prop (unverified)' },
  { file: 'example.csv', url: example, note: 'worked examples of a part: choices only (unverified)' },
  { file: 'view.csv', url: view, note: 'which records and fields a consumer sees (unverified)' },
  { file: 'slot.csv', url: slot, note: 'places in a part that hold other parts' },
];
/** Other formats of the same data, for tool users. Each says what it is for (docs/TARGETS.md). */
export const formats: { file: string; url: string; note: string }[] = [
  { file: 'tokens.dtcg.json', url: tokensJson, note: 'design tokens (W3C format) for design and build tools; licence in the zip below or the licence file' },
  { file: 'darwin-core-archive.zip', url: dwcArchive, note: 'Darwin Core archive for GBIF IPT, R and OpenRefine; the licence and citation are in its eml.xml' },
];
export const licenceFile = { file: 'LICENCE-AND-CITATION.txt', url: licence };

/** Every table plus the licence and citation file, as one ZIP blob. */
export async function allAsZip(): Promise<Blob> {
  const files = await Promise.all([...tables, licenceFile].map(async f => {
    const r = await fetch(f.url);
    if (!r.ok) throw new Error(`${f.file}: HTTP ${r.status}`);
    return { name: f.file, data: new Uint8Array(await r.arrayBuffer()) };
  }));
  return new Blob([zip(files) as BlobPart], { type: 'application/zip' });
}
