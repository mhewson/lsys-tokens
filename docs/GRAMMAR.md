# Parametric grammars and the expression language (v0.6, #28)

How an L-system grammar is written in canonical (`lsystem.<species>.axiom` and `.rules`), and the small expression language its rules use. Parametric L-systems follow Prusinkiewicz & Lindenmayer, *The Algorithmic Beauty of Plants*, ch. 1.10. Reference implementation: `core/intake/grammar.py` (no `eval`). Why a language of our own: docs/DECISIONS.md 0020.

## Rules
`rules` maps a module symbol (one character) to its rule. Two forms, mixable in one grammar:

```json
"P": "FFL"
"A": {"params": ["i"], "cases": [
  {"condition": "i < {lsystem.polystichum-munitum.iterations}",
   "successor": "F[+P(i / {lsystem.polystichum-munitum.iterations})]F[-P(i / {lsystem.polystichum-munitum.iterations})]'A(i + 1)"}
]}
```

- A plain string is a rule with no parameters and one unconditional case: every pre-#28 grammar is still valid as written.
- `params` names the module's parameters (`[a-z_][a-z0-9_]*`, not a keyword or function name). Every use of the module, in the axiom or any successor, passes exactly that many arguments.
- `cases` are tried in order; the **first** whose `condition` holds rewrites the module. A case with no `condition` always holds. If none holds, the module stays as it is.
- A **successor** (and the axiom) is a sequence of modules: a symbol, optionally followed by `(expr, expr, …)`. Whitespace is ignored. Brackets must balance. In the axiom, expressions may use tokens but no parameters.
- `F`, `L`, `'`, `[` and `]` take no arguments yet, and a turn symbol takes none (its bound angle) or one, `+(x)`: x degrees (#24); lengths, explicit turn angles and 3D posture come with #25/#26.
- Rewriting is parallel: every module of the word is rewritten from the previous word.

`probability` on a case (stochastic rules, seeded generator): docs/GRAMMAR-STOCHASTIC.md (#29). `left` / `right` context on a case: docs/GRAMMAR-CONTEXT.md (#30).

## Expressions
```
expr  := and ("or" and)*
and   := not ("and" not)*
not   := "not" not | cmp
cmp   := sum (("<" | "<=" | ">" | ">=" | "==" | "!=") sum)?      comparisons do not chain
sum   := prod (("+" | "-") prod)*
prod  := unary (("*" | "/") unary)*
unary := "-" unary | pow
pow   := atom ("^" unary)?                                       right-associative; -x ^ 2 = -(x ^ 2)
atom  := number | name | "{" token-id "}" | func "(" expr ("," expr)* ")" | "(" expr ")"
func  := "min" | "max" (2 or more args) | "clamp" (x, lo, hi) | "profile" ({token}, t) | "sampled" ({token}, t)
number := digits ("." digits)?
```

- Two types, checked when parsed: numbers, and conditions (comparisons and `and`/`or`/`not`). A `condition` must be a condition; every argument must be a number. No truthiness.
- A `name` is a parameter of the rule; anything else is an error. A `{token}` is another canonical record's value; the validator requires it to be a `type: number` parameter.
- `profile({token}, t)` and `sampled({token}, t)` read a parameter's `context.profile` (docs/PROFILES.md, #24): the median at relative position `t`, and a seeded random value there. The token must be a number parameter that has a profile; `sampled()` draws, so it takes a seed and cannot be used in the axiom.
- Division by zero, a negative number to a fractional power, or any non-finite result is an error, not `Infinity` or `NaN`.
- The syntax is a subset of Python's expression syntax except `^` and `{token}`, so the L-Py export translates it textually (`^` → `**`, tokens → named constants, `clamp` defined in the file).

## In canonical (validator rules)
| Rule (fixtures folder) | Check |
|---|---|
| `grammar-parse` | every rule, condition, successor and the axiom parse and type-check; no unbound names |
| `module-arity` | every module gets as many arguments as its rule declares (symbols without a rule take none) |
| `grammar-tokens` | every `{token}` in an expression is a number parameter; a `profile()` / `sampled()` token has a `context.profile`; no `sampled()` in the axiom |
| `grammar-literals` | no number literals but `0`, `1`, `2` (structural constants); every other number is a token, so each number in a grown plant traces to a measurement or a labelled hand estimate |
| `turns-bound` | every turn symbol in the axiom or a successor is bound in the species' `turns` |

Descriptor checks (docs/SCHEMA.md) read each rule's **first case**, parameters stripped (`F[+P(t)]A(t+1)` → `F[+P]A`).

## Module strings and conformance
A module string writes an expanded word as symbols with their arguments: `F[+P(0.5)]A(1,2)`. Numbers are rounded to 6 decimals with trailing zeros and point dropped, and `-0` is `0` (Python `f"{x:.6f}"`, JS `toFixed(6)`; these can differ on an exact binary tie at the 7th decimal, so conformance grammars avoid those values).

`core/check/grammar/conformance.json` (exported as `@lsys-tokens/core/grammar-conformance.json`) is one grammar exercising every construct but `profile()` and `sampled()` (its `profiles` section, #24, covers them), with its expected module strings at n = 1…4. Every evaluator must reproduce them exactly, in `npm run all` and CI:

- reference, `core/intake/grammar.py`, and the L-Py export as `plant-modelling` writes it, expanded by a small reader of that L-Py subset (`python3 -m check.grammar_conformance`; length, F's length and turn angles are dropped from L-Py's modules before comparing, since they are interpretation, not grammar). L-Py itself is not run.
- the viewer, `apps/viewer/src/lib/grammar.ts` (`npm run test -w apps/viewer`).

A new evaluator joins the same check. Changing the language means changing all three and the doc together.
