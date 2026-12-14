# Licences and how upstream terms carry through

Decision 0040. Data: CC BY 4.0 ([LICENSE-DATA.md](../LICENSE-DATA.md)). Code: MIT ([LICENSE](../LICENSE)). Citation: [CITATION.cff](../CITATION.cff). Not legal advice; read 2026-12-14 from the repo's own snapshots, not from the licensors' sites (the session could not reach them).

## Rule

CC BY 4.0 is claimed only for what lsys-tokens contributes. A record passed through from a source keeps that source's licence, rights holder and citation on the row, exactly as received, so the compilation never relicenses someone else's work. Attribution survives because the credits travel with the data (`dist/credits/`, `license`/`rightsHolder` columns, `eml.xml`).

## Per source

| Source | Licence | What we do | Verdict |
|---|---|---|---|
| Plant Ontology (`po.obo`, release 2026-01-09) | CC BY 4.0 (`dct:license` in the file header) | Terms and definitions reused with PO IRIs and version kept as provenance | Compatible; keep attribution to Planteome / PO |
| Darwin Core terms (tdwg/dwc) | Not stated in the snapshot; TDWG publishes its standards under CC BY 4.0 | Term names, labels, definitions | Believed compatible; **owner to confirm** on the tdwg/dwc repository |
| GBIF occurrences (API) | Per record: CC0 1.0 (19), CC BY 4.0 (16), CC BY-NC 4.0 (6) of 41 | Passed through with licence, rights holder, citation | CC0 and CC BY compatible. **CC BY-NC rows are not**; see below |
| GBIF Backbone Taxonomy | CC BY 4.0 per GBIF | Names, ranks | Compatible |
| UWB herbarium DwC-A (`dwca`) | CC BY 4.0 (`source.json`) | Outside-archive round-trip check | Compatible |
| Measured images (GBIF media) | 17 CC BY 4.0, 4 CC0 (`credits.csv`) | Only landmarks and derived numbers are kept, images are not redistributed; creator and rights holder credited | Compatible |
| SoilGrids 2.0 (ISRIC) | CC BY 4.0 | Grid-cell values, cited | Compatible |
| Open-Meteo climate API, from MRI-AGCM3-2-S (CMIP6) | Recorded as CC BY 4.0 | Grid-cell values, cited | **Uncertain**: see below |
| Hand-set grammars, angles, qualities | Ours | `unverified` | CC BY 4.0 |

## Rows that are not CC BY 4.0, for the owner to decide

1. **Six CC BY-NC 4.0 occurrences**, no rights holder given: `occurrence.gbif-5052323515`, `-6490984875`, `-6490986767`, `-6490987389`, `-6490992748`, `-6555640337` (listed with licence in `dist/credits/occurrence-credits.csv`). They are in `occurrence.csv`, the DwC-A, JSON-LD and tables. None has a measurement (every measured image is CC0 or CC BY), so `analysis/` and the measured values are unaffected. Today they stay, flagged with their own licence, so the dataset as a whole is "CC BY 4.0 plus these rows". Options: keep and flag (current), or drop them from every output (a later issue; changes record counts).
2. **Open-Meteo.** Open-Meteo's own pages (not read here) are said to restrict the free API to non-commercial use, while its data is CC BY 4.0. The underlying MRI CMIP6 output may carry a different licence from the one recorded in `core/sources/environment/source.json`. Check both before relying on `covariates` for anything beyond attribution-only reuse. The datapackage and credits say CC BY 4.0 only as far as `source.json` does.
3. **Darwin Core terms**: confirm the CC BY 4.0 above.
4. **No full licence text is vendored**: the legal code is linked, not copied, because the session could not fetch it.
5. **Author line**: CITATION.cff names Michael Hewson with no ORCID or affiliation; add if wanted. A DOI per release is the Zenodo issue (#122).
