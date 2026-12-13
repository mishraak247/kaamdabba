import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, UNITS, lookupUnit, Quantity, DimensionError, ParseError } from '../packages/math-core/units.js';

const val = (expr) => evaluate(expr).value;
const approx = (actual, expected, rel = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= rel * Math.max(1, Math.abs(expected)),
    `expected ${actual} ≈ ${expected}`);

test('known values: exact NIST definitions', () => {
  approx(val('1 in to m'), 0.0254, 1e-12);
  approx(val('1 ft to m'), 0.3048, 1e-12);
  approx(val('1 mi to m'), 1609.344, 1e-12);
  approx(val('1 lb to kg'), 0.45359237, 1e-12);
  approx(val('1 lbf to N'), 4.4482216152605, 1e-12);
  approx(val('1 gal to L'), 3.785411784, 1e-12);
  approx(val('1 atm to Pa'), 101325, 1e-12);
  approx(val('1 cal to J'), 4.184, 1e-12);
  approx(val('1 kWh to J'), 3.6e6, 1e-12);
  approx(val('1 acre to m^2'), 4046.8564224, 1e-12);
  approx(val('1 hp to W'), 745.6998715822702, 1e-12);
});

test('everyday conversions', () => {
  approx(val('72 km/h to m/s'), 20);
  approx(val('100 km/h to mph'.replace('mph', 'mi/h')), 62.1371192237334, 1e-9);
  approx(val('5 km to mi'), 3.1068559611866697, 1e-9);
  approx(val('1 GB to MB'), 1000);
  approx(val('1 GiB to MiB'), 1024);
  approx(val('2 h + 30 min to min'), 150);
  approx(val('1 quintal to kg'), 100);
});

test('temperature affine scales', () => {
  approx(val('0 degC to K'), 273.15, 1e-12);
  approx(val('32 degF to degC'), 0, 1e-12);
  approx(val('212 degF to degC'), 100, 1e-12);
  approx(val('-40 degC to degF'), -40, 1e-12);
  approx(val('100 degC to degF'), 212, 1e-12);
});

test('dimension algebra: multiplication and division combine dimensions', () => {
  approx(val('10 m / 2 s to m/s'), 5);
  approx(val('60 km/h * 2 h to km'), 120);
  approx(val('2 kg * 3 m/s^2 to N'), 6);
  approx(val('100 W * 2 h to kWh'), 0.2);
  approx(val('12 V / 4 ohm to A'), 3);
  approx(val('sqrt(9 m^2) to m'), 3);
  approx(val('(3 m)^2 to m^2'), 9);
  approx(val('50 percent * 200'), 100);
});

test('incompatible dimensions are refused, with explanation', () => {
  for (const expr of ['5 m + 3 s', '5 kg - 2 m', '5 m to s', '5 m > 3 kg', '10 B + 5 m', '3 Hz + 2 m']) {
    assert.throws(() => evaluate(expr), DimensionError, expr);
  }
  assert.throws(() => evaluate('5 m + 3 s'), /length.*time|time.*length/);
});

test('Mars Orbiter regression: lbf·s is not N·s', () => {
  // 1999: impulse in pound-force seconds was read as newton-seconds; the
  // spacecraft was lost. Same dimension, different magnitude — the factor
  // must be explicit, never silently 1.
  approx(val('1 lbf*s to N*s'), 4.4482216152605, 1e-12);
  assert.equal(evaluate('1 lbf*s == 1 N*s').result, false);
  assert.equal(evaluate('1 lbf*s > 1 N*s').result, true);
  // And impulse can never be added to force:
  assert.throws(() => evaluate('1 lbf*s + 1 N'), DimensionError);
});

test('comparisons within a dimension', () => {
  assert.equal(evaluate('5 km > 3 mi').result, true);
  assert.equal(evaluate('1 m == 100 cm').result, true);
  assert.equal(evaluate('1 h < 59 min').result, false);
  assert.equal(evaluate('1 kg >= 1000 g').result, true);
});

test('parser: precedence, parentheses, implicit multiplication, errors', () => {
  approx(val('2 + 3 * 4'), 14);
  approx(val('(2 + 3) * 4'), 20);
  approx(val('2 (3 m) to m'), 6);
  approx(val('-5 m + 8 m to m'), 3);
  approx(val('1.5e3 m to km'), 1.5);
  assert.throws(() => evaluate('5 blargh'), ParseError);
  assert.throws(() => evaluate('5 m +'), ParseError);
  assert.throws(() => evaluate(''), ParseError);
  assert.throws(() => evaluate('5 m / 0'), DimensionError);
  assert.throws(() => evaluate('alert(1)'), ParseError); // no eval, unknown names refused
});

// Deterministic RNG for property tests.
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

test('property: conversion round-trip for every unit', () => {
  const rand = rng(42);
  for (const unit of UNITS) {
    if (unit.offset) continue; // affine scales covered above
    for (let i = 0; i < 5; i++) {
      const x = 0.001 + rand() * 1000;
      const q = new Quantity(x * unit.factor, unit.dims);
      const back = q.to({ factor: unit.factor, dims: unit.dims, offset: 0, label: unit.symbol }).value;
      approx(back, x, 1e-12);
    }
  }
});

test('property: dimension algebra is associative and invertible', () => {
  const rand = rng(7);
  const pool = UNITS.filter((u) => !u.offset);
  const pick = () => pool[Math.floor(rand() * pool.length)];
  for (let i = 0; i < 200; i++) {
    const [a, b, c] = [pick(), pick(), pick()];
    const qa = new Quantity(2, a.dims), qb = new Quantity(3, b.dims), qc = new Quantity(5, c.dims);
    assert.deepEqual(qa.mul(qb).mul(qc).dims, qa.mul(qb.mul(qc)).dims);
    assert.deepEqual(qa.mul(qb).div(qb).dims, qa.dims);
    approx(qa.mul(qb).div(qb).valueSI, qa.valueSI, 1e-12);
  }
});

test('property: adding same-dimension quantities commutes and scales', () => {
  const rand = rng(99);
  for (let i = 0; i < 100; i++) {
    const a = rand() * 100, b = rand() * 100;
    approx(val(`${a} km + ${b} m to m`), a * 1000 + b, 1e-9);
    approx(val(`${a} km + ${b} m to m`), val(`${b} m + ${a} km to m`), 1e-12);
  }
});

test('aliases resolve', () => {
  assert.equal(lookupUnit('kilometres').symbol, 'km');
  assert.equal(lookupUnit('lbs').symbol, 'lb');
  assert.equal(lookupUnit('Ω').symbol, 'ohm');
  approx(val('5 kilometres to metres'), 5000);
});
