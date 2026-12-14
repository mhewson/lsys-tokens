// Credits: every measured image's rights holder, licence and links (#48).
// Measurements come from openly licensed images (CC BY 4.0 needs attribution; CC0 gets it as good practice),
// so whoever reuses a measured value can credit the people and institutions whose images it came from.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { refId, toCSV } from '../lib.mjs';

const LICENCES = [
  ['creativecommons.org/licenses/by/4.0', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
  ['creativecommons.org/publicdomain/zero/1.0', 'CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
];
const licence = iri => {
  const hit = LICENCES.find(([k]) => (iri || '').includes(k));
  return hit ? { name: hit[1], url: hit[2] } : { name: iri || 'unknown', url: iri || '' };
};
const md = s => String(s ?? '').replace(/([|*_`[\]\\])/g, '\\$1');

const credit = r => [r.rightsHolder && `© ${md(r.rightsHolder)}`, r.creator && `photo: ${md(r.creator)}`].filter(Boolean).join('; ');

/** Who to credit: rights holder, else creator (sort key and count). */
const who = r => r.rightsHolder || r.creator;

/** One row per measured image, in a stable order (rights holder, then image IRI). */
export function credits({ ofKind, byId }) {
  const byImage = new Map();
  for (const m of ofKind('measurement')) {
    const c = m.context, img = c.image;
    const gbif = m.sources.find(s => s.system === 'GBIF');
    const row = byImage.get(img) ?? byImage.set(img, {
      image: img, rightsHolder: c.rightsHolder ?? '', creator: c.creator ?? '',
      rightsHolderNote: [c.rightsHolder, c.creator].includes('unknown') ? c.note : '',
      licence: licence(c.licence), licenceIri: c.licence, occurrence: gbif?.iri ?? '', basisOfRecord: c.basisOfRecord,
      measurements: new Set(), tokens: new Set(), notCounted: new Set() }).get(img);
    row.measurements.add(m.id);
    const p = refId(c.parameter);
    // a token counts an image only if the parameter lists the measurement (counted and aggregated)
    const listed = p && JSON.stringify(byId.get(p)?.context.measurements ?? []).includes(`{${m.id}}`);
    (listed ? row.tokens : row.notCounted).add(p);
  }
  return [...byImage.values()]
    .map(r => ({ ...r, measurements: [...r.measurements].sort(), tokens: [...r.tokens].sort(),
      notCounted: [...r.notCounted].filter(p => !r.tokens.has(p)).sort() }))
    .sort((a, b) => who(a).localeCompare(who(b), 'en') || a.image.localeCompare(b.image));
}

export default {
  id: 'credits',
  audience: 'Anyone reusing a measured value: attribution for every image it was measured from',
  formats: ['CREDITS.md (per image: © rights holder; photo: creator, licence with link, image, GBIF occurrence, tokens it contributed to)',
    'credits.csv (the same, one row per image)'],
  run({ ofKind, byId, out }) {
    const rows = credits({ ofKind, byId });
    const holders = [...new Set(rows.map(who))];
    const L = ['# Credits', '',
      'Generated from `canonical/measurement.json` by the `credits` target. Do not edit; change the sources and rebuild.', '',
      `Measured values in lsys-tokens are computed from landmarks placed on ${rows.length} openly licensed images by ${holders.length} rights holders. ` +
      'CC BY 4.0 images require this attribution wherever the values are reused; CC0 images are credited as good practice. ' +
      'Each image was used unchanged except for placing landmarks on it (see docs/MEASUREMENT.md); no image is redistributed here.', '',
      '| Credit | Licence | Image | GBIF occurrence | Contributed to |', '|---|---|---|---|---|',
      ...rows.map(r => `| ${credit(r)}${r.rightsHolderNote ? ` (${md(r.rightsHolderNote)})` : ''} | ` +
        `[${r.licence.name}](${r.licence.url}) | [image](${r.image}) | ${r.occurrence ? `[${r.occurrence.split('/').pop()}](${r.occurrence})` : ''} | ` +
        [...r.tokens.map(t => `\`${t}\``), ...r.notCounted.map(t => `\`${t}\` (measured, not counted)`)].join(', ') + ' |'),
      ''];
    writeFileSync(join(out, 'CREDITS.md'), L.join('\n'));
    writeFileSync(join(out, 'credits.csv'), toCSV(
      ['rightsHolder', 'creator', 'licence', 'licenceIri', 'image', 'occurrence', 'basisOfRecord', 'tokens', 'notCounted', 'measurements'],
      rows.map(r => ({ ...r, licence: r.licence.name, tokens: r.tokens.join(' '), notCounted: r.notCounted.join(' '),
        measurements: r.measurements.join(' ') }))));
    return ['CREDITS.md', 'credits.csv', `${rows.length} images, ${holders.length} rights holders`];
  },
};
