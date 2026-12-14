# Backlog by persona

The open `for-claude` issues ranked by which persona need they serve (personas: [PERSONAS.md](PERSONAS.md)). Snapshot of 2026-12-14; the live backlog is the GitHub issues. Regenerate by hand when a PR changes what is open.

Keys: **DS** design-systems lead, **CO** design-systems consultant, **FB** field botanist, **SB** standards body, **PM** plant modeller, **FR** frontier researcher, **WS** working scientist (not a developer). First letter pair is the primary persona, the rest secondary. "Needs" is what blocks starting (from the 2026-12-14 backlog map).

## Who is served
| Persona | Open issues serving it (primary) | Read |
|---|---|---|
| PM | #13, 24, 26, 27, 29, 30, 43, 46, 53, 75, 83, 84, 100 (13) | Best served by far; the grammar track is unblocked. |
| FB | #21, 25, 34, 39, 51, 79, 81, 110, 116 (9) | Many issues, but most need a person, field work or image downloads. Little can start today. |
| SB | #6, 10, 15, 16, 38, 42, 90, 94, 97, 115 (10) | Well covered in count; the missing piece is identifiers (#115) and the licence/citation step (#42). |
| FR | #33, 72, 102, 103, 104, 117, 118, 23 (8) | Environment work is next in line (#103, #104). Genotype/trait linkage and what-if had no issue until #117 and #118. |
| DS | #12, 54, 66, 67, 68, 114 (6) | Mostly "later" or multi-PR. Governance and deprecation had no issue until #114. |
| WS | #121, 122, 123, 124 (4, all new) | **Unserved until now.** Nothing in the backlog let a non-developer find, download or cite the data; secondary on #42 and #14. |
| CO | none primary before #114; secondary on #12, 14, 16, 42, 44, 84 | **Most underserved.** Nothing in the backlog asked for contributor guidance, adoption evidence or a version process before this PR. |

Underserved, in order: **WS** (no issue before #121 to #124), **CO**, **DS** (the core/profile work is labelled later, so its guidance is not yet needed), **FB** (served but blocked on people), **FR** (new, depends on #103/#104 landing).

## Ranked list
Rank = persona need first, then unblocked, then how much it unblocks. Tier 1 can start now with no owner approval.

### Tier 1: start now
| # | Title (short) | Persona | Why now |
|---|---|---|---|
| 103 | Environment records reference occurrences | FR, SB | Environment as a real input; unblocks #104 and the what-if work (#118). |
| 42 | CITATION.cff, data licence | SB, CO | Licence chosen (MIT code, CC BY 4.0 data); makes the data citable and settles CC BY-NC in credits. |
| 114 | Governance and contribution guide | CO, DS | The only issue for the most underserved persona; also fixes the version-collision cost seen in FINDINGS. |
| 116 | Uncertainty and n on every value | FB, FR | Trust is what the botanist and the researcher both ask first; builds on decisions 0025 and 0036. |
| 30 | Context-sensitive L-systems | PM | The first visibly new plant behaviour; opens the grammar track (#29, #24). |

### Tier 2: next
| # | Persona | Note |
|---|---|---|
| 104 | FR, SB | After #103. Environment as DwC MoF rows. |
| 115 | SB, DS | Identifier policy and a TDWG/DwC mapping table; docs first. |
| 34 | FB | Literature parameters with citations; literature search only. |
| 110 | FB, PM | Small: confirm HT/DBH units in the Douglas-fir model. |
| 29, 24 | PM, FR | Stochastic, then position profiles (schema bump). |
| 117, 118 | FR | Design notes only; no schema change. |
| 44, 75, 83 | PM, CO | Viewer: show the evidence behind a parameter (also adoption evidence). |
| 46, 38, 54 (part 1), 23, 6 | PM, SB, DS | Offline, no approvals. |

Added with persona 7: #121 landing page, #124 R/Python example and #123 viewer downloads are unblocked (#123 touches the Pages workflow only if CI changes, which needs approval); #122 Zenodo needs the owner to connect the repo and follows #42.

### Tier 3: needs the owner, a person, or a download
#102, #97, #94 (host), #39, #51, #10, #100/#43, #13, #81, #79, #53, #84, #21, #25.

### Later
#26, #27 (after #24), #12, #14, #15, #16 (consumers, when the output has settled), #66, #67, #68 (owner-labelled later).

## Next five
1. **#103** environment records reference occurrences (then #104).
2. **#42** citation and licence.
3. **#114** governance and contribution guide.
4. **#116** uncertainty and n.
5. **#30** context-sensitive L-systems.

None needs a download, install or network host beyond what is approved. One at a time, per the project rule.
