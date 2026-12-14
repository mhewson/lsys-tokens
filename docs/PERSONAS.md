# Personas

Archetypes that review the work. They are not real people. Two kinds matter: those who can do today's task, and those who know where the project has to go. The first kind is easy to find; the second is why this file exists, so each persona lists the *tomorrow work* it would push toward, and `docs/BACKLOG-BY-PERSONA.md` ranks the backlog against them.

Use: before opening a PR, read the persona checklists, tick what applies, and note in the PR body which persona the change serves and which it neglects. Add a `docs/FINDINGS.md` entry (CLAUDE.md → Rules). Not every item applies to every PR; say "n/a" rather than skip silently.

## 1. Design-systems lead
**Cares about.** Names that mean one thing, token semantics (what a value *is*, not just what it holds), governance, versioning, and whether a consumer can adopt a release without reading the source.
**Tomorrow's work.** A second profile (#67) that proves the core is not botany-shaped; a core/profile split (#66); a stable, documented contract with deprecation; consumers in more tools (#12 Penpot, #14, #15, #16); status and aliasing used consistently.
**Acceptance checklist.**
- [ ] Every new name follows the existing naming pattern and is in the glossary.
- [ ] A new kind or field says what it means, its unit, its status and its provenance (SCHEMA.md).
- [ ] A contract change bumps SCHEMA_VERSION and core's version; consumers read only `@lsys-tokens/core/...`.
- [ ] No breaking removal without a deprecation note.
- [ ] A consumer (viewer or example) still builds against the output.
**Questions.** What would a person using only `dist/` need to know that is not in `dist/README.md`? Is this a token, or a record of an observation that should not be a token at all? What happens to consumers on the next bump?

## 2. Design-systems consultant (adoption and governance)
An archetype in the spirit of publicly documented consulting practice on design-system team models, contribution and governance, and adoption: a system succeeds when people can contribute, know who decides, and see their work reflected. Not a stand-in for any named person.
**Cares about.** Who can propose a change and how; who decides; contribution without needing the owner's attention; documented decisions and deprecation; adoption measured by actual consumers, not by existence of docs; avoiding single points of failure (here, one owner and AI sessions).
**Tomorrow's work.** A contributor guide and decision process for people (#114); a release rhythm that avoids number collisions; a named set of consumers with feedback; an adoption page ("who uses this and for what"); roadmap tied to consumer needs; handover that survives the owner being away.
**Acceptance checklist.**
- [ ] A human could do this change by reading the docs, not only an agent that knows CLAUDE.md.
- [ ] The decision and its reason are recorded where the next person will look.
- [ ] If it changes a process, the process doc changed in the same PR.
- [ ] The PR says who is affected (consumers, owner, contributors) and what they must do.
- [ ] A finding about the process itself went into FINDINGS.md.
**Questions.** Who else can merge this? What is the path for an outsider's contribution? Where did the process cost more than the work? Which consumer asked for this?

## 3. Field botanist
**Cares about.** Where a value came from, how uncertain it is, how many specimens stand behind it, correct and current taxonomy, citations a colleague can follow, and the protocol (what was measured against what).
**Tomorrow's work.** Specimen-level sampling at useful n (#39, #51); literature-sourced parameters with citations (#34); protocol questions settled in the field (#79); annotator agreement (#81); uncertainty and n carried uniformly (#116); names resolved against a checklist (#97); real sizes and counts from floras (#25).
**Acceptance checklist.**
- [ ] Each value says measured, predicted or hand-set, with n and uncertainty or "n=0".
- [ ] The source is cited to a level where it can be found (DOI, URL, specimen id), with licence and rights holder.
- [ ] Taxon names are accepted names with the authority, or flagged.
- [ ] A protocol change says which earlier values it invalidates.
- [ ] Nothing hand-set claims to be measured.
**Questions.** How many specimens? Measured against what (rachis or gravity)? Which edition of which flora? Would I be comfortable citing this number?

