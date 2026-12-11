# lsys-tokens v0.2

Public plant vocabularies → one canonical schema → semantic tokens → L-system plants.

Run: `python3 pipeline.py` (needs internet access to api.gbif.org; Python standard library only).

## Flow
- **Intake:** `raw/po.obo` (Plant Ontology, 2026-01-09 release), `raw/dwc_terms.csv` (Darwin Core term list), GBIF API (taxa, Washington record counts, 15 specimen records).
- **Canonical:** `out/canonical.json`. Every record has the same shape: id, label, kind, value, type, definition, sources, provenance (`iss`/`iat`, borrowed from JWT), status, context (borrowed from OpenFeature).
- **Alias layer:** our name → source term. Lookup order: PO term name, then PO EXACT synonym (`status: active`), then a hand mapping in `HAND_ALIASES` (`status: unverified`, `iss: hand-mapping`). Each alias is a `kind: alias` record whose value is a DTCG reference to the structure token (e.g. `alias.rachis` → `{structure.leaf-rachis}`), with the SKOS match type and the reasoning in `definition`.
- **Semantic angle tokens:** each species has per-structure angle tokens (`lsystem.<sp>.angle.<structure>`) and a `turns` token that binds each turn symbol pair (`+ -`, `< >`) to one angle token by DTCG reference. The pipeline fails if a grammar uses a turn symbol that isn't bound.
- **Exports:** `out/tokens.dtcg.json` (DTCG), `out/occurrences.dwc.csv` (Darwin Core), `out/viewer.html` (reads the tokens).

## Honest status
- Structure terms and taxa come from public sources (`status: active`).
- L-system grammars, angles and iterations are hand estimates (`status: unverified`). They are not measured data.
- The rachis alias is a judgement call (`status: unverified`): PO has no bare "rachis", only leaf rachis (PO:0020055) plus "inflorescence rachis" synonyms on other terms.

## Gaps found (v0.3 candidates)
1. ~~"rachis" is not a Plant Ontology term name.~~ Done in v0.2 (alias layer).
2. ~~One `angle` token does two jobs.~~ Done in v0.2 (per-structure angle tokens).
3. **No measured morphology yet.** Pull branching angles from trait data or measure specimen images, then flip parameters from `unverified` to `active` with real provenance.
4. **The Darwin Core round-trip test is shallow.** It only re-reads its own export. A real test would import a DwC archive and export it again unchanged.
5. **CIDOC-CRM export not started.** The bridge: herbarium specimens are both museum objects and occurrence records.
6. **Split angles still share one value.** v0.2 kept the v0.1 numbers, so the two angles in each species are equal (fern 14/14, bracken 55/55, fir 72/72). The sword fern's pinnae at 14° are clearly too narrow. The tokens can now differ; they need real values (see gap 3).
7. **Only one hand alias so far,** and its SKOS match type (`closeMatch`) is our own call. Worth checking other names we use (e.g. "frond", "pinna", "pinnule", "needle") against PO the same way.

## Changelog
- **v0.2** (2026-12): Alias layer (`kind: alias` records; `rachis` → `leaf rachis`, PO:0020055, hand mapping, unverified). The PO parser now reads synonyms. The single `angle` token per species is split into per-structure tokens (`frond-spread`, `pinna-divergence`, `pinnule-divergence`, `branch-divergence`, `needle-divergence`), with a `turns` token mapping symbols to them; the grammars use `< >` for the second structure. The viewer has one slider per angle token, plus turn and alias tables. Values are unchanged, and each plant draws exactly as in v0.1 (checked). Schema version 0.2.
- **v0.1**: First pipeline: PO + DwC + GBIF intake, canonical schema, DTCG and DwC exports, L-system viewer.
