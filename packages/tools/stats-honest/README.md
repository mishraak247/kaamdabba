# stats-honest

P-value, confidence-interval and A/B-test interpreter that says what your
result does **not** mean. Effect size and interval first; misreadings
explicitly crossed out. Offline, no uploads, English/Hindi/Marathi UI.

## The problem (evidence)

- A systematic review of 55 empirical studies (1963–2024, 15,000+
  participants: students, researchers, clinicians, educators) found
  "widespread and persistent misunderstandings" of p-values, significance
  and confidence intervals — inverse-probability fallacy, p read as the
  probability a hypothesis is true, significance conflated with practical
  relevance, CIs read as probability ranges for the true value.
  Lytsy et al., *PLOS One* (2026): https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0362071
- The American Statistical Association's 2016 *Statement on Statistical
  Significance and P-Values* (six principles) is the wording standard this
  tool follows: https://www.amstat.org/asa/files/pdfs/P-ValueStatement.pdf

Existing calculators output a number and stop; they do not stop the wrong
conclusion, and A/B tools rarely show power/sample-size planning or what
"significant" looks like under no effect. That gap is this tool.

## What it does

- **A/B two proportions** — rates, difference in percentage points,
  relative lift, 95% CI for the difference, z, two-sided p, Cohen's h,
  correct interpretation + crossed-out misinterpretations; warns when
  expected counts < 5 (normal approximation unreliable).
- **Sample-size planner** — per-group n for baseline → target at α = 0.05
  with chosen power (normal approximation, standard textbook form).
- **Mean CI (t)** — Student-t interval with df and critical value shown.
- **No-effect simulation** — 2,000 simulated A/B tests with identical
  groups; ~5% still read "significant", making the false-positive rate
  concrete.

## Correctness

Core maths in `packages/math-core/stats.js` (shared, browser + Node),
tested in `tests/stats.test.mjs`: known values (Φ(1.96), z₀.₉₇₅,
t quantiles vs textbook tables, a worked two-proportion example),
property tests (CI contains estimate, width shrinks with n, swapping
groups flips sign not p, smaller detectable change ⇒ larger n), and a
seeded simulation-convergence test (false-positive rate ≈ α).

## Honest limits

v1 is deliberately narrow: two-proportion z-test, normal-approximation
sample size, t interval for a mean. No exact tests, no multiple-comparison
correction, no Bayesian mode, no advice claims. Interpretation copy is
English (UI chrome is EN/HI/MR) — translations of the interpretation
sentences are a welcome contribution, but they must stay ASA-accurate.
