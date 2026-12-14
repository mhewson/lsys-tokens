# Data licence

The data this project produces (`core/canonical/`, `core/dist/`, and the hand-set values in `core/sources/hand/` and `core/sources/measurements/`) is licensed under **Creative Commons Attribution 4.0 International (CC BY 4.0)**: <https://creativecommons.org/licenses/by/4.0/legalcode>. The code is under the MIT licence ([LICENSE](LICENSE)).

**What CC BY 4.0 covers here:** what lsys-tokens itself contributes: the canonical schema and record shapes, the computed measurements and parameters, the grammars and hand estimates, and the selection and arrangement of the compilation.

**What it does not cover:** third-party records the compilation passes through unchanged. Each keeps its own licence, rights holder and citation, which travel with the row (`license`, `rightsHolder`, `bibliographicCitation` in the Darwin Core output; [`core/dist/credits/`](core/dist/credits/) for every image and occurrence). Six occurrence records are CC BY-NC 4.0 and so are not offered under plain CC BY 4.0; see [docs/LICENCES.md](docs/LICENCES.md) for the list and the open decision.

**How to attribute:** cite the project as in [CITATION.cff](CITATION.cff) (GitHub's "Cite this repository" button reads it), and keep the credits in `core/dist/credits/CREDITS.md` with any measured value you reuse.

This file is a summary, not the licence text; the linked legal code governs. It is not legal advice.
