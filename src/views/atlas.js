/**
 * Discover: the Acquisition Atlas. All 1,057 official U.S. industries (NAICS
 * 2017), each graded for whether a person could buy a small business in it,
 * tagged by demand, customers, licensing and capital, and opening to buyer
 * profiles, niches and the recurring services those businesses perform.
 * Search, filter, sort, and keep a shortlist that syncs with the account.
 * The atlas loads on first visit, in its own file.
 */
import { $, esc } from '../ui.js';
import { state, saveLocal, queueProfilePush } from '../store.js';

const L = {
  g: { A: 'Commonly bought', B: 'Bought, with a catch', L: 'Licensed owners only', X: 'Not practical' },
  dr: { M: 'Required by law or code', C: 'Contracts and routes', R: 'Reorders', N: 'Recurring need', A: 'Rent on an asset', S: 'Subscriptions', D: 'Consumer spending', P: 'Project work' },
  cu: { B: 'Businesses', H: 'Households', G: 'Government', X: 'Mixed' },
  li: { 0: 'No special license', 1: 'Licensed staff or permits', 2: 'Owner license or ownership limits' },
  ca: { L: 'Light', M: 'Medium', H: 'Heavy' },
  ex: { p: 'Has buyer profile', n: 'Has niches', s: 'Has recurring services', sba: 'SBA top 25', star: 'My shortlist' },
};
const F = [['g', 'Buyability'], ['sec', 'Sector'], ['dr', 'Demand comes from'], ['cu', 'Customers'], ['li', 'Licensing'], ['ca', 'Capital needed'], ['ex', 'Show only']];
const PAGE = 60;

let A = null, loading = null, byC = {};
const sel = { g: new Set(['A', 'B', 'L']), sec: new Set(), dr: new Set(), cu: new Set(), li: new Set(), ca: new Set(), ex: new Set() };
const view = { q: '', sort: 'official', shown: PAGE, filters: false };
let terms = [];

const stars = () => (state.prefs.atlasStars = Array.isArray(state.prefs.atlasStars) ? state.prefs.atlasStars : []);
const starred = (c) => stars().includes(c);
const save = () => { saveLocal(); queueProfilePush(); };

function load() {
  if (A) return Promise.resolve(A);
  if (!loading) {
    loading = import('../data/atlas.json').then((m) => {
      const d = m.default || m;
      d.rows.forEach((r) => {
        r.h = [r.t, r.c, r.note, r.sec, r.sub, r.d, ...r.p.map((x) => x.n + ' ' + (x.what || '')), ...r.n.map((x) => x.n), ...r.s.map((x) => x.n)].join(' ').toLowerCase();
        byC[r.c] = r;
      });
      const secs = [];
      d.rows.forEach((r) => { if (!secs.includes(r.sec)) secs.push(r.sec); });
      A = { stats: d.stats, rows: d.rows, secs };
      // The old Discover lists are gone; so are stars and notes that pointed at them.
      if (state.prefs.favInd || state.prefs.indNotes) { delete state.prefs.favInd; delete state.prefs.indNotes; save(); }
      return A;
    });
  }
  return loading;
}