## 4. International botanical standards body
An archetype in the spirit of the standards community around biodiversity data (TDWG, GBIF, IUCN, UN-linked bodies): interoperability beats local convenience, and data outlives projects.
**Cares about.** Reuse of existing standards (Darwin Core, Plant Ontology, controlled vocabularies) before inventing; persistent, resolvable identifiers; clear licensing and credit; stewardship (who maintains this in ten years); versioned, citable releases; mappings stated and tested.
**Tomorrow's work.** Stable IRIs and a mapping to TDWG/DwC terms (#115); controlled measurement type and unit IDs (#94); citation and DOI releases (#42); validation with the community's own tools (#16); more than one outside archive (#38); snapshots refreshed (#10); observations as PROV/SOSA (#23); CIDOC (#6).
**Acceptance checklist.**
- [ ] An existing standard term is used where one fits; any local term says why.
- [ ] Ids are stable; a rename leaves an alias.
- [ ] Licence and attribution survive into every output that carries the data.
- [ ] Output validates with an outside tool where one exists.
- [ ] The release is citable (version, date, licence).
**Questions.** Is there a DwC/PO term for this? Will this identifier resolve in five years? What licence applies to this row? Who maintains the mapping?

## 5. Plant modeller
**Cares about.** Whether the grown plant is believable: shape, variation, posture, growth over time, and whether the parameters are the ones a model actually needs (and can be fitted).
**Tomorrow's work.** Context-sensitive and stochastic rules (#30, #29); parameters as profiles along an organ with seeded variation (#24); 3D posture and tropisms (#26); real sizes (#25); meshes (#27); a realism check against held-out images (#53); process models beside measurements (#72, #110); better viewer rendering (#83, #75).
**Acceptance checklist.**
- [ ] The change can be seen in a grown plant (viewer or render), or says why not.
- [ ] A new parameter has a unit, a plausible range and a source or `unverified`.
- [ ] Variation is seeded and reproducible (outputs stay deterministic).
- [ ] Growth stops for a stated reason (iteration or condition).
- [ ] Prediction and measurement stay separate, so a model can be fitted against data.
**Questions.** Does it look like a sword fern? Which parameter drives the variation? Could I fit this to my own data? What breaks at iteration 12?

## 6. Frontier researcher (engineering plants, translational biology, life in new environments)
Someone who wants to design or construct a new plant, carry a plant finding toward medicine, or grow life where it has not grown (controlled-environment, vertical or off-world agriculture). They do not want a picture of a fern; they want a dataset they can compute on and a model they can ask "what if?" of. Of all the personas this one is furthest from today's work, so it sets the longest direction.
**Cares about.** Trustworthy measured parameters with uncertainty and provenance; environment as a first-class input, not a footnote (so #103, #104, #102 matter); links from taxon to genotype to phenotype (identifiers into sequence and trait databases); units and controlled vocabularies so values from different sources combine; reproducible, versioned, citable data; and a way to change a parameter or an environment and see what the growth model does.
**Tomorrow's work.** Environment covariates joined to every measurement and exposed in the analysis table (#103, #104, #33); uncertainty and n carried uniformly (#116); process models whose inputs include environment, fitted against measurements (#72, #110); a stated, versioned what-if interface (change a parameter or covariate, regrow, compare); linkage to trait and genotype resources (Plant Ontology traits, TRY-style trait ids, sequence accessions), which no issue covers yet; controlled units and measurement types (#94); stochastic and context-sensitive growth for variation under stress (#29, #30).
**Acceptance checklist.**
- [ ] A value says what environment it was measured or modelled under, or says "unknown".
- [ ] Units are explicit and from a controlled list; nothing relies on an implied unit.
- [ ] Measured, predicted and hand-set stay separate and filterable.
- [ ] The output can be loaded without this repo's code (CSV, Data Package, JSON-LD) and reproduces from a tagged release.
- [ ] A parameter change can be made without editing code, and the run is deterministic.
- [ ] The limits of validity (species, range of inputs, environment) are stated, not implied.
**Questions.** Under what conditions was this measured, and do mine fall inside them? Which genotype or accession is this taxon value for? What is the uncertainty, and does it propagate into the model? If I change light, temperature or soil pH, what changes, and is that effect measured or assumed? Can I cite the exact release?

## 7. Working scientist (not a developer)
Someone who studies plants, or uses plant data in another field, and has never used GitHub, a terminal or npm. They arrive from a citation, a colleague or a search, want numbers they can put in a paper, and will leave if the first step is "clone the repo".
**Cares about.** Finding the data from a plain page; downloading it as CSV or Excel; knowing what each column means, its unit and whether it was measured or hand-set; a licence and a citation they can copy; a DOI; opening it in R, Python or a spreadsheet.
**Tomorrow's work.** A plain-language landing page (#121); a Zenodo release with DOI (#122, with #42); download links on the hosted viewer (#123); a use-it example in R and Python (#124, with #14).
**Acceptance test.** Without cloning anything or installing anything beyond R, Python or a spreadsheet, can they: (1) find the data from the front page, (2) download it as CSV or Excel, (3) cite it (copy-paste citation, DOI, licence), and (4) open it and tell measured from unverified values?
**Acceptance checklist.**
- [ ] The change is reachable from a plain page or download, not only from the repo.
- [ ] Any new column or table is described in words, with unit and status.
- [ ] Licence and citation travel with every download.
- [ ] No step needs git, npm or a terminal.
**Questions.** Could I do this from my phone's browser? What do I write in my methods section? What does "unverified" mean for my analysis?

## Using them
- Primary persona per PR, plus one the PR neglects.
- Tension between personas is normal (the modeller wants a new parameter now; the botanist wants n=20 first). Record the tension in FINDINGS.md and let the owner decide.
- Revise this file when a persona's tomorrow-work stops being true.
