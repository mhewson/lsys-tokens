---
name: For Claude
about: A task written to be picked up cold by an AI session (or a person)
labels: for-claude
---

## Goal
<!-- One or two sentences: what is true when this is done. -->

## Background
<!-- Why now; links to issues, decisions or sources. -->

## Read first
<!-- The docs and files this task depends on, from CLAUDE.md's "Read first" table plus anything specific.
     Keep the set small (under 40 KB); name generated files only as "inspect with a script". -->
- `README.md`
-

## Acceptance
<!-- Checkable statements. `npm run all` passing is assumed. -->
-

## Non-goals
<!-- What not to do, including tempting neighbours. -->
-

## When done
<!-- Leave as is: every task ends this way (CLAUDE.md → Rules). -->
`npm run all`, a `docs/CHANGELOG.md` entry, a decision if a choice would surprise a reader. Then **file follow-ups**: a new `for-claude` issue for each gap, limitation or deferred part this work surfaced (or a comment on an open issue that already covers it), listed under "Follow-ups" in the PR and the closing comment ("none" if none). Finally, the **backlog sweep** (CLAUDE.md → Rules): what you updated, which issues need updating or have changed (update them), which need adding, and a ready-to-paste prompt for the next item.
