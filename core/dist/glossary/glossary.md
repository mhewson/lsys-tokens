# lsys-tokens glossary

Generated from `canonical/` (schema 0.4) by the `glossary` target. Do not edit; change the sources and rebuild.

9 terms and 5 aliases. Status `unverified` means a hand estimate or judgement call; `active` means taken from a public source or measured. Quoted source definitions keep their ontology's wording and licence.

## Gap map

Where each term is used. ⚠️ marks a term defined but used nowhere, or used but measured nowhere.

| Term | Kind | Status | Symbol | Plants | Parameters | Measured |
|---|---|---|---|---|---|---|
| [branch](#structure-branch) ⚠️ | structure | active | `[` | *Polystichum munitum (Kaulf.) C.Presl*, *Pseudotsuga menziesii (Mirb.) Franco*, *Pteridium aquilinum (L.) Kuhn* | 1 | used, measured nowhere |
| [compound leaf](#structure-compound-leaf) ⚠️ | structure | active | `C` |  | 0 | defined, used nowhere |
| [leaf](#structure-leaf) | structure | active | `L` | *Polystichum munitum (Kaulf.) C.Presl*, *Pseudotsuga menziesii (Mirb.) Franco*, *Pteridium aquilinum (L.) Kuhn* | 2 | yes |
| [leaf rachis](#structure-leaf-rachis) | structure | active | `R` | *Polystichum munitum (Kaulf.) C.Presl*, *Pteridium aquilinum (L.) Kuhn* | 2 | yes |
| [leaflet](#structure-leaflet) ⚠️ | structure | active | `P` | *Polystichum munitum (Kaulf.) C.Presl*, *Pteridium aquilinum (L.) Kuhn* | 1 | used, measured nowhere |
| [shoot axis](#structure-shoot-axis) ⚠️ | structure | active | `A` | *Polystichum munitum (Kaulf.) C.Presl*, *Pseudotsuga menziesii (Mirb.) Franco*, *Pteridium aquilinum (L.) Kuhn* | 0 | used, measured nowhere |
| [stem internode](#structure-stem-internode) ⚠️ | structure | active | `F` | *Polystichum munitum (Kaulf.) C.Presl*, *Pseudotsuga menziesii (Mirb.) Franco*, *Pteridium aquilinum (L.) Kuhn* | 0 | used, measured nowhere |
| [stem node](#structure-stem-node) ⚠️ | structure | active | `N` |  | 0 | defined, used nowhere |
| [strobilus](#structure-strobilus) ⚠️ | structure | active | `S` |  | 0 | defined, used nowhere |

## Terms

### branch
<a id="structure-branch"></a>

`structure.branch` · structure · status `active`

**PO definition** ([PO:0025073](http://purl.obolibrary.org/obo/PO_0025073)): "A shoot axis (PO:00025029) that develops from an axillary bud meristem (PO:0000232) or from equal divisions of a meristematic apical cell (PO:0030007)." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Sources:** [PO:0025073](http://purl.obolibrary.org/obo/PO_0025073) `skos:exactMatch`, PO releases/2026-01-09

**Provenance:** issued by Planteome/plant-ontology, releases/2026-01-09; retrieved unknown or hand-authored

**Used by:** grammar symbol `[`, drawn by *Polystichum munitum (Kaulf.) C.Presl*, *Pseudotsuga menziesii (Mirb.) Franco*, *Pteridium aquilinum (L.) Kuhn*; parameters `lsystem.pseudotsuga-menziesii.angle.branch-divergence` (unverified) · ⚠️ **used, measured nowhere**

### compound leaf
<a id="structure-compound-leaf"></a>

`structure.compound-leaf` · structure · status `active`

**PO definition** ([PO:0020043](http://purl.obolibrary.org/obo/PO_0020043)): "A leaf having two or more distinct leaflets that are evident as such from early in development." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Aliases:** [frond](#alias-frond) (`skos:broadMatch`, unverified)

**Sources:** [PO:0020043](http://purl.obolibrary.org/obo/PO_0020043) `skos:exactMatch`, PO releases/2026-01-09

**Provenance:** issued by Planteome/plant-ontology, releases/2026-01-09; retrieved unknown or hand-authored

**Used by:** grammar symbol `C`, in no grammar · ⚠️ **defined, used nowhere**

### frond
<a id="alias-frond"></a>

`alias.frond` · alias · status **`unverified`** (hand estimate or judgement call, not from a source)

Our name for [compound leaf](#structure-compound-leaf) (`skos:broadMatch`).

**Our definition:** Fern leaf. PO lists 'frond' only as a NARROW synonym of vascular leaf (PO:0009025), with no EXACT match. Every frond we model (sword fern once-pinnate, bracken 2-3-pinnate) is a compound leaf, so in lsys-tokens a frond is a narrower kind of compound leaf (PO:0020043). It would be wrong for ferns with simple fronds, which we don't model.

**PO definition** ([PO:0020043](http://purl.obolibrary.org/obo/PO_0020043)): "A leaf having two or more distinct leaflets that are evident as such from early in development." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Sources:** [PO:0020043](http://purl.obolibrary.org/obo/PO_0020043) `skos:broadMatch`, PO releases/2026-01-09

**Provenance:** issued by hand-mapping, 2026-12-11; retrieved unknown or hand-authored

**Used by:** grammar symbol `C`, in no grammar · ⚠️ **defined, used nowhere**

### leaf
<a id="structure-leaf"></a>

`structure.leaf` · structure · status `active`

**PO definition** ([PO:0025034](http://purl.obolibrary.org/obo/PO_0025034)): "A phyllome (PO:0006001) that is not associated with a reproductive structure." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Aliases:** [needle](#alias-needle) (`skos:broadMatch`, unverified)

**Sources:** [PO:0025034](http://purl.obolibrary.org/obo/PO_0025034) `skos:exactMatch`, PO releases/2026-01-09

**Provenance:** issued by Planteome/plant-ontology, releases/2026-01-09; retrieved unknown or hand-authored

**Used by:** grammar symbol `L`, drawn by *Polystichum munitum (Kaulf.) C.Presl*, *Pseudotsuga menziesii (Mirb.) Franco*, *Pteridium aquilinum (L.) Kuhn*; parameters `lsystem.polystichum-munitum.angle.frond-spread` (measured), `lsystem.pseudotsuga-menziesii.angle.needle-divergence` (unverified)

### leaf rachis
<a id="structure-leaf-rachis"></a>

`structure.leaf-rachis` · structure · status `active`

**PO definition** ([PO:0020055](http://purl.obolibrary.org/obo/PO_0020055)): "A stalk (PO:0025066) that is the main axis of a pinnate or more highly compound leaf, that bears leaflets or divisions of the axis." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Aliases:** [rachis](#alias-rachis) (`skos:closeMatch`, unverified)

**Sources:** [PO:0020055](http://purl.obolibrary.org/obo/PO_0020055) `skos:exactMatch`, PO releases/2026-01-09

**Provenance:** issued by Planteome/plant-ontology, releases/2026-01-09; retrieved unknown or hand-authored

**Used by:** grammar symbol `R`, in no grammar; parameters `lsystem.polystichum-munitum.angle.pinna-divergence` (measured), `lsystem.pteridium-aquilinum.angle.pinna-divergence` (unverified)

### leaflet
<a id="structure-leaflet"></a>

`structure.leaflet` · structure · status `active`

**PO definition** ([PO:0020049](http://purl.obolibrary.org/obo/PO_0020049)): "A cardinal organ part (PO:0025001) that is one of the ultimate segments of a compound leaf (PO:0020043)." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Aliases:** [pinna](#alias-pinna) (`skos:closeMatch`, unverified), [pinnule](#alias-pinnule) (`skos:broadMatch`, unverified)

**Sources:** [PO:0020049](http://purl.obolibrary.org/obo/PO_0020049) `skos:exactMatch`, PO releases/2026-01-09

**Provenance:** issued by Planteome/plant-ontology, releases/2026-01-09; retrieved unknown or hand-authored

**Used by:** grammar symbol `P`, drawn by *Polystichum munitum (Kaulf.) C.Presl*, *Pteridium aquilinum (L.) Kuhn*; parameters `lsystem.pteridium-aquilinum.angle.pinnule-divergence` (unverified) · ⚠️ **used, measured nowhere**

### needle
<a id="alias-needle"></a>

`alias.needle` · alias · status **`unverified`** (hand estimate or judgement call, not from a source)

Our name for [leaf](#structure-leaf) (`skos:broadMatch`).

**Our definition:** Conifer leaf. PO has no 'needle'; it lists 'needle-like leaf' as a NARROW synonym of vascular leaf (PO:0009025). Our L-system maps L to leaf (PO:0025034), and a Douglas-fir needle is a narrower kind of leaf.

**PO definition** ([PO:0025034](http://purl.obolibrary.org/obo/PO_0025034)): "A phyllome (PO:0006001) that is not associated with a reproductive structure." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Sources:** [PO:0025034](http://purl.obolibrary.org/obo/PO_0025034) `skos:broadMatch`, PO releases/2026-01-09

**Provenance:** issued by hand-mapping, 2026-12-11; retrieved unknown or hand-authored

**Used by:** grammar symbol `L`, drawn by *Polystichum munitum (Kaulf.) C.Presl*, *Pseudotsuga menziesii (Mirb.) Franco*, *Pteridium aquilinum (L.) Kuhn*; parameters `lsystem.polystichum-munitum.angle.frond-spread` (measured), `lsystem.pseudotsuga-menziesii.angle.needle-divergence` (unverified)

### pinna
<a id="alias-pinna"></a>

`alias.pinna` · alias · status **`unverified`** (hand estimate or judgement call, not from a source)

Our name for [leaflet](#structure-leaflet) (`skos:closeMatch`).

**Our definition:** Primary division of a fern frond. PO lists 'pinna' as a NARROW synonym of leaflet (PO:0020049, 'one of the ultimate segments of a compound leaf'). That holds for once-pinnate sword fern, where pinnae are the ultimate segments. In bracken the pinnae are themselves divided into pinnules, so they are not ultimate segments and not leaflets; PO has no term for a non-ultimate division. Hence closeMatch, not broadMatch.

**PO definition** ([PO:0020049](http://purl.obolibrary.org/obo/PO_0020049)): "A cardinal organ part (PO:0025001) that is one of the ultimate segments of a compound leaf (PO:0020043)." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Sources:** [PO:0020049](http://purl.obolibrary.org/obo/PO_0020049) `skos:closeMatch`, PO releases/2026-01-09

**Provenance:** issued by hand-mapping, 2026-12-11; retrieved unknown or hand-authored

**Used by:** grammar symbol `P`, drawn by *Polystichum munitum (Kaulf.) C.Presl*, *Pteridium aquilinum (L.) Kuhn*; parameters `lsystem.pteridium-aquilinum.angle.pinnule-divergence` (unverified) · ⚠️ **used, measured nowhere**

### pinnule
<a id="alias-pinnule"></a>

`alias.pinnule` · alias · status **`unverified`** (hand estimate or judgement call, not from a source)

Our name for [leaflet](#structure-leaflet) (`skos:broadMatch`).

**Our definition:** Ultimate segment of a 2-or-more-pinnate frond. PO lists 'pinnule' as a NARROW synonym of leaflet (PO:0020049); a pinnule is always an ultimate segment of a compound leaf, so it is a narrower kind of leaflet.

**PO definition** ([PO:0020049](http://purl.obolibrary.org/obo/PO_0020049)): "A cardinal organ part (PO:0025001) that is one of the ultimate segments of a compound leaf (PO:0020043)." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Sources:** [PO:0020049](http://purl.obolibrary.org/obo/PO_0020049) `skos:broadMatch`, PO releases/2026-01-09

**Provenance:** issued by hand-mapping, 2026-12-11; retrieved unknown or hand-authored

**Used by:** grammar symbol `P`, drawn by *Polystichum munitum (Kaulf.) C.Presl*, *Pteridium aquilinum (L.) Kuhn*; parameters `lsystem.pteridium-aquilinum.angle.pinnule-divergence` (unverified) · ⚠️ **used, measured nowhere**

### rachis
<a id="alias-rachis"></a>

`alias.rachis` · alias · status **`unverified`** (hand estimate or judgement call, not from a source)

Our name for [leaf rachis](#structure-leaf-rachis) (`skos:closeMatch`).

**Our definition:** In lsys-tokens 'rachis' always means the axis of a frond or other compound leaf. PO has no bare 'rachis'; it splits leaf rachis (PO:0020055) from inflorescence rachis (a synonym on other terms), so our name is broader than the PO term and only matches it in our context. Re-checked 2026-12-11 (#8): still closeMatch. Every grammar uses rachis for the axis of a compound frond, which is exactly PO's definition, but the bare word is broader in botany.

**PO definition** ([PO:0020055](http://purl.obolibrary.org/obo/PO_0020055)): "A stalk (PO:0025066) that is the main axis of a pinnate or more highly compound leaf, that bears leaflets or divisions of the axis." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Sources:** [PO:0020055](http://purl.obolibrary.org/obo/PO_0020055) `skos:closeMatch`, PO releases/2026-01-09

**Provenance:** issued by hand-mapping, 2026-12-10; retrieved unknown or hand-authored

**Used by:** grammar symbol `R`, in no grammar; parameters `lsystem.polystichum-munitum.angle.pinna-divergence` (measured), `lsystem.pteridium-aquilinum.angle.pinna-divergence` (unverified)

### shoot axis
<a id="structure-shoot-axis"></a>

`structure.shoot-axis` · structure · status `active`

**PO definition** ([PO:0025029](http://purl.obolibrary.org/obo/PO_0025029)): "A plant axis (PO:0025004) that is part of a shoot system (PO:0009006)." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Sources:** [PO:0025029](http://purl.obolibrary.org/obo/PO_0025029) `skos:exactMatch`, PO releases/2026-01-09

**Provenance:** issued by Planteome/plant-ontology, releases/2026-01-09; retrieved unknown or hand-authored

**Used by:** grammar symbol `A`, drawn by *Polystichum munitum (Kaulf.) C.Presl*, *Pseudotsuga menziesii (Mirb.) Franco*, *Pteridium aquilinum (L.) Kuhn* · ⚠️ **used, measured nowhere**

### stem internode
<a id="structure-stem-internode"></a>

`structure.stem-internode` · structure · status `active`

**PO definition** ([PO:0020142](http://purl.obolibrary.org/obo/PO_0020142)): "A shoot axis internode (PO:0005005) that is part of a stem (PO:0009047)." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Sources:** [PO:0020142](http://purl.obolibrary.org/obo/PO_0020142) `skos:exactMatch`, PO releases/2026-01-09

**Provenance:** issued by Planteome/plant-ontology, releases/2026-01-09; retrieved unknown or hand-authored

**Used by:** grammar symbol `F`, drawn by *Polystichum munitum (Kaulf.) C.Presl*, *Pseudotsuga menziesii (Mirb.) Franco*, *Pteridium aquilinum (L.) Kuhn* · ⚠️ **used, measured nowhere**

### stem node
<a id="structure-stem-node"></a>

`structure.stem-node` · structure · status `active`

**PO definition** ([PO:0020141](http://purl.obolibrary.org/obo/PO_0020141)): "A shoot axis node (PO:0005004) that is part of a stem (PO:0009047)." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Sources:** [PO:0020141](http://purl.obolibrary.org/obo/PO_0020141) `skos:exactMatch`, PO releases/2026-01-09

**Provenance:** issued by Planteome/plant-ontology, releases/2026-01-09; retrieved unknown or hand-authored

**Used by:** grammar symbol `N`, in no grammar · ⚠️ **defined, used nowhere**

### strobilus
<a id="structure-strobilus"></a>

`structure.strobilus` · structure · status `active`

**PO definition** ([PO:0025083](http://purl.obolibrary.org/obo/PO_0025083)): "A reproductive shoot system (PO:0025082) consisting of a number of sporophylls (PO:0009026) or plant ovule (PO:0020003)-bearing modified leaves (PO:0025034) grouped terminally on a stem (PO:0009047)." (PO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

**Sources:** [PO:0025083](http://purl.obolibrary.org/obo/PO_0025083) `skos:exactMatch`, PO releases/2026-01-09

**Provenance:** issued by Planteome/plant-ontology, releases/2026-01-09; retrieved unknown or hand-authored

**Used by:** grammar symbol `S`, in no grammar · ⚠️ **defined, used nowhere**
