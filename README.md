# lsys-tokens v0.1

Public plant vocabularies → one canonical schema → semantic tokens → L-system plants.

Run: `python3 pipeline.py` (needs internet access to api.gbif.org; Python standard library only).

## Flow
- **Intake:** `raw/po.obo` (Plant Ontology, 2026-01-09 release), `raw/dwc_terms.csv` (Darwin Core term list), GBIF API (taxa, Washington record counts, 15 specimen records).
- **Canonical:** `out/canonical.json`. Every record has the same shape: id, label, kind, value, type, definition, sources, provenance (`iss`/`iat`, borrowed from JWT), status, context (borrowed from OpenFeature).
- **Exports:** `out/tokens.dtcg.json` (DTCG), `out/occurrences.dwc.csv` (Darwin Core), `out/viewer.html` (reads the tokens).

## Honest status
- Structure terms and taxa come from public sources (`status: active`).
- L-system grammars, angles and iterations are hand estimates (`status: unverified`). They are not measured data.

## Gaps found (v0.2 candidates)
1. **"rachis" is not a Plant Ontology term name.** The intake reports it missing. Map it to the correct PO term, or add an alias layer.
2. **One `angle` token does two jobs.** In the sword fern it sets both how far the fronds fan out and how far the pinnae stick out, which are really different structures. Split it into per-structure tokens (e.g. `angle.frond-spread`, `angle.pinna-divergence`), the same way a design system splits a raw value into semantic tokens.
3. **No measured morphology yet.** Pull branching angles from trait data or measure specimen images, then flip parameters from `unverified` to `active` with real provenance.
4. **The Darwin Core round-trip test is shallow.** It only re-reads its own export. A real test would import a DwC archive and export it again unchanged.
5. **CIDOC-CRM export not started.** The bridge: herbarium specimens are both museum objects and occurrence records.
