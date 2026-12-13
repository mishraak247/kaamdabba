# Contributing to kaamdabba

Thanks for helping build daily-use tools that respect privacy.

## The quality gate (every tool, no exceptions)
1. **Evidenced problem** — link real evidence (issues, forums, surveys, official data), not vibes.
2. **Offline + no-upload** — runs 100% in the browser, works in airplane mode after first load, zero analytics/accounts/paid APIs.
3. **Tests** — any math ships known-value tests (cite the source) plus property tests. `npm test` must pass.
4. **README per tool** — problem, how it works, honest limits, privacy note.
5. **Accessibility** — keyboard-complete, labelled controls, contrast-checked.
6. **No placeholders** — a tool ships working or not at all.

## Add a tool in one folder
1. Create `packages/tools/<your-tool>/` with `meta.json`, `index.html`, your JS, and `README.md`.
2. Add `"<your-tool>"` to `packages/tools/registry.json` (one line — shell code never changes).
3. Add its files to the precache list in `sw.js` and bump the cache version.
4. Put shared math in `packages/math-core/` with tests in `tests/`.
5. Open a PR describing the problem evidence and how you verified offline behaviour.

## Languages
UI strings live in `i18n/*.json` (English, Hindi, Marathi). Translations are very welcome —
keep them natural, not word-for-word.

## What we won't merge
Clones of existing toolboxes, wrappers around paid APIs, anything handling money or credentials,
scrapers that break site terms, trackers, or tools that upload user files.
