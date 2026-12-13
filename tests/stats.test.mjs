import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalCdf, normalInv, tCdf, tInv, twoProportion,
         sampleSizeProportions, meanCi, simulateNull,
         interpretPValue, interpretCi } from '../packages/math-core/stats.js';

const approx = (actual, expected, tol = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tol, `expected ${actual} ≈ ${expected} (±${tol})`);

test('known values: normal distribution', () => {
  approx(normalCdf(0), 0.5, 1e-15);
  approx(normalCdf(1.96), 0.9750021048517795, 1e-12);
  approx(normalCdf(-1), 0.15865525393145707, 1e-12);
  approx(normalInv(0.975), 1.959963984540054, 1e-9);
  approx(normalInv(0.8), 0.8416212335729143, 1e-9);
  approx(normalInv(0.5), 0, 1e-15);
});

test('known values: Student t quantiles (textbook tables)', () => {
  approx(tInv(0.975, 1), 12.706204736432095, 1e-9);
  approx(tInv(0.975, 10), 2.2281388519649385, 1e-9);
  approx(tInv(0.975, 30), 2.0422724563012373, 1e-9);
  approx(tCdf(0, 7), 0.5, 1e-15);
  approx(tCdf(2.2281388519649385, 10), 0.975, 1e-9);
});

test('known value: two-proportion worked example 100/1000 vs 130/1000', () => {
  const r = twoProportion({ aSuccess: 100, aTotal: 1000, bSuccess: 130, bTotal: 1000 });
  approx(r.diff, 0.03, 1e-15);
  approx(r.z, 2.102740605622114, 1e-12);
  approx(r.pValue, 0.03548845046647475, 1e-12);
  approx(r.ci[0], 0.0020679344394135615, 1e-12);
  approx(r.ci[1], 0.057932065560586436, 1e-12);
  approx(r.cohenH, 0.09422485965996452, 1e-12);
  assert.equal(r.approxOk, true);
});

test('known values: sample size and mean CI', () => {
  assert.equal(sampleSizeProportions({ baseline: 0.10, target: 0.13 }), 1774);
  assert.equal(sampleSizeProportions({ baseline: 0.10, target: 0.11 }), 14751);
  const m = meanCi({ mean: 50, sd: 10, n: 25 });
  approx(m.crit, 2.0638985616280205, 1e-9);
  approx(m.ci[0], 45.87220287674395, 1e-9);
  approx(m.ci[1], 54.12779712325605, 1e-9);
});

test('property: normal CDF/inverse round-trip and symmetry', () => {
  for (const p of [0.001, 0.01, 0.1, 0.3, 0.5, 0.7, 0.9, 0.99, 0.999]) {
    approx(normalCdf(normalInv(p)), p, 1e-12);
    approx(normalInv(p), -normalInv(1 - p), 1e-12);
  }
});

test('property: swapping A and B flips sign, keeps p and CI width', () => {
  const r1 = twoProportion({ aSuccess: 40, aTotal: 500, bSuccess: 65, bTotal: 520 });
  const r2 = twoProportion({ aSuccess: 65, aTotal: 520, bSuccess: 40, bTotal: 500 });
  approx(r1.diff, -r2.diff, 1e-15);
  approx(r1.pValue, r2.pValue, 1e-15);
  approx(r1.ci[1] - r1.ci[0], r2.ci[1] - r2.ci[0], 1e-15);
});

test('property: CI contains the estimate; width shrinks as n grows', () => {
  let prevWidth = Infinity;
  for (const scale of [1, 4, 16, 64]) {
    const r = twoProportion({ aSuccess: 10 * scale, aTotal: 100 * scale,
                              bSuccess: 13 * scale, bTotal: 100 * scale });
    assert.ok(r.ci[0] <= r.diff && r.diff <= r.ci[1]);
    const width = r.ci[1] - r.ci[0];
    assert.ok(width < prevWidth, 'width must shrink with n');
    prevWidth = width;
  }
  let prevMargin = Infinity;
  for (const n of [5, 25, 125, 625]) {
    const m = meanCi({ mean: 0, sd: 10, n });
    assert.ok(m.ci[0] <= 0 && 0 <= m.ci[1]);
    assert.ok(m.margin < prevMargin);
    prevMargin = m.margin;
  }
});

test('property: smaller detectable change needs larger n; more power needs larger n', () => {
  const n = (t, power = 0.8) => sampleSizeProportions({ baseline: 0.10, target: t, power });
  assert.ok(n(0.11) > n(0.12) && n(0.12) > n(0.15));
  assert.ok(n(0.13, 0.9) > n(0.13, 0.8) && n(0.13, 0.8) > n(0.13, 0.5));
});

test('simulation convergence: false-positive rate ≈ alpha under no effect (seeded)', () => {
  const r = simulateNull({ rate: 0.1, nPerGroup: 500, trials: 2000, alpha: 0.05, seed: 42 });
  assert.ok(Math.abs(r.rate - 0.05) < 0.02, `rate ${r.rate} should be near 0.05`);
});

test('interpretation copy: correct statement + crossed-out misreadings always present', () => {
  for (const p of [0.001, 0.04, 0.2, 0.9]) {
    const i = interpretPValue(p);
    assert.match(i.correct, /no effect/);
    assert.ok(i.notMean.length >= 3);
    assert.ok(i.notMean.some((s) => /chance the null hypothesis is true/.test(s)));
  }
  assert.ok(interpretCi(0.95).notMean.length >= 2);
});

test('invalid inputs are refused', () => {
  assert.throws(() => twoProportion({ aSuccess: 5, aTotal: 4, bSuccess: 1, bTotal: 10 }), RangeError);
  assert.throws(() => sampleSizeProportions({ baseline: 0.1, target: 0.1 }), RangeError);
  assert.throws(() => meanCi({ mean: 0, sd: 1, n: 1 }), RangeError);
  assert.throws(() => normalInv(1), RangeError);
});
