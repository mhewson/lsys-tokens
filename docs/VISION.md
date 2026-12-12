# Vision

Deliberately unfinished. This is where the project is trying to go, written as hypotheses so each can be tested and dropped if it fails. The rest of `docs/` describes what is built; this describes why it might matter. Nothing here is a claim about plants that the data supports yet.

## The aim: from outcomes to the processes that cause them
Catalogues record outcomes: a leaf leaves its axis at 81°, a frond is pinnate. The aim is to record what *causes* the outcome: the **parts** involved (meristem, primordium, vascular tissue, leaf), the **processes** acting on them (hormone transport, cell division and expansion, phloem flow, chloroplast development, response to light and gravity) and the **systems** they form, with rates and inputs that can be run as a model. An angle then becomes an output, such as "this rate of this process, under this much light, gives this angle", not only a number someone saw.

Measurement still matters, as the check on the model rather than the goal. When a model's output and a measurement disagree, either the model is missing a process or the measurement is off, and finding out which is the science.

## How the project gets there
1. **One canonical source of truth (built).** Many datasets in different shapes (Plant Ontology, Darwin Core, GBIF, an outside herbarium archive, hand values) become one record set, and each consumer gets the format its own tools read. It holds while new sources and targets fit without bending the schema and round trips lose nothing they claim to carry.
2. **Discipline about what is known (built).** Every value carries provenance and a status. A guess can't be promoted to fact; a measured value has to be the median of measurements that point back at it; a claim ("this fern is pinnate") is checked against the grammar that draws it. This discipline is the method, not housekeeping: the later layers depend on telling observed, derived and modelled values apart.
3. **A semantic layer (started).** Qualities and named states (insertion angle; pinnate, opposite, distichous) mean the same thing across species, as semantic tokens do in a design system. They are the shared terms that processes and outcomes are described in.
4. **A generative layer (next).** L-system grammars already generate form from rules; today their parameters are fixed numbers. The step is making parameters outputs of process models whose inputs are themselves records (rates, light, time), the way a design system computes a colour ramp from a few inputs instead of storing every swatch.
5. **An explanatory layer (long term).** For any value, which processes produce it, which explanations agree or conflict (development, lineage, function), and what evidence would settle it. Lineage works like theming: a genus carries shared process settings, and a species its deviations.

## Language, and keeping the nuance
Botany has described plants in Latin for centuries (diagnoses of new names could be in English only from 2012), while this project's working vocabulary is English. Neither should be the key: ontology IDs and record ids are the language-neutral anchors, and every label, in any language, points at one. Mapping one vocabulary onto another loses meaning, so the project never pretends it doesn't. Aliases state how close a match is (exact, close, broad), a stand-in says what it stands in for, and a 2D drawing is recorded as "drawn as" rather than claimed as the plant. The goal is not one truth but one place where different descriptions are linked, with how well each link holds.