const hasEx = (r, x) => x === 'p' ? r.p.length > 0 : x === 'n' ? r.n.length > 0 : x === 's' ? r.s.length > 0 : x === 'sba' ? !!r.sba : starred(r.c);
function pass(r, skip) {
  for (const [f] of F) {
    if (f === skip || !sel[f].size) continue;
    if (f === 'ex') { for (const x of sel.ex) if (!hasEx(r, x)) return false; }
    else if (!sel[f].has(String(r[f]))) return false;
  }
  for (const t of terms) if (!r.h.includes(t)) return false;
  return true;
}
function hl(text) {
  let s = esc(text == null ? '' : text);
  for (const t of terms) {
    if (t.length < 2) continue;
    s = s.replace(new RegExp('(' + esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>');
  }
  return s;
}
const lbl = (f, v) => (f === 'sec' ? v : L[f][v]);

function facets() {
  const out = [];
  for (const [f, label] of F) {
    const base = A.rows.filter((r) => pass(r, f)), counts = {};
    let opts;
    if (f === 'ex') { opts = Object.keys(L.ex); for (const x of opts) counts[x] = base.filter((r) => hasEx(r, x)).length; }
    else { for (const r of base) { const v = String(r[f]); if (v) counts[v] = (counts[v] || 0) + 1; } opts = f === 'sec' ? A.secs : Object.keys(L[f]); }
    out.push('<div class="at-facet"><b>' + label + '</b><div class="at-chips">' + opts.map((o) =>
      '<button class="at-chip' + (f === 'g' ? ' g-' + o : '') + '" data-f="' + f + '" data-v="' + esc(o) + '" aria-pressed="' + sel[f].has(String(o)) + '"' + (counts[o] ? '' : ' data-zero="1"') + '>' +
      esc(lbl(f, o)) + '<i>' + (counts[o] || 0) + '</i></button>').join('') + '</div></div>');
  }
  $('#atfacets').innerHTML = out.join('');
  $('#atfacets').hidden = !view.filters;
  const act = [];
  for (const [f] of F) for (const v of sel[f]) act.push('<button data-f="' + f + '" data-v="' + esc(v) + '">' + esc(lbl(f, v)) + ' &times;</button>');
  $('#atactive').innerHTML = act.length ? act.join('') + '<button data-clear="1" class="clr">Clear all</button>' : '';
}

function rowHTML(r) {
  const tags = ['<span class="at-tag g-' + r.g + '">' + L.g[r.g] + '</span>'];
  if (r.sba) tags.push('<span class="at-tag sba">SBA #' + r.sba[0] + ' &middot; ' + r.sba[1] + ' loans</span>');
  if (r.g !== 'X' && r.dr) tags.push('<span class="at-tag">' + L.dr[r.dr] + '</span>', '<span class="at-tag">' + L.cu[r.cu] + '</span>', '<span class="at-tag">' + L.li[r.li] + '</span>', '<span class="at-tag">Capital: ' + L.ca[r.ca].toLowerCase() + '</span>');
  const inside = [];
  if (r.p.length) inside.push(r.p.length + ' profile' + (r.p.length > 1 ? 's' : ''));
  if (r.n.length) inside.push(r.n.length + ' niche' + (r.n.length > 1 ? 's' : ''));
  if (r.s.length) inside.push(r.s.length + ' service' + (r.s.length > 1 ? 's' : ''));
  let hits = '';
  if (terms.length) {
    const m = [];
    for (const x of [...r.p, ...r.n, ...r.s]) if (terms.some((t) => x.n.toLowerCase().includes(t))) m.push(x.n);
    if (m.length) hits = '<p class="at-hits">Inside: ' + m.slice(0, 5).map(hl).join(' &middot; ') + (m.length > 5 ? ' &middot; +' + (m.length - 5) + ' more' : '') + '</p>';
  }
  return '<details class="at-ind" data-c="' + r.c + '"><summary>' +
    '<div class="at-row1"><div class="at-name">' + hl(r.t) + '<code>' + r.c + '</code></div>' +
      '<div class="at-side">' + (inside.length ? '<span>' + inside.join(' &middot; ') + '</span>' : '') +
      '<button class="at-star" data-star="' + r.c + '" aria-pressed="' + starred(r.c) + '" aria-label="' + (starred(r.c) ? 'Remove from shortlist' : 'Add to shortlist') + '">' +
      '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.6l6.1-.8Z"/></svg></button></div></div>' +
    '<div class="at-tags">' + tags.join('') + '</div>' +
    (r.note ? '<p class="at-note">' + hl(r.note) + '</p>' : '') + hits +
  '</summary><div class="at-body"></div></details>';
}

function five(x) {
  const ln = (h, t, c) => (t ? '<div' + (c ? ' class="' + c + '"' : '') + '><b>' + h + '</b><span>' + hl(t) + '</span></div>' : '');
  return '<div class="at-lines">' + ln('What it does', x.what) + ln('Why it lasts', x.w) + ln('Why it sells', x.e) +
    ln('Tech upside', x.u, 'up') + ln('Watch out', x.k, 'warn') + ln('Market', x.m) +
    (x.sv ? '<div><b>Typical work</b><span>' + x.sv.map(hl).join(' &middot; ') + '</span></div>' : '') + '</div>';
}
const svcLi = (x) => '<li>' + hl(x.n) + (x.r ? '<span class="at-mand">required</span>' : '') + (x.i ? '<small>' + esc(x.i) + '</small>' : '') + '</li>';

function bodyHTML(r) {
  const o = [];
  if (r.d) o.push('<p class="at-desc"><span>Official definition &middot; ' + esc(r.sub) + '</span>' + hl(r.d) + '</p>');
  if (r.sba) o.push('<p class="at-desc at-sba">SBA acquisition loans, fiscal 2026: ' + r.sba[1] + ' loans worth $' + r.sba[2] + ' million, ranked #' + r.sba[0] + ' by dollars.</p>');
  if (r.p.length) o.push('<h4 class="at-h">Buyer profiles</h4>' + r.p.map((x) => '<div class="at-card prof"><h5>' + hl(x.n) + '</h5>' + five(x) + '</div>').join(''));
  if (r.n.length) o.push('<h4 class="at-h">Niches</h4>' + r.n.map((x) => '<div class="at-card"><h5>' + hl(x.n) + '</h5>' + five(x) + '</div>').join(''));
  if (r.s.length) {
    const lim = terms.length ? r.s.length : 24;
    o.push('<h4 class="at-h">Recurring services these businesses perform (' + r.s.length + ')</h4><ul class="at-svc">' + r.s.slice(0, lim).map(svcLi).join('') + '</ul>' +
      (r.s.length > lim ? '<button class="btn ghost sm" data-more="' + r.c + '">Show all ' + r.s.length + '</button>' : ''));
  }
  if (!o.length) o.push('<p class="at-desc">No further detail for this industry.</p>');
  return o.join('');
}

function rows() {
  let rs = A.rows.filter((r) => pass(r));
  if (view.sort === 'az') rs = [...rs].sort((a, b) => a.t.localeCompare(b.t));
  if (view.sort === 'sba') rs = [...rs].sort((a, b) => (a.sba ? a.sba[0] : 99) - (b.sba ? b.sba[0] : 99));
  if (view.sort === 'depth') rs = [...rs].sort((a, b) => (b.p.length * 5 + b.n.length * 2 + b.s.length) - (a.p.length * 5 + a.n.length * 2 + a.s.length));
  return rs;
}

function renderList() {
  terms = view.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const rs = rows();
  const leaf = rs.reduce((n, r) => n + r.p.length + r.n.length + r.s.length, 0);
  $('#atcount').innerHTML = '<b>' + rs.length + '</b> industries &middot; ' + leaf + ' profiles, niches and services';
  $('#atstarn').textContent = stars().length;
  facets();
  const out = $('#atlist');
  if (!rs.length) { out.innerHTML = '<div class="at-empty"><b>Nothing matches.</b>Remove a filter or try a broader word.</div>'; return; }
  const show = rs.slice(0, view.shown), html = [];
  if (view.sort === 'official') {
    const per = {}; for (const r of rs) per[r.sec] = (per[r.sec] || 0) + 1;
    let sec = null, sub = null;
    for (const r of show) {
      if (r.sec !== sec) { if (sec) html.push('</section>'); sec = r.sec; sub = null; html.push('<section class="at-group"><div class="at-ghead"><h2>' + esc(sec) + '</h2><span>' + per[sec] + '</span></div>'); }
      if (r.sub !== sub) { sub = r.sub; html.push('<div class="at-sub">' + esc(sub) + '</div>'); }
      html.push(rowHTML(r));
    }
    html.push('</section>');
  } else html.push('<section class="at-group">' + show.map(rowHTML).join('') + '</section>');
  if (rs.length > view.shown) html.push('<div class="at-more"><button class="btn ghost" data-page="1">Show more (' + (rs.length - view.shown) + ' left)</button></div>');
  out.innerHTML = html.join('');
}

function header() {
  const s = A.stats;
  const fact = (n, t, c) => '<div class="at-fact' + (c ? ' ' + c : '') + '"><b>' + n.toLocaleString() + '</b><span>' + t + '</span></div>';
  return '<div class="at-facts">' +
    fact(s.total, 'official industries') + fact(s.A, 'commonly bought', 'g-A') + fact(s.B, 'bought, with a catch', 'g-B') +
    fact(s.L, 'licensed owners only', 'g-L') + fact(s.X, 'not practical', 'g-X') +
    fact(s.profiles + s.niches, 'buyer profiles and niches') + fact(s.services, 'recurring services') + '</div>';
}

export function renderAtlas() {
  const root = $('#atroot'); if (!root) return;
  if (!A) {
    root.innerHTML = '<div class="at-empty"><b>Loading the atlas&hellip;</b></div>';
    load().then(renderAtlas).catch(() => { root.innerHTML = '<div class="at-empty"><b>Could not load the atlas.</b>Check your connection and try again.</div>'; });
    return;
  }
  root.innerHTML = header() +
    '<div class="at-ctl">' +
      '<div class="at-search"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M10.6 17.8a7.2 7.2 0 1 0 0-14.4 7.2 7.2 0 0 0 0 14.4ZM20.6 20.6l-4.9-4.9"/></svg>' +
        '<input id="atq" type="search" placeholder="Search industries, niches, services, codes..." autocomplete="off" spellcheck="false" value="' + esc(view.q) + '"></div>' +
      '<div class="at-bar">' +
        '<select id="atsort" aria-label="Sort">' +
          [['official', 'By sector'], ['az', 'A to Z'], ['sba', 'SBA acquisition loans'], ['depth', 'Most detail']].map(([v, t]) => '<option value="' + v + '"' + (view.sort === v ? ' selected' : '') + '>Sort: ' + t + '</option>').join('') +
        '</select>' +
        '<button class="at-btn" id="attf" aria-pressed="' + view.filters + '">Filters</button>' +
        '<button class="at-btn star" id="atstar" aria-pressed="' + sel.ex.has('star') + '">&#9733; Shortlist <i id="atstarn"></i></button>' +
        '<span class="at-count" id="atcount"></span>' +
      '</div>' +
    '</div>' +
    '<div id="atfacets"></div>' +
    '<div class="at-active" id="atactive"></div>' +
    '<div id="atlist"></div>' +
    '<div class="at-foot">' +
      '<p><b>How it is organized.</b> Sectors hold industries, and industries hold three kinds of detail. <em>Buyer profiles</em> are full write-ups of a specific kind of business. <em>Niches</em> are narrower business types. <em>Recurring services</em> are jobs those businesses are paid to repeat; <span class="at-mand">required</span> means a code, law or standard forces the work.</p>' +
      '<p><b>Where the list comes from.</b> All 1,057 six-digit industries in the 2017 North American Industry Classification System (NAICS). The grades and tags are judgments, not official data. "SBA" marks the 25 industries that received the most SBA acquisition-loan dollars in fiscal 2026.</p>' +
      '<p><b>Before acting.</b> Licensing and ownership rules vary by state and change. Check service intervals against the current code where you are. No entry states a price, multiple or market size.</p>' +
    '</div>';

  let t = 0;
  $('#atq').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { view.q = e.target.value; view.shown = PAGE; renderList(); }, 150); });
  $('#atsort').onchange = (e) => { view.sort = e.target.value; view.shown = PAGE; renderList(); };
  $('#attf').onclick = (e) => { view.filters = !view.filters; e.currentTarget.setAttribute('aria-pressed', view.filters); $('#atfacets').hidden = !view.filters; };
  $('#atstar').onclick = (e) => {
    sel.ex.has('star') ? sel.ex.delete('star') : sel.ex.add('star');
    e.currentTarget.setAttribute('aria-pressed', sel.ex.has('star')); view.shown = PAGE; renderList();
  };

  // #atroot outlives each render, so its listeners are attached only once.
  if (root.dataset.wired) { renderList(); return; }
  root.dataset.wired = '1';
  root.addEventListener('toggle', (e) => {
    const d = e.target;
    if (!d.classList || !d.classList.contains('at-ind') || !d.open) return;
    const b = d.querySelector('.at-body');
    if (!b.dataset.done) { b.innerHTML = bodyHTML(byC[d.dataset.c]); b.dataset.done = '1'; }
  }, true);
  root.addEventListener('click', (e) => {
    const st = e.target.closest('[data-star]');
    if (st) {
      e.preventDefault();
      const c = st.dataset.star, f = stars(), k = f.indexOf(c);
      if (k >= 0) f.splice(k, 1); else f.push(c);
      save();
      st.setAttribute('aria-pressed', starred(c)); st.setAttribute('aria-label', starred(c) ? 'Remove from shortlist' : 'Add to shortlist');
      $('#atstarn').textContent = f.length;
      if (sel.ex.has('star')) renderList(); else facets();
      return;
    }
    const mo = e.target.closest('[data-more]');
    if (mo) { mo.previousElementSibling.innerHTML = byC[mo.dataset.more].s.map(svcLi).join(''); mo.remove(); return; }
    if (e.target.closest('[data-page]')) { view.shown += PAGE; renderList(); return; }
    if (e.target.closest('[data-clear]')) {
      for (const k in sel) sel[k].clear();
      view.q = ''; $('#atq').value = ''; $('#atstar').setAttribute('aria-pressed', 'false'); view.shown = PAGE; renderList(); return;
    }
    const ch = e.target.closest('[data-f]');
    if (ch) {
      const s = sel[ch.dataset.f], v = ch.dataset.v;
      s.has(v) ? s.delete(v) : s.add(v);
      if (ch.dataset.f === 'ex' && v === 'star') $('#atstar').setAttribute('aria-pressed', s.has(v));
      view.shown = PAGE; renderList();
    }
  });
  renderList();
}
