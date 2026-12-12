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

## Not now
Claims about mechanism or evolution from three species. Hand values stay `unverified`, and so will model outputs until they are checked against measurements; a hypothesis here never changes a record's status.
