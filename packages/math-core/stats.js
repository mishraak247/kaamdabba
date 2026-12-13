// stats-honest core: well-defined frequentist statistics only.
// Formulas: normal / Student-t distributions, two-proportion z-test,
// confidence intervals, Cohen's h, normal-approximation sample size.
// Interpretation copy follows the ASA Statement on Statistical
// Significance and P-Values (2016): a p-value is not the probability
// that a hypothesis is true, and significance is not effect size.

function check(cond, msg) { if (!cond) throw new RangeError(msg); }
const finite = (x, name) => check(Number.isFinite(x), `${name} must be a finite number`);

// --- Normal distribution -------------------------------------------------
// erf via Abramowitz & Stegun 7.1.26 refined series is not accurate enough
// for tail p-values; use the complementary error function continued
// fraction (Numerical Recipes erfc) for |x| >= 2.2 and a Maclaurin series
// otherwise. Accurate to ~1e-12 in the ranges used here.
export function erf(x) {
  finite(x, 'x');
  const ax = Math.abs(x);
  let y;
  if (ax < 2.2) {
    // Maclaurin series
    let term = x, sum = x;
    for (let n = 1; n < 60; n++) {
      term *= -(x * x) / n;
      const add = term / (2 * n + 1);
      sum += add;
      if (Math.abs(add) < 1e-16) break;
    }
    y = (2 / Math.sqrt(Math.PI)) * sum;
  } else {
    y = 1 - erfcPositive(ax) * Math.sign(x);
    if (x < 0) y = - (1 - erfcPositive(ax));
  }
  return y;
}
function erfcPositive(x) {
  // Continued fraction for erfc(x), x >= 2.2 (Lentz-style, NR 6.2)
  const tiny = 1e-300;
  let b = x + 0.5, c = 1 / tiny, d = 1 / b, h = d;
  for (let i = 1; i < 200; i++) {
    const an = -i * (i - 0.5);
    b += 2;
    d = an * d + b; if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c; if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return Math.exp(-x * x) * x * h / Math.sqrt(Math.PI);
}

export function normalCdf(z) {
  finite(z, 'z');
  return 0.5 * (1 + erf(z / Math.SQRT2));
}
export function normalPdf(z) {
  finite(z, 'z');
  return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
}

// Inverse normal CDF: Acklam's rational approximation + one Halley step.
export function normalInv(p) {
  check(p > 0 && p < 1, 'p must be between 0 and 1 (exclusive)');
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285984469534e+02,
             1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02,
             6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00,
             -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00,
             3.754408661907416e+00];
  const plow = 0.02425, phigh = 1 - plow;
  let q, r, x;
  if (p < plow) {
    q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= phigh) {
    q = p - 0.5; r = q * q;
    x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
        (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
         ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  // Halley refinement
  const e = normalCdf(x) - p;
  const u = e * Math.sqrt(2 * Math.PI) * Math.exp(0.5 * x * x);
  return x - u / (1 + 0.5 * x * u);
}

// --- Student t via regularized incomplete beta ---------------------------
function logGamma(x) { // Lanczos
  const g = [0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  x -= 1;
  let a = g[0]; const t = x + 7.5;
  for (let i = 1; i < g.length; i++) a += g[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
function betaCf(a, b, x) {
  const MAX = 300, EPS = 3e-16, FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d; let h = d;
  for (let m = 1; m <= MAX; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c; h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
export function incompleteBeta(x, a, b) {
  check(x >= 0 && x <= 1, 'x must be in [0,1]');
  check(a > 0 && b > 0, 'a,b must be positive');
  if (x === 0 || x === 1) return x;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) +
    a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) return bt * betaCf(a, b, x) / a;
  return 1 - bt * betaCf(b, a, 1 - x) / b;
}
export function tCdf(t, df) {
  finite(t, 't'); check(df > 0, 'df must be positive');
  const x = df / (df + t * t);
  const ib = incompleteBeta(x, df / 2, 0.5);
  return t >= 0 ? 1 - 0.5 * ib : 0.5 * ib;
}
export function tInv(p, df) {
  check(p > 0 && p < 1, 'p must be between 0 and 1 (exclusive)');
  check(df > 0, 'df must be positive');
  let lo = -100, hi = 100;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (tCdf(mid, df) < p) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

// --- Two-proportion A/B test ---------------------------------------------
export function twoProportion({ aSuccess, aTotal, bSuccess, bTotal, confidence = 0.95 }) {
  for (const [v, n] of [[aSuccess,'A successes'],[aTotal,'A total'],[bSuccess,'B successes'],[bTotal,'B total']]) {
    check(Number.isInteger(v) && v >= 0, `${n} must be a non-negative whole number`);
  }
  check(aTotal > 0 && bTotal > 0, 'group totals must be positive');
  check(aSuccess <= aTotal && bSuccess <= bTotal, 'successes cannot exceed totals');
  check(confidence > 0 && confidence < 1, 'confidence must be between 0 and 1');
  const pA = aSuccess / aTotal, pB = bSuccess / bTotal;
  const diff = pB - pA;
  const pooled = (aSuccess + bSuccess) / (aTotal + bTotal);
  const sePooled = Math.sqrt(pooled * (1 - pooled) * (1 / aTotal + 1 / bTotal));
  const seDiff = Math.sqrt(pA * (1 - pA) / aTotal + pB * (1 - pB) / bTotal);
  const z = sePooled === 0 ? 0 : diff / sePooled;
  const pValue = 2 * (1 - normalCdf(Math.abs(z)));
  const crit = normalInv(1 - (1 - confidence) / 2);
  const ci = [diff - crit * seDiff, diff + crit * seDiff];
  const cohenH = 2 * Math.asin(Math.sqrt(pB)) - 2 * Math.asin(Math.sqrt(pA));
  const relativeLift = pA === 0 ? null : diff / pA;
  // Normal-approximation validity check (expected counts rule of thumb)
  const minExpected = Math.min(aTotal * pooled, aTotal * (1 - pooled),
                               bTotal * pooled, bTotal * (1 - pooled));
  return { pA, pB, diff, relativeLift, z, pValue, ci, confidence, cohenH,
           seDiff, minExpected, approxOk: minExpected >= 5 };
}

// Sample size per group (equal groups, two-sided alpha, normal approx,
// pooled variance under H0 + unpooled under H1 — standard textbook form).
export function sampleSizeProportions({ baseline, target, alpha = 0.05, power = 0.8 }) {
  check(baseline > 0 && baseline < 1, 'baseline must be between 0 and 1');
  check(target > 0 && target < 1, 'target must be between 0 and 1');
  check(baseline !== target, 'baseline and target must differ');
  check(alpha > 0 && alpha < 1 && power > 0 && power < 1, 'alpha/power must be between 0 and 1');
  const za = normalInv(1 - alpha / 2), zb = normalInv(power);
  const pbar = (baseline + target) / 2;
  const n = (za * Math.sqrt(2 * pbar * (1 - pbar)) +
             zb * Math.sqrt(baseline * (1 - baseline) + target * (1 - target))) ** 2 /
            (target - baseline) ** 2;
  return Math.ceil(n);
}

// --- Confidence interval for a mean (t) ----------------------------------
export function meanCi({ mean, sd, n, confidence = 0.95 }) {
  finite(mean, 'mean'); check(sd >= 0, 'sd must be non-negative');
  check(Number.isInteger(n) && n >= 2, 'n must be a whole number >= 2');
  check(confidence > 0 && confidence < 1, 'confidence must be between 0 and 1');
  const df = n - 1;
  const crit = tInv(1 - (1 - confidence) / 2, df);
  const se = sd / Math.sqrt(n);
  const margin = crit * se;
  return { mean, sd, n, df, crit, se, margin, ci: [mean - margin, mean + margin], confidence };
}

// --- Seeded simulation: how often "significance" appears under no effect -
export function simulateNull({ rate = 0.1, nPerGroup = 1000, trials = 2000, alpha = 0.05, seed = 42 } = {}) {
  check(rate > 0 && rate < 1, 'rate must be between 0 and 1');
  check(Number.isInteger(nPerGroup) && nPerGroup > 0, 'nPerGroup must be positive');
  check(Number.isInteger(trials) && trials > 0, 'trials must be positive');
  let s = seed >>> 0;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const draw = () => { let k = 0; for (let i = 0; i < nPerGroup; i++) if (rand() < rate) k++; return k; };
  let significant = 0;
  for (let t = 0; t < trials; t++) {
    const r = twoProportion({ aSuccess: draw(), aTotal: nPerGroup, bSuccess: draw(), bTotal: nPerGroup });
    if (r.pValue < alpha) significant++;
  }
  return { trials, significant, rate: significant / trials, alpha };
}

// --- Honest interpretation copy (ASA 2016 aligned) ------------------------
export function interpretPValue(p) {
  check(p >= 0 && p <= 1, 'p must be between 0 and 1');
  return {
    correct: `If there were truly no effect (and the model assumptions held), data at least this extreme would occur about ${(p * 100).toPrecision(3)}% of the time. Smaller p = data less compatible with "no effect".`,
    notMean: [
      `It does NOT mean there is a ${(p * 100).toPrecision(3)}% chance the null hypothesis is true.`,
      `It does NOT mean there is a ${((1 - p) * 100).toPrecision(3)}% chance the effect is real.`,
      'It does NOT measure how big or important the effect is — check the effect size and confidence interval.',
      p >= 0.05
        ? 'p ≥ 0.05 does NOT prove "no effect" — the study may simply be too small (check the CI width / power).'
        : 'p < 0.05 does NOT prove the effect matters in practice — a tiny effect can be "significant" with a huge sample.',
    ],
  };
}
export function interpretCi(confidence = 0.95) {
  const pct = Math.round(confidence * 100);
  return {
    correct: `The method that built this interval captures the true value in about ${pct}% of repeated studies. Values inside the interval are more compatible with the data than values outside it.`,
    notMean: [
      `It does NOT mean there is a ${pct}% probability the true value lies inside this one interval.`,
      `It does NOT mean ${pct}% of future observations or sample means will fall inside it.`,
    ],
  };
}
