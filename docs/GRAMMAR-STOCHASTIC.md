# Stochastic rules and the seeded generator (v0.46, #29)

A rule may have several alternatives, each with a probability, so each grown plant varies (pinna counts, a missing or short pinna) instead of being an identical copy. Same seed, same plant, in every evaluator. Rule language: docs/GRAMMAR.md; reference implementation `core/intake/grammar.py`; why it is shaped this way: docs/DECISIONS.md 0047.

```json
"P": {"params": ["t"], "cases": [
  {"probability": "{lsystem.polystichum-munitum.probability.pinna-full}",    "successor": "FFL"},
  {"probability": "{lsystem.polystichum-munitum.probability.pinna-short}",   "successor": "FL"},
  {"probability": "{lsystem.polystichum-munitum.probability.pinna-missing}", "successor": ""}
]}
```

## Shape
- A rule is **stochastic** when its cases carry `probability`. Then every case has one, there are at least two, and none has `condition`, `left` or `right` (a guarded draw is #141). A successor may be empty (the module disappears).
- A probability is **one `{token}`** naming a number parameter, never a literal, so each one has provenance and a status (docs/SCHEMA.md). Hand-set probabilities stay `unverified`; one estimated from data becomes `active` with that provenance.
- The probabilities of one rule are in [0, 1] and sum to 1 (within 1e-9).
- Alternatives are chosen by running total: draw `u`; the first alternative whose running total of probabilities exceeds `u` applies, and the last one if rounding leaves none.

## The generator
Counter-based, so a draw depends only on three integers and no state is carried between modules: `draw(seed, step, j)`.
```
fmix(h): h ^= h >> 16; h *= 0x85EBCA6B; h ^= h >> 13; h *= 0xC2B2AE35; return h ^ (h >> 16)      (all 32-bit, unsigned)
draw(seed, step, j) = fmix( fmix( fmix(seed + 0x9E3779B9) ^ (step + 1) ) ^ (j + 1) ) / 2^32
```
`step` is the derivation step (0-based). `j` counts draws made so far in that step: **every module of a stochastic rule draws exactly once, in word order** (left to right in the word being rewritten), whatever the alternative chosen. Modules of other rules do not draw, except that a `sampled()` call (docs/PROFILES.md, #24) takes the next draw wherever it is evaluated, after a stochastic rule's own pick. `seed` is a non-negative integer below 2^32; the viewer offers 1-9, and the L-Py file carries `SEED = 1`, a build option. The result is exact in a double, so every language agrees to the last bit.

## Evaluators
- Reference `expand(..., seed=)`, viewer `expand(..., seed)`: a stochastic rule with no seed is an error.
- L-Py export: the file holds `SEED`, the generator as plain Python and `def StartEach()` (restarts `j` each step), and the rule as `_u = _draw()` then `if _u < P1:` / `elif _u < P1 + P2:` / `else:`. L-Py's own random numbers are not used. Edit `SEED` to grow another plant. **Not yet run in real L-Py**: that `def StartEach()` is called once per step, that rules run left to right, and that a bare `produce` yields nothing are from memory of its docs (#43, #100).
- `drawnCheck()` compares the canonical grammar with the generated file's rules at seeds 1, 2 and 3 on every build.

## Conformance
`core/check/grammar/conformance.json` has a `stochastic` section (modules A, B, C, with an empty alternative) and `expected` module strings at seeds 1-3, n = 1..4. The reference, the L-Py reader (which runs the file's own generator code) and the viewer must all reproduce them.

## Validator
| Rule (fixtures folder) | Check |
|---|---|
| `grammar-stochastic` | all-or-none probabilities, at least two alternatives, no condition or context beside them, each a `{token}` that is a number in [0, 1], summing to 1 |

## Botanical honesty
A probability is a model parameter, not an observation. The sword fern's three pinna outcomes (full, short, missing: 0.8, 0.15, 0.05) are author estimates with no specimen counts behind them; they are `unverified`, and the viewer and L-Py file say so through the token. Where a share can be counted (pinna counts per frond from #22 landmarks, flora ranges), replace the estimate with that value and its provenance, and the output then says which variation is measured and which is assumed.
