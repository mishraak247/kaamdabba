# kaamdabba

**Daily-use tools. Nothing leaves your device.**

Free, open-source tools for **developers, creators, small businesses and university
students** — offline-first, no uploads, no accounts, no analytics, MIT licensed.
*Kaam* (work) + *dabba* (box): the work box.

![kaamdabba preview](docs/preview.svg)

## Why

Free online tools usually make you upload sensitive files to unknown servers, sit
behind paywalls or ads, or stop working without internet. The FBI warned about fake
free file-converter sites in March 2025. kaamdabba tools run **100% in your browser**,
keep working **offline after first load** (installable PWA), and ship with **tests**
wherever correctness matters. Don't take our word for it: load the site, switch on
airplane mode, and keep working.

## Tools

| Tool | For | What it does |
|---|---|---|
| [unit-safe](packages/tools/unit-safe/) | Developers, university, business, math | Dimensional-analysis calculator: every number carries its unit; `5 m + 3 s` is refused with an explanation. Exact NIST factors, temperature scales, comparisons. |
| [stats-honest](packages/tools/stats-honest/) | University, creators, business, developers, math | P-value / CI / A/B-test interpreter that says what your result does **not** mean. Effect size first, sample-size planner, no-effect simulation. |

New unique tool every week — see the roadmap issues. Next up:
`gst-invoice-check`, `caption-qa`, `portal-ready`.

## Run it

No build step, no dependencies.

```bash
git clone https://github.com/mishraak247/kaamdabba.git
cd kaamdabba
npm run serve        # or: python3 -m http.server 8000
# open http://localhost:8000
```

Live demo (GitHub Pages): https://mishraak247.github.io/kaamdabba/

## Test it

```bash
npm test             # node --test, zero dependencies
```

Math correctness is shown, not claimed: known-value tests against exact NIST
definitions and textbook statistics tables, property tests (conversion
round-trips, dimension algebra, CI width vs n), a seeded simulation-convergence
test, and a Mars Climate Orbiter regression case (`1 lbf*s` must never
silently equal `1 N*s`). CI runs the suite on Node 20 + 22 for every push/PR.

## How it's built

```
index.html, app.js, styles.css   PWA shell: search + audience filters
i18n/                            English / Hindi / Marathi strings
packages/tools/registry.json     one line per tool — shell never changes
packages/tools/<tool>/           meta.json + UI + README per tool
packages/math-core/              tested shared mathematics (browser + Node)
tests/                           node --test suites
sw.js                            offline precache
```

Adding a tool never touches shell code — see [CONTRIBUTING.md](CONTRIBUTING.md) and
the [quality gate](docs/quality-gate.md).

## Privacy promise

- No accounts, no analytics, no tracking, no ads.
- Your files and numbers never leave your device.
- The only storage is your language preference, locally.

## Licence

[MIT](LICENSE) © Harsh Mishra. Use it, embed it, improve it.
