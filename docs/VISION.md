# Vision

Deliberately unfinished. This is where the project is trying to go, written as hypotheses so each can be tested and dropped if it fails. The rest of `docs/` describes what is built; this describes why it might matter. Nothing here is a claim about plants that the data supports yet.

## 1. A transform tool for datasets (built, being tested)
**Hypothesis:** many public datasets with different shapes can be unified into one canonical record set, a single source of truth, and every consumer can get it in the format its own tools already read.

That is the pipeline today: Plant Ontology, Darwin Core, GBIF, an outside herbarium archive and hand values → `core/canonical/` → design tokens, Darwin Core archive, linked data, tables, L-Py grammars, a glossary. It holds while each new source and target fits without bending the schema, and while round trips (like the Darwin Core check) lose nothing they claim to carry.

## 2. Design-system practice as a method for research vocabularies
**Hypothesis:** what design systems learned about naming and sharing values works for scientific vocabularies too: primitive values, a semantic layer that says what a value means, references instead of copies, provenance on everything, one source and many outputs.

In design systems a semantic token ("danger") sits between a raw value and its uses. Here a quality (insertion angle, leaf dissection) and its named states (pinnate, opposite, distichous) play that role between a measured number and the grammars that draw it. The test is whether this layer makes data easier to share, compare and check than the field's existing tools, not just whether it looks familiar to designers.

## 3. Taxonomy informed by more than observation (the long one)
Taxonomy mostly catalogues what is observed. **Question:** can other fields say *why* a value is what it is, and can the canonical hold that?

Take one value, the angle at which a leaf leaves its axis, exported today as a design token:
- **Development:** is the angle a parameter of a growth process? L-systems and phyllotaxis models generate form from a few rules; a value like the golden angle (137.5°) is a consequence of a process, not just an observation.
- **Evolution:** does the same quality cluster by lineage? If it does, a genus could carry a default and a species its deviation, the way a theme overrides a base token.
- **Function and physics:** does the angle follow from light capture, water shedding or mechanical load, so that it recurs in unrelated structures that face the same problem?

If any of these holds, a record could carry not only "measured as 81°" but "predicted by model M with parameter p", and a mismatch between the two would be a finding. That is the deeper design-system connection: tokens that know where their values come from and what constrains them.

## What would test this, small first
- More than one species per genus, measured on the same quality, to see if lineage shows (needs the taxonomic-defaults work noted in decision 0017).
- One record kind that links a parameter to a model or literature value, kept apart from measured values, so prediction and observation can be compared.
- The same quality measured in unrelated plants with similar forms.

## Not now
Making claims about evolution or development from three species. Hand values stay `unverified`; a hypothesis here never changes a record's status.
