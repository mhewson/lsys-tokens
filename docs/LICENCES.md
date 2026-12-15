# Licences and how upstream terms carry through

Decision 0040. Data: CC BY 4.0 ([LICENSE-DATA.md](../LICENSE-DATA.md)). Code: MIT ([LICENSE](../LICENSE)). Citation: [CITATION.cff](../CITATION.cff). Not legal advice; read 2026-12-14 from the repo's own snapshots, not from the licensors' sites (the session could not reach them).

## Rule

CC BY 4.0 is claimed only for what lsys-tokens contributes. A record passed through from a source keeps that source's licence, rights holder and citation on the row, exactly as received, so the compilation never relicenses someone else's work. Attribution survives because the credits travel with the data (`dist/credits/`, `license`/`rightsHolder` columns, `eml.xml`).

## Per source

| Source | Licence | What we do | Verdict |
|---|---|---|---|
| Plant Ontology (`po.obo`, release 2026-01-09) | CC BY 4.0 (`dct:license` in the file header) | Terms and definitions reused with PO IRIs and version kept as provenance | Compatible; keep attribution to Planteome / PO |
| Darwin Core terms (tdwg/dwc) | Not stated in the snapshot; TDWG publishes its standards under CC BY 4.0 | Term names, labels, definitions | Believed compatible; **owner to confirm** on the tdwg/dwc repository |
| GBIF occurrences (API) | Per record: CC0 1.0, CC BY 4.0 or CC BY-NC 4.0 (6 of 41 were NC; 35 kept) | Passed through with licence, rights holder, citation; **CC BY-NC records are dropped at intake** (decision 0042) | CC0 and CC BY compatible; CC BY-NC left out |
| GBIF Backbone Taxonomy | CC BY 4.0 per GBIF | Names, ranks | Compatible |
| UWB herbarium DwC-A (`dwca`) | CC BY 4.0 (`source.json`) | Outside-archive round-trip check | Compatible |
| Measured images (GBIF media) | 17 CC BY 4.0, 4 CC0 (`credits.csv`) | Only landmarks and derived numbers are kept, images are not redistributed; creator and rights holder credited | Compatible |
| SoilGrids 2.0 (ISRIC) | CC BY 4.0 | Grid-cell values, cited | Compatible |
| Open-Meteo climate API, from MRI-AGCM3-2-S (CMIP6) | Recorded as CC BY 4.0 | Grid-cell values, cited | **Uncertain**: see below |
| Hand-set grammars, angles, qualities | Ours | `unverified` | CC BY 4.0 |

## Open questions

1. **CC BY-NC occurrences: dropped (#127, decision 0042).** Six GBIF records (`occurrence.gbif-5052323515`, `-6490984875`, `-6490986767`, `-6490987389`, `-6490992748`, `-6555640337`) were CC BY-NC 4.0 with no rights holder. `core/intake/gbif.py` now skips any occurrence whose licence contains `by-nc`, and the validator rule `occurrence-licence` fails any that gets through. The saved GBIF responses still hold them, so the filter is reproducible; the canonical set and every output have 35 occurrences. None had a measurement, so `analysis/` is unchanged.
2. **Open-Meteo.** Open-Meteo's own pages (not read here) are said to restrict the free API to non-commercial use, while its data is CC BY 4.0. The underlying MRI CMIP6 output may carry a different licence from the one recorded in `core/sources/environment/source.json`. Check both before relying on `covariates` for anything beyond attribution-only reuse. The datapackage and credits say CC BY 4.0 only as far as `source.json` does.
3. **Darwin Core terms**: confirm the CC BY 4.0 above.
4. **No full licence text is vendored**: the legal code is linked, not copied, because the session could not fetch it.
5. **Author line**: CITATION.cff names Michael Hewson with no ORCID or affiliation; add if wanted. A DOI per release is the Zenodo issue (#122).