## What would test this, small first
- One process model for one quality, such as insertion angle as a function of a growth rate and a light input, stored beside the measured values, so model and observation can be compared. First attempt (#72, decision 0021): no published model gives a fern pinna insertion angle; tropism models give an angle to gravity and light, so the test moves to Douglas-fir branches once they are measured.
- More than one species per genus, measured on the same quality, to see whether lineage shows (the taxonomic-defaults work in decision 0017).
- The same quality measured in unrelated plants with similar forms, to separate shared function from shared ancestry.

## Across fields: unify the architecture, not the vocabulary
The thesis (decision 0023): many professions build the same machine in parallel without seeing each other's. Each has **things**, **properties** of those things, **shared values** a property can take, **instances** that claim a value by reference rather than by copying it, **evidence** behind a claim, **checks** that refuse bad claims, and **several outputs** for different readers. The project should standardise that machine, one meta-model, and let every field keep its own vocabulary, linked by typed matches. DTCG does the same for design tokens: it fixes a token's shape (`$value`, `$type`, references), not its names.

**Prior art, honestly.** The semantic web stack already attempts this: RDF for statements, OWL and SKOS for vocabularies and the matches between them, SHACL for checks, PROV for evidence, and the OBO Foundry for shared biological ontologies. This project does not replace any of it, and its linked-data target already writes SKOS. Its addition is **design-system ergonomics** on top: values as tokens that instances reference, a build that turns one source into each tool's native format, and a status on every value so a guess can't pass as a fact. Whether that is enough of an addition is itself a hypothesis.

### The cross-field table (hypothesis)
Each row is a reading of a field we have not modelled; a profile (#66, #67) tests it.

| Layer | Design systems | Botany | Chemistry | Geology | Museums | Medicine |
|---|---|---|---|---|---|---|
| Things | components | taxa, plant structures (PO) | substances | minerals, rock units | objects, events, people | patients, conditions |
| Properties | token types (colour, spacing) | characters (leaf arrangement) | melting point, formula | hardness, grain size, colour | material, dimensions | lab observations (LOINC codes) |
| Shared values | semantic tokens, palettes | character states, ontology terms | reference data, IUPAC names | Mohs scale, Wentworth classes, Munsell chips | controlled vocabularies (Getty AAT) | SNOMED CT, ICD codes |
| Instances by reference | a button's styles name tokens | a specimen description cites states | a sample's record cites standards | a field log cites scale classes | a catalogue record cites terms | a patient record codes a diagnosis |
| Evidence | contrast measurements, reviews | herbarium vouchers, images | spectra, lab notebooks | hand specimens, thin sections | accession files, provenance research | lab results, imaging |
| Checks | token linting, contrast checks | identification keys, our validator | balanced equations, structure checks | new minerals approved by the IMA | data-quality audits | coding audits, decision rules |
| Outputs | CSS, iOS, Android | floras, keys, DwC-A | databases, safety data sheets | maps, borehole logs | collection sites, LIDO, CIDOC-CRM | FHIR resources, registries |

### Four axes that place a profile or a record
- **Scope**: how wide the domain is, nested (life science ⊃ biology ⊃ botany).
- **Lens**: which question is asked of the same things (morphology, physiology, ecology, phylogeny).
- **Mechanism**: how parts compose (a branching grammar vs a crystal lattice; organic vs inorganic chemistry).
- **Stance**: catalog, which describes, vs resource, which decides (an ecosystem described vs a watershed managed).

Beside them, **scale and boundary**: organ, plant, stand, landscape, and whether a boundary is drawn by interaction (an ecosystem) or by drainage (a watershed). Two records on different scales or boundaries can share every term and still not be comparable.

lsys-tokens today fixes each axis: **botany**, **morphology**, **branching grammar**, **catalog**, **organ to plant**. Each later profile should move one axis at a time, so a failure points at the axis that caused it.

### Three levels of connection
1. **Names** (aliases): lookup. "Frond" finds the PO term. Cheap, and already built.
2. **Concepts** (SKOS matches): careful translation. `closeMatch` and `broadMatch` say how much meaning survives the crossing. Built for aliases (decision 0015).
3. **Structure** (patterns): discovery. Two fields that share no names and no concepts can still share a shape, such as a scale anchored on reference specimens. Unexpected relationships come from this level, which is the reason for the patterns layer (#68).

### Patterns from parallel systems (each a hypothesis until a profile tests it)
- **Conservation checks.** Double-entry bookkeeping refuses a ledger whose debits and credits differ. The UN applies national-accounts logic to nature: the Statistical Commission adopted SEEA Ecosystem Accounting chapters 1–7 as an international statistical standard in March 2021. Here: a check that what goes into a model (biomass, counts of organs) is accounted for in what comes out.
- **A mature version of this architecture.** XBRL has a base **taxonomy**, company **extensions** to it, **labels** in many languages kept apart from the concepts, and **calculation rules** that check reported numbers add up. Here: the core (#66) as base taxonomy, a profile as extension, aliases as labels, the validator as calculation rules.
- **Crosswalks.** Statistical concordance tables map one classification onto another (NAICS to ISIC), including one-to-many rows and partial matches. Here: typed matches between two profiles' states, with how much of each category maps.
- **Levels of abstraction.** FRBR (IFLA, 1998; since folded into the IFLA Library Reference Model) separates a **work**, its **expression**, a **manifestation** and an **item**. Here: species concept, grammar, output, specimen.
- **Identifiers computed from structure.** IUPAC's InChI derives a chemical's identifier from its structure, so two databases agree on identity without a registry. Here: an identifier for a grammar computed from its normalised rules.
- **Three ways to build shared values.** Wentworth's grain-size classes (1922) are named states with numeric ranges; Mohs' hardness scale (1812) anchors each state on a reference mineral; Munsell colour is one quality reused across fields (soil survey, archaeology, art). Here: our named states and constants (decision 0017) have neither ranges nor anchors yet; numeric ranges on states, states anchored on measured specimens, and one quality shared by profiles (#67 tests colour) are the three candidates.

### Roadmap
In order, each issue filed with this one:
1. #64: context conventions (done).
2. #65: validator fixtures, so a split can be checked (done).
3. #66: split the core meta-model from a botany profile.
4. #67: a second profile far from botany (colour across design, soil, archaeology and botany); passes only if the core needs no changes.
5. #68: the patterns layer, the third level of connection.

The process-model work above (#72) runs beside this on another axis, lens: from morphology towards physiology.

Sources: [SEEA Ecosystem Accounting](https://seea.un.org/ecosystem-accounting); [XBRL International](https://www.xbrl.org/); [InChI Trust](https://www.inchi-trust.org/); [NAICS concordances](https://www.census.gov/naics/); [UN classifications (ISIC)](https://unstats.un.org/unsd/classifications/); W3C [SKOS](https://www.w3.org/TR/skos-reference/) and [SHACL](https://www.w3.org/TR/shacl/); [DTCG](https://www.designtokens.org/).

## Not now
Claims about mechanism or evolution from three species. Claims about fields we haven't modelled: the cross-field rows and the patterns are readings to test, not findings. Hand values stay `unverified`, and so will model outputs until they are checked against measurements; a hypothesis here never changes a record's status.
