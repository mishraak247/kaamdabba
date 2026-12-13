// kaamdabba shell: builds search + audience filters from the tool registry.
// Adding a tool = add packages/tools/<id>/meta.json + one line in
// packages/tools/registry.json. This file never changes per tool.

const AUDIENCES = ['developer', 'creator', 'business', 'university', 'math'];
let strings = {};
let tools = [];
let activeAudience = 'all';

const $ = (id) => document.getElementById(id);

async function loadStrings(lang) {
  try {
    const res = await fetch(`i18n/${lang}.json`);
    if (res.ok) return await res.json();
  } catch { /* offline before first cache: fall through to English defaults in HTML */ }
  return {};
}

function applyStrings() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const v = strings[el.dataset.i18n];
    if (v) el.textContent = v;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const v = strings[el.dataset.i18nPlaceholder];
    if (v) el.placeholder = v;
  });
}

function renderFilters() {
  const wrap = $('filters');
  wrap.innerHTML = '';
  const mk = (id, label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-pressed', String(activeAudience === id));
    b.addEventListener('click', () => { activeAudience = id; renderFilters(); renderTools(); });
    wrap.appendChild(b);
  };
  mk('all', strings.allAudiences || 'All');
  for (const a of AUDIENCES) mk(a, strings.audiences?.[a] || a);
}

function renderTools() {
  const q = $('search').value.trim().toLowerCase();
  const lang = $('lang').value;
  const grid = $('tool-grid');
  grid.innerHTML = '';
  const shown = tools.filter((t) => {
    if (activeAudience !== 'all' && !t.audiences.includes(activeAudience)) return false;
    if (!q) return true;
    const hay = [t.name, t.description.en, ...(t.keywords || [])].join(' ').toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  });
  for (const t of shown) {
    const li = document.createElement('li');
    li.className = 'tool-card';
    const h = document.createElement('h3'); h.textContent = t.name;
    const p = document.createElement('p'); p.textContent = t.description[lang] || t.description.en;
    const tags = document.createElement('div'); tags.className = 'tags';
    for (const a of t.audiences) {
      const s = document.createElement('span'); s.className = 'tag';
      s.textContent = strings.audiences?.[a] || a; tags.appendChild(s);
    }
    if (t.offline) {
      const s = document.createElement('span'); s.className = 'tag'; s.textContent = 'offline ✓'; tags.appendChild(s);
    }
    const link = document.createElement('a');
    link.className = 'open-tool'; link.href = t.path;
    link.textContent = strings.openTool || 'Open tool';
    li.append(h, p, tags, link);
    grid.appendChild(li);
  }
  $('empty').hidden = shown.length > 0;
  $('status').textContent = (strings.toolsFound || '{n} tool(s) shown').replace('{n}', shown.length);
}

async function init() {
  const saved = localStorage.getItem('kaamdabba-lang');
  if (saved && ['en', 'hi', 'mr'].includes(saved)) $('lang').value = saved;
  strings = await loadStrings($('lang').value);
  applyStrings();
  try {
    const ids = await (await fetch('packages/tools/registry.json')).json();
    tools = await Promise.all(ids.map(async (id) =>
      (await fetch(`packages/tools/${id}/meta.json`)).json()));
  } catch {
    $('status').textContent = 'Could not load the tool registry. If you opened this file directly, serve it over HTTP (see README).';
  }
  renderFilters();
  renderTools();
  $('search').addEventListener('input', renderTools);
  $('lang').addEventListener('change', async () => {
    localStorage.setItem('kaamdabba-lang', $('lang').value);
    document.documentElement.lang = $('lang').value;
    strings = await loadStrings($('lang').value);
    applyStrings(); renderFilters(); renderTools();
  });
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline is progressive enhancement */ });
  }
}

init();
