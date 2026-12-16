# Context-sensitive rules (v0.45, #30)

A case may depend on the modules beside the one it rewrites: `left < X > right` in the literature (Prusinkiewicz & Lindenmayer, *The Algorithmic Beauty of Plants*, ch. 1.8), here two fields on a case in `lsystem.<species>.rules` (docs/GRAMMAR.md has the rest of the language). Reference implementation `core/intake/grammar.py`; why it is shaped this way: docs/DECISIONS.md 0046.

```json
"M": {"params": ["a"], "cases": [
  {"left": "N(b)", "right": "N(c)", "condition": "b < c", "successor": "M(a + b + c)"},
  {"left": "N(b)", "successor": "O(b)"},
  {"successor": "F"}
]}
```

## Shape
- `left` and `right` are each **one module**: a symbol, optionally with parameter names, `B` or `B(x, y)`. The names are bound to the neighbour's arguments and can be used in the case's `condition` and `successor`, like the rule's own `params`. All names of a case (params, left, right) are distinct.
- A case applies when its context modules are present, its condition holds, and no earlier case applied (first match, as before). A case with no context is a fallback for any module. Cases of one rule may mix context and plain cases.
- Context is read from the word being rewritten, never the one being built (rewriting stays parallel).
- Multi-module contexts (`A B < C`) are not supported yet (#138).

## Which module is the neighbour
The word is read as a tree: `[` opens a branch, `]` closes it.
- **Left:** step back from the module. Skip ignored symbols and every whole `[...]` group; a `[` that opens the branch the module is in is stepped out of, so the parent is the left neighbour. The first other module is the neighbour.
- **Right:** step forward. Skip ignored symbols and whole `[...]` groups. A `]` ends the axis: no right neighbour. The first other module is the neighbour. (Unlike ABOP's tree matching, a right context never looks into a branch.)
- If that module is not the one the case names, with as many arguments as it names, the case does not apply. It does not look further.
- **Ignored symbols** are `F`, `L`, `'` and every turn symbol. Fixed for every grammar for now (decision 0046): nothing here needs `F` as context, and a per-grammar list would be a new canonical record (#138). A context must name something else; the parser rejects an ignored symbol.

## Validator
| Rule (fixtures folder) | Check |
|---|---|
| `grammar-context` | a context is one module (`B`, `B(x, y)`) that is not a bracket, turn or drawing symbol; it is a module of the grammar (a rule, or used in the axiom or a successor) and takes as many parameters as the case names; context names do not repeat another name of the case |

## Evaluators and conformance
Every evaluator expands the shared conformance grammar's context cases to the same module strings (docs/GRAMMAR.md, Module strings and conformance): the reference, the viewer (`apps/viewer/src/lib/grammar.ts`), the L-Py export as `plant-modelling` writes it, and `plant-modelling`'s own `drawnCheck()`.

**L-Py export.** A rule with a context case is written as one production per case, in order: `N(l_left, b) < M(l, a) > N(l_right, c) :` with `if` / `produce` (or `-->` with no condition). `l_left` and `l_right` carry the context modules' length, like `l`; a parameter may not use those names. The file gets an `ignore:` line listing `F`, `~l` and the turn symbols. **Not yet run in real L-Py**: its `ignore:` spelling and its branch handling are from memory of its docs (the docs host is not on the session's allow-list), so `npm run check:lpy` on a machine with L-Py is the check (#43, #100).

## Botanical honesty
Context rules model signals and resource flow along a structure. Those are hypotheses about mechanism, not measurements: parameters stay `unverified` unless taken from a cited physiological study, and an output that uses them says it is a model. Where a measured profile (#24) describes the same pattern, use the profile.
