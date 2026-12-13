# unit-safe

A dimensional-analysis calculator that refuses unit mistakes.

Every quantity carries a value **and** a dimension vector
(length, mass, time, current, temperature, amount, luminous intensity, data).
Addition, subtraction and comparison of incompatible dimensions are rejected with
an explanation; multiplication and division combine dimensions correctly.

```
72 km/h to m/s        → 20 m/s
5 m + 3 s             → Cannot add length and time — dimensions must match.
1 lbf*s to N*s        → 4.4482216153 N·s
60 km/h * 2 h to km   → 120 km
2 kg * 9.81 m/s^2 to N → 19.62 N
100 degC to degF      → 212 degF
5 km > 3 mi           → true
```

## Why

Unit errors pass every ordinary arithmetic check. In 1999 NASA's Mars Climate
Orbiter was lost because impulse values in pound-force seconds were read as
newton-seconds — same dimension, different magnitude, ~$125M gone. Ordinary
calculators and converter sites happily add metres to seconds. unit-safe makes
the dimension part of the number, so the mistake is caught at input time.

## Features

- Expression parser (no `eval`): `+ - * / ^`, parentheses, `sqrt()`, `abs()`,
  comparisons (`> < >= <= == !=`), conversion with `to` / `in` / `->`.
- SI + common imperial and Indian units (quintal, lakh-scale data units, knots…),
  exact NIST conversion factors where definitions exist.
- Affine temperature scales (°C, °F, K) including negatives: `-40 degC to degF → -40`.
- Data units are their own dimension: bytes can never be added to metres.
- Runs fully offline in the browser; the same core module runs under Node tests.

## Correctness

Core: [`packages/math-core/units.js`](../../math-core/units.js) ·
Tests: [`tests/units.test.mjs`](../../../tests/units.test.mjs) — run `npm test` at repo root.

- Known values vs exact NIST definitions (inch, pound, pound-force, gallon, atmosphere…).
- Property tests: conversion round-trip for every unit; dimension algebra is
  associative and invertible over random unit triples.
- Mars Orbiter regression: `1 lbf*s == 1 N*s` is **false**, the factor is explicit,
  and impulse + force is refused.

## Honest limits

- v1 covers mechanics, electrical, thermal, data and everyday units — not currency
  (exchange rates need live data), not logarithmic units (dB), not compound
  temperature arithmetic beyond conversion.
- Angles are dimensionless (rad/deg); torque and energy share dimensions, as in physics.
- Very large/small magnitudes use exponential notation.
