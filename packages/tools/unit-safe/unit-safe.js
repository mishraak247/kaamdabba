import { evaluate, UNITS, describeDims } from '../../math-core/units.js';

const STRINGS = {
  en: { lang: 'Language', go: 'Calculate', expr: 'Expression', units: 'Supported units', filter: 'Filter units',
    intro: "A calculator that refuses unit mistakes. Every number carries its unit and dimension, so 5 m + 3 s is rejected with an explanation instead of silently producing nonsense — the class of error that destroyed NASA's Mars Climate Orbiter in 1999, when pound-force seconds were read as newton-seconds." },
  hi: { lang: 'भाषा', go: 'गणना करें', expr: 'अभिव्यक्ति', units: 'समर्थित इकाइयाँ', filter: 'इकाइयाँ छाँटें',
    intro: 'ऐसा कैलकुलेटर जो इकाई की गलतियाँ रोकता है। हर संख्या के साथ उसकी इकाई और विमा रहती है, इसलिए 5 m + 3 s स्पष्टीकरण के साथ अस्वीकार होता है — यही वह गलती है जिससे 1999 में NASA का Mars Climate Orbiter नष्ट हुआ था।' },
  mr: { lang: 'भाषा', go: 'गणना करा', expr: 'अभिव्यक्ती', units: 'समर्थित एकके', filter: 'एकके गाळा',
    intro: 'एककांच्या चुका नाकारणारा कॅल्क्युलेटर. प्रत्येक संख्येसोबत तिचे एकक आणि मिती असते, त्यामुळे 5 m + 3 s स्पष्टीकरणासह नाकारले जाते — हीच चूक 1999 मध्ये NASA च्या Mars Climate Orbiter च्या नाशाचे कारण ठरली.' },
};
const EXAMPLES = ['72 km/h to m/s', '5 m + 3 s', '1 lbf*s to N*s', '60 km/h * 2 h to km',
  '2 kg * 9.81 m/s^2 to N', '100 degC to degF', '1 GB to MiB', '5 km > 3 mi', '12 V / 4 ohm to A'];

const $ = (id) => document.getElementById(id);

function run() {
  const out = $('result');
  try {
    const r = evaluate($('expr').value);
    out.textContent = r.text;
    out.classList.remove('error');
  } catch (err) {
    out.textContent = err.message;
    out.classList.add('error');
  }
}

function renderUnits() {
  const q = $('unit-search').value.trim().toLowerCase();
  const tbody = $('unit-rows');
  tbody.innerHTML = '';
  for (const u of UNITS) {
    if (q && !`${u.symbol} ${u.name} ${u.aliases.join(' ')}`.toLowerCase().includes(q)) continue;
    const tr = document.createElement('tr');
    for (const text of [u.symbol, u.name, describeDims(u.dims)]) {
      const td = document.createElement('td'); td.textContent = text; tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
}

function applyLang(lang) {
  const s = STRINGS[lang] || STRINGS.en;
  document.documentElement.lang = lang;
  $('lang-label').textContent = s.lang;
  $('go').textContent = s.go;
  $('expr-label').textContent = s.expr;
  $('units-heading').textContent = s.units;
  $('unit-search-label').textContent = s.filter;
  $('intro').textContent = s.intro;
  localStorage.setItem('kaamdabba-lang', lang);
}

const saved = localStorage.getItem('kaamdabba-lang');
if (saved && STRINGS[saved]) $('lang').value = saved;
applyLang($('lang').value);
$('lang').addEventListener('change', () => applyLang($('lang').value));

for (const ex of EXAMPLES) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = ex;
  b.addEventListener('click', () => { $('expr').value = ex; run(); $('expr').focus(); });
  $('examples').appendChild(b);
}
$('form').addEventListener('submit', (e) => { e.preventDefault(); run(); });
$('expr').addEventListener('input', run);
$('unit-search').addEventListener('input', renderUnits);
renderUnits();
run();
