import { twoProportion, sampleSizeProportions, meanCi, simulateNull,
         interpretPValue, interpretCi } from '../../math-core/stats.js';

const STRINGS = {
  en: { lang: 'Language', ab: 'A/B test: two proportions', planH: 'Plan first: sample size per group',
    meanH: 'Confidence interval for a mean (t)', simH: 'See it: “significance” when nothing is happening',
    intro: 'Calculators give you a p-value and stop — then the wrong conclusion walks in. A systematic review of 55 studies (15,000+ participants) found p-values and confidence intervals are persistently misread, even by researchers. This tool puts the effect size and interval first, and explicitly crosses out what your result does not mean, following the American Statistical Association’s 2016 statement.',
    aTotal: 'Group A total', aSuccess: 'Group A successes', bTotal: 'Group B total', bSuccess: 'Group B successes',
    analyse: 'Analyse', analyse2: 'Analyse', baseline: 'Baseline rate %', target: 'Smallest change worth detecting %',
    power: 'Power %', plan: 'Calculate n', mean: 'Sample mean', sd: 'Sample SD', n: 'Sample size n',
    simulate: 'Run 2,000 simulated tests' },
  hi: { lang: 'भाषा', ab: 'A/B test: दो अनुपात', planH: 'पहले योजना: प्रति समूह sample size',
    meanH: 'औसत का confidence interval (t)', simH: 'देखें: जब कुछ हो ही नहीं रहा, तब भी “significance”',
    intro: 'कैलकुलेटर p-value देकर रुक जाते हैं — फिर गलत निष्कर्ष आ जाता है। 55 अध्ययनों (15,000+ प्रतिभागी) की systematic review में पाया गया कि p-value और confidence interval लगातार गलत पढ़े जाते हैं, शोधकर्ताओं द्वारा भी। यह औज़ार effect size और interval को पहले रखता है और स्पष्ट बताता है कि आपके परिणाम का क्या अर्थ नहीं है (ASA 2016)।',
    aTotal: 'समूह A कुल', aSuccess: 'समूह A सफलताएँ', bTotal: 'समूह B कुल', bSuccess: 'समूह B सफलताएँ',
    analyse: 'विश्लेषण करें', analyse2: 'विश्लेषण करें', baseline: 'आधार दर %', target: 'पकड़ने योग्य सबसे छोटा बदलाव %',
    power: 'Power %', plan: 'n निकालें', mean: 'नमूना औसत', sd: 'नमूना SD', n: 'नमूना आकार n',
    simulate: '2,000 simulated test चलाएँ' },
  mr: { lang: 'भाषा', ab: 'A/B test: दोन प्रमाणे', planH: 'आधी योजना: प्रति गट sample size',
    meanH: 'सरासरीचा confidence interval (t)', simH: 'पहा: काहीच घडत नसतानाही “significance”',
    intro: 'कॅल्क्युलेटर p-value देऊन थांबतात — मग चुकीचा निष्कर्ष येतो. 55 अभ्यासांच्या (15,000+ सहभागी) systematic review मध्ये p-value आणि confidence interval सातत्याने चुकीचे वाचले जातात, संशोधकांकडूनही, असे आढळले. हे साधन effect size आणि interval प्रथम ठेवते आणि तुमच्या निकालाचा अर्थ काय नाही हे स्पष्ट सांगते (ASA 2016).',
    aTotal: 'गट A एकूण', aSuccess: 'गट A यश', bTotal: 'गट B एकूण', bSuccess: 'गट B यश',
    analyse: 'विश्लेषण करा', analyse2: 'विश्लेषण करा', baseline: 'मूळ दर %', target: 'शोधण्याजोगा सर्वात लहान बदल %',
    power: 'Power %', plan: 'n काढा', mean: 'नमुना सरासरी', sd: 'नमुना SD', n: 'नमुना आकार n',
    simulate: '2,000 simulated test चालवा' },
};
const $ = (id) => document.getElementById(id);
const pct = (x, d = 2) => `${(x * 100).toFixed(d)}%`;
const pp = (x) => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(2)} percentage points`;

function render(el, lines, notMean) {
  el.innerHTML = '';
  el.classList.remove('error');
  for (const line of lines) {
    const p = document.createElement('p'); p.textContent = line; el.appendChild(p);
  }
  if (notMean?.length) {
    const h = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = 'What this does NOT mean:';
    h.appendChild(strong); el.appendChild(h);
    const ul = document.createElement('ul'); ul.className = 'not-mean';
    for (const item of notMean) {
      const li = document.createElement('li');
      const s = document.createElement('s'); s.textContent = item;
      li.appendChild(s); ul.appendChild(li);
    }
    el.appendChild(ul);
  }
}
function fail(el, err) { el.textContent = err.message; el.classList.add('error'); }

function runAb() {
  try {
    const r = twoProportion({
      aSuccess: +$('a-success').value, aTotal: +$('a-total').value,
      bSuccess: +$('b-success').value, bTotal: +$('b-total').value });
    const interp = interpretPValue(r.pValue);
    render($('ab-result'), [
      `Effect first: A ${pct(r.pA)} → B ${pct(r.pB)} = ${pp(r.diff)}` +
        (r.relativeLift === null ? '' : ` (${r.relativeLift >= 0 ? '+' : ''}${(r.relativeLift * 100).toFixed(1)}% relative)`),
      `95% CI for the difference: ${pp(r.ci[0])} to ${pp(r.ci[1])}. ${interpretCi(0.95).correct}`,
      `z = ${r.z.toFixed(3)}, p = ${r.pValue.toPrecision(3)} (two-sided), Cohen’s h = ${r.cohenH.toFixed(3)}.`,
      interp.correct,
      r.approxOk ? '' : `⚠ Expected counts are small (min ${r.minExpected.toFixed(1)} < 5): the normal approximation may be unreliable — use an exact test for a decision.`,
    ].filter(Boolean), [...interp.notMean, ...interpretCi(0.95).notMean]);
  } catch (err) { fail($('ab-result'), err); }
}
function runPlan() {
  try {
    const baseline = +$('baseline').value / 100, target = +$('target').value / 100;
    const n = sampleSizeProportions({ baseline, target, power: +$('power').value / 100 });
    render($('plan-result'), [
      `You need about ${n.toLocaleString('en-IN')} per group (${(2 * n).toLocaleString('en-IN')} total) ` +
      `to have ${$('power').value}% power to detect ${pct(baseline)} → ${pct(target)} at α = 0.05 (two-sided).`,
      'Decide this number before the test starts. Peeking and stopping early when p < 0.05 inflates false positives well above 5%.',
      'Smaller changes need dramatically more data — try halving the change and watch n roughly quadruple.',
    ], ['A non-significant result from a smaller sample does NOT prove there is no effect — it was never powered to see it.']);
  } catch (err) { fail($('plan-result'), err); }
}
function runMean() {
  try {
    const r = meanCi({ mean: +$('mean').value, sd: +$('sd').value, n: +$('n').value });
    render($('mean-result'), [
      `Mean ${r.mean}, 95% CI: ${r.ci[0].toFixed(3)} to ${r.ci[1].toFixed(3)} ` +
      `(t crit ${r.crit.toFixed(3)}, df ${r.df}, margin ±${r.margin.toFixed(3)}).`,
      interpretCi(0.95).correct,
    ], interpretCi(0.95).notMean);
  } catch (err) { fail($('mean-result'), err); }
}
function runSim() {
  $('sim-result').textContent = 'Running…';
  setTimeout(() => {
    try {
      const r = simulateNull({ trials: 2000, nPerGroup: 1000, rate: 0.1 });
      render($('sim-result'), [
        `${r.significant} of ${r.trials.toLocaleString('en-IN')} tests (${pct(r.rate, 1)}) came out “significant” ` +
        `even though both groups had the identical 10% rate.`,
        'That ~5% is the false-positive rate you accept when you use p < 0.05. It is not a 5% chance your hypothesis is true.',
      ], ['“Significant” does NOT mean the effect is real, large, or will replicate.']);
    } catch (err) { fail($('sim-result'), err); }
  }, 10);
}

function applyLang(lang) {
  const s = STRINGS[lang] || STRINGS.en;
  document.documentElement.lang = lang;
  $('lang-label').textContent = s.lang;
  $('intro').textContent = s.intro;
  $('ab-heading').textContent = s.ab;
  $('plan-heading').textContent = s.planH;
  $('mean-heading').textContent = s.meanH;
  $('sim-heading').textContent = s.simH;
  document.querySelectorAll('[data-s]').forEach((el) => {
    if (s[el.dataset.s]) el.textContent = s[el.dataset.s];
  });
  localStorage.setItem('kaamdabba-lang', lang);
}
const saved = localStorage.getItem('kaamdabba-lang');
if (saved && STRINGS[saved]) $('lang').value = saved;
applyLang($('lang').value);
$('lang').addEventListener('change', () => applyLang($('lang').value));
$('ab-form').addEventListener('submit', (e) => { e.preventDefault(); runAb(); });
$('plan-form').addEventListener('submit', (e) => { e.preventDefault(); runPlan(); });
$('mean-form').addEventListener('submit', (e) => { e.preventDefault(); runMean(); });
$('sim-run').addEventListener('click', runSim);
runAb(); runPlan(); runMean();
