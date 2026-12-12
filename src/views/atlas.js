/**
 * Discover: the Acquisition Atlas. All 1,057 official U.S. industries (NAICS
 * 2017), each graded for whether a person could buy a small business in it,
 * tagged by demand, customers, licensing and capital, and opening to buyer
 * profiles, niches and the recurring services those businesses perform.
 *
 * The search works like a marketplace search: one big box with suggestions as
 * you type, grade tabs with live counts, one row of filter dropdowns, applied
 * filters as removable pills, and a way out whenever nothing matches. The
 * shortlist syncs with the account. The atlas loads on first visit.
 */
import { $, $$, esc } from '../ui.js';
import { state, saveLocal, queueProfilePush } from '../store.js';

const L = {
  g: { A: 'Commonly bought', B: 'Bought, with a catch', L: 'Licensed owners only', X: 'Not practical' },
  dr: { M: 'Required by law or code', C: 'Contracts and routes', R: 'Reorders', N: 'Recurring need', A: 'Rent on an asset', S: 'Subscriptions', D: 'Consumer spending', P: 'Project work' },
  cu: { B: 'Businesses', H: 'Households', G: 'Government', X: 'Mixed' },
  li: { 0: 'No special license', 1: 'Licensed staff or permits', 2: 'Owner license or ownership limits' },
  ca: { L: 'Light', M: 'Medium', H: 'Heavy' },
  ex: { p: 'Has a buyer profile', n: 'Has niches', s: 'Has recurring services', sba: 'SBA top 25 for acquisition loans' },
};
// The dropdowns, in order. Buyability is not here: it is the tab strip.
const DD = [['sec', 'Sector'], ['dr', 'Demand'], ['cu', 'Customers'], ['li', 'Licensing'], ['ca', 'Capital'], ['ex', 'More']];
const GRADES = [['buy', 'All buyable', ['A', 'B', 'L']], ['A', 'Commonly bought', ['A']], ['B', 'With a catch', ['B']], ['L', 'Licensed only', ['L']], ['X', 'Not practical', ['X']], ['all', 'Everything', ['A', 'B', 'L', 'X']]];
const SORTS = [['official', 'By sector'], ['az', 'A to Z'], ['sba', 'SBA loans'], ['depth', 'Most detail']];
const POPULAR = ['HVAC', 'Insurance agency', 'Pest control', 'Software', 'Funeral', 'Landscaping', 'Testing', 'Dental'];
const PAGE = 60;

let A = null, loading = null, byC = {};
const sel = { sec: new Set(), dr: new Set(), cu: new Set(), li: new Set(), ca: new Set(), ex: new Set() };
const view = { q: '', grade: 'buy', sort: 'official', shown: PAGE, shortlist: false, open: null, sugg: -1 };
let terms = [];

const stars = () => (state.prefs.atlasStars = Array.isArray(state.prefs.atlasStars) ? state.prefs.atlasStars : []);
const starred = (c) => stars().includes(c);
const save = () => { saveLocal(); queueProfilePush(); };
const gradeSet = (g) => GRADES.find((x) => x[0] === g)[2];

function load() {
  if (A) return Promise.resolve(A);
  if (!loading) {
    loading = import('../data/atlas.json').then((m) => {
      const d = m.default || m;
      const items = [];
      d.rows.forEach((r) => {
        r.h = [r.t, r.c, r.note, r.sec, r.sub, r.d, ...r.p.map((x) => x.n + ' ' + (x.what || '')), ...r.n.map((x) => x.n), ...r.s.map((x) => x.n)].join(' ').toLowerCase();
        byC[r.c] = r;
        r.p.forEach((x) => items.push({ k: 'Buyer profile', n: x.n, c: r.c }));
        r.n.forEach((x) => items.push({ k: 'Niche', n: x.n, c: r.c }));
        r.s.forEach((x) => items.push({ k: 'Service', n: x.n, c: r.c }));
      });
      const secs = [];
      d.rows.forEach((r) => { if (!secs.includes(r.sec)) secs.push(r.sec); });
      A = { stats: d.stats, rows: d.rows, secs, items };
      // The old Discover lists are gone; so are stars and notes that pointed at them.
      if (state.prefs.favInd || state.prefs.indNotes) { delete state.prefs.favInd; delete state.prefs.indNotes; save(); }
      return A;
    });
  }
  return loading;
}

/* ── For the profile page ─────────────────────────────── */

/** The starred industries as rows { c, t, g, grade, sec }, in the order starred. Loads the atlas. */
export function starredIndustries() {
  return load().then(() => stars().filter((c) => byC[c]).map((c) => {
    const r = byC[c];
    return { c, t: r.t, g: r.g, grade: L.g[r.g], sec: r.sec };
  }));
}
export const starredCount = () => stars().length;

// An industry asked for from elsewhere (the profile): shown once Discover is drawn.
let pendingOpen = null;
export function openIndustry(c) {
  pendingOpen = c;
  document.dispatchEvent(new CustomEvent('deckard:go', { detail: 'ind' }));
}
// A jump from elsewhere (the profile) searches for one industry. That search is
// the jump's, not the person's: the next ordinary visit to Discover puts their
// own search and filters back.
let beforeJump = null;
function restoreAfterJump() {
  const b = beforeJump; beforeJump = null;
  if (!b || view.q !== b.picked) return false;   // they have since searched for themselves
  view.q = b.q; view.grade = b.grade; view.shortlist = b.shortlist;
  for (const [f] of DD) { sel[f].clear(); (b.sel[f] || []).forEach((v) => sel[f].add(v)); }
  const q = $('#atq'); if (q) q.value = b.q;
  return true;
}
function consumePending() {
  if (!pendingOpen || !A) return;
  const c = pendingOpen; pendingOpen = null;
  const r = byC[c]; if (!r) return;
  if (!beforeJump) {
    const s0 = {}; for (const [f] of DD) s0[f] = [...sel[f]];
    beforeJump = { q: view.q, grade: view.grade, shortlist: view.shortlist, sel: s0 };
  }
  beforeJump.picked = r.t;
  // After go() has scrolled to the top, or the jump would be undone.
  setTimeout(() => pick({ c, n: r.t }), 0);
}

const hasEx = (r, x) => x === 'p' ? r.p.length > 0 : x === 'n' ? r.n.length > 0 : x === 's' ? r.s.length > 0 : !!r.sba;
// skip: a facet to leave out, so its own counts show what choosing it would give.
function pass(r, skip, noGrade) {
  if (!noGrade && !gradeSet(view.grade).includes(r.g)) return false;
  if (view.shortlist && !starred(r.c)) return false;
  for (const [f] of DD) {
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
const opts = (f) => (f === 'sec' ? A.secs : Object.keys(L[f]));
const nSel = () => DD.reduce((n, [f]) => n + sel[f].size, 0);

function counts(f) {
  const base = A.rows.filter((r) => pass(r, f)), c = {};
  if (f === 'ex') for (const x of opts('ex')) c[x] = base.filter((r) => hasEx(r, x)).length;
  else for (const r of base) { const v = String(r[f]); if (v) c[v] = (c[v] || 0) + 1; }
  return c;
}

/* ── Rows ─────────────────────────────────────────────── */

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

/* ── Controls ─────────────────────────────────────────── */

function renderGrades() {
  const base = A.rows.filter((r) => pass(r, null, true));
  $('#atgrades').innerHTML = GRADES.map(([k, t, gs]) => {
    const n = base.filter((r) => gs.includes(r.g)).length;
    return '<button class="at-grade' + (k.length === 1 ? ' g-' + k : '') + '" data-grade="' + k + '" aria-pressed="' + (view.grade === k) + '">' +
      (k.length === 1 ? '<i class="dot"></i>' : '') + esc(t) + '<b>' + n.toLocaleString() + '</b></button>';
  }).join('');
}

function renderBar() {
  $('#atdd').innerHTML = DD.map(([f, t]) =>
    '<button class="at-dd" data-dd="' + f + '" aria-expanded="' + (view.open === f) + '"' + (sel[f].size ? ' data-on="1"' : '') + '>' +
      esc(t) + (sel[f].size ? '<b>' + sel[f].size + '</b>' : '') + '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></button>').join('') +
    '<span class="at-dd-sep"></span>' +
    '<button class="at-dd star" id="atstar" aria-pressed="' + view.shortlist + '">&#9733; Shortlist<b>' + stars().length + '</b></button>' +
    '<button class="at-dd" data-dd="sort" aria-expanded="' + (view.open === 'sort') + '">Sort: ' + SORTS.find((s) => s[0] === view.sort)[1] +
      '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></button>';
  renderPop();
}

// On phones the dropdown is a bottom sheet. The panel animates with a transform, which
// would pin a fixed sheet to the panel instead of the screen, so the sheet lives on <body>.
const phone = () => matchMedia('(max-width:720px)').matches;
function place() {
  const pop = $('#atpop'), scrim = $('#atscrim'), home = phone() ? document.body : $('#atroot .at-ctl');
  if (pop.parentElement !== home) home.appendChild(pop);
  if (scrim.parentElement !== (phone() ? document.body : $('#atroot'))) (phone() ? document.body : $('#atroot')).appendChild(scrim);
  document.body.classList.toggle('at-sheet-open', phone() && !!view.open);
}
function renderPop() {
  place();
  const pop = $('#atpop'), f = view.open;
  $('#atscrim').hidden = !f;
  if (!f) { pop.hidden = true; pop.innerHTML = ''; return; }
  let body, title;
  if (f === 'sort') {
    title = 'Sort';
    body = SORTS.map(([k, t]) => '<button class="at-opt radio" data-sort="' + k + '" aria-pressed="' + (view.sort === k) + '"><i></i><span>' + t + '</span></button>').join('');
  } else {
    title = DD.find((d) => d[0] === f)[1];
    const c = counts(f);
    body = opts(f).map((o) => '<button class="at-opt" data-f="' + f + '" data-v="' + esc(o) + '" aria-pressed="' + sel[f].has(String(o)) + '"' + (c[o] ? '' : ' data-zero="1"') + '>' +
      '<i></i><span>' + esc(lbl(f, o)) + '</span><em>' + (c[o] || 0).toLocaleString() + '</em></button>').join('');
  }
  const n = rows().length;
  pop.innerHTML = '<div class="at-pop-h"><b>' + title + '</b><button class="at-x" data-close aria-label="Close">&times;</button></div>' +
    '<div class="at-pop-b' + (f === 'sec' ? ' two' : '') + '">' + body + '</div>' +
    '<div class="at-pop-f">' + (f !== 'sort' && sel[f].size ? '<button class="at-link" data-clearf="' + f + '">Clear</button>' : '<span></span>') +
      '<button class="btn" data-close>Show ' + n.toLocaleString() + ' ' + (n === 1 ? 'industry' : 'industries') + '</button></div>';
  pop.hidden = false;
  // Under its button on wide screens; a bottom sheet on phones (CSS).
  const b = $('#atdd [data-dd="' + f + '"]'), host = $('#atroot .at-ctl');
  if (b && host && !phone()) {
    const hb = host.getBoundingClientRect(), bb = b.getBoundingClientRect();
    const w = Math.min(f === 'sec' ? 560 : 340, hb.width);
    pop.style.left = Math.max(0, Math.min(bb.left - hb.left, hb.width - w)) + 'px';
    pop.style.top = (bb.bottom - hb.top + 8) + 'px';
    pop.style.width = w + 'px';
  }
}

function renderApplied() {
  const p = [];
  if (view.shortlist) p.push('<button data-unshort="1">&#9733; Shortlist only &times;</button>');
  if (view.grade !== 'buy') p.push('<button data-ungrade="1">' + esc(GRADES.find((g) => g[0] === view.grade)[1]) + ' &times;</button>');
  for (const [f] of DD) for (const v of sel[f]) p.push('<button data-f="' + f + '" data-v="' + esc(v) + '">' + esc(lbl(f, v)) + ' &times;</button>');
  if (view.q.trim()) p.push('<button data-unq="1">&ldquo;' + esc(view.q.trim()) + '&rdquo; &times;</button>');
  $('#atapplied').innerHTML = p.length ? p.join('') + '<button class="clr" data-clear="1">Clear all</button>' : '';
}

/* ── Suggestions ──────────────────────────────────────── */

function suggestions() {
  const q = view.q.trim().toLowerCase();
  if (!q) return { popular: true, list: [] };
  const ws = q.split(/\s+/);
  const has = (s) => { s = s.toLowerCase(); return ws.every((w) => s.includes(w)); };
  // Word-start matches first, then buyable grades, then shorter names.
  const score = (s) => (new RegExp('(^|\\W)' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(s.toLowerCase()) ? 0 : 1);
  const GR = { A: 0, B: 1, L: 1, X: 3 };
  const inds = A.rows.filter((r) => has(r.t + ' ' + r.c)).sort((a, b) => GR[a.g] - GR[b.g] || score(a.t) - score(b.t) || a.t.length - b.t.length).slice(0, 4)
    .map((r) => ({ kind: 'Industry', n: r.t, c: r.c, g: r.g }));
  const seen = new Set();
  const items = A.items.filter((x) => has(x.n) && !seen.has(x.n) && seen.add(x.n)).sort((a, b) => (a.k === 'Service') - (b.k === 'Service') || score(a.n) - score(b.n) || GR[byC[a.c].g] - GR[byC[b.c].g]).slice(0, 5)
    .map((x) => ({ kind: x.k, n: x.n, c: x.c, g: byC[x.c].g }));
  return { popular: false, list: inds.concat(items) };
}

function renderSugg(show) {
  const box = $('#atsugg');
  if (!show) { box.hidden = true; view.sugg = -1; return; }
  const s = suggestions();
  if (s.popular) {
    box.innerHTML = '<div class="at-sg-h">Popular searches</div><div class="at-sg-pop">' + POPULAR.map((p) => '<button data-pq="' + esc(p) + '">' + esc(p) + '</button>').join('') + '</div>';
  } else if (!s.list.length) {
    box.innerHTML = '<div class="at-sg-none">No industry or niche by that name. Press Enter to search every description.</div>';
  } else {
    box.innerHTML = s.list.map((x, i) =>
      '<button class="at-sg' + (i === view.sugg ? ' on' : '') + '" data-sg="' + i + '"><i class="dot g-' + x.g + '"></i>' +
        '<span><b>' + hl(x.n) + '</b>' + (x.kind === 'Industry' ? '<small>Industry &middot; ' + x.c + '</small>' : '<small>' + x.kind + ' in ' + esc(byC[x.c].t) + '</small>') + '</span></button>').join('') +
      '<button class="at-sg all" data-sg="all">See all results for &ldquo;' + esc(view.q.trim()) + '&rdquo;</button>';
    box._list = s.list;
  }
  box.hidden = false;
}

function pick(x) {
  // Jump to the industry: make sure it is not filtered out, then open it.
  const r = byC[x.c];
  view.q = x.n; $('#atq').value = x.n;
  if (!gradeSet(view.grade).includes(r.g)) view.grade = 'all';
  view.shortlist = false;
  for (const [f] of DD) sel[f].clear();
  renderSugg(false); $('#atq').blur();
  update();
  const d = $('#atlist .at-ind[data-c="' + x.c + '"]');
  if (d) { d.open = true; d.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
}

/* ── Results ──────────────────────────────────────────── */

function renderList() {
  const rs = rows(), out = $('#atlist');
  $('#atcount').innerHTML = '<b>' + rs.length.toLocaleString() + '</b> ' + (rs.length === 1 ? 'industry' : 'industries');
  if (!rs.length) {
    // Never a dead end: say why, and offer the fastest way back.
    let why, fix;
    if (view.shortlist && !stars().length) { why = 'Your shortlist is empty.'; fix = '<button class="btn" data-unshort="1">Show all industries</button><p>Tap the &#9734; on any industry to save it here.</p>'; }
    else {
      why = 'No industries match.';
      const b = [];
      if (view.q.trim()) b.push('<button class="btn ghost" data-unq="1">Clear the search</button>');
      if (nSel() || view.shortlist || view.grade !== 'buy') b.push('<button class="btn" data-clear="1">Clear all filters</button>');
      fix = b.join('');
    }
    out.innerHTML = '<div class="at-empty"><b>' + why + '</b>' + fix + '</div>';
    return;
  }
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

function update() {
  terms = view.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  view.shown = Math.max(view.shown, PAGE);
  $('#atqx').hidden = !view.q;
  renderGrades(); renderBar(); renderApplied(); renderList();
}

/* ── Page ─────────────────────────────────────────────── */

export function renderAtlas() {
  const root = $('#atroot'); if (!root) return;
  if (!A) {
    root.innerHTML = '<div class="at-empty"><b>Loading the atlas&hellip;</b></div>';
    load().then(renderAtlas).catch(() => { root.innerHTML = '<div class="at-empty"><b>Could not load the atlas.</b>Check your connection and try again.</div>'; });
    return;
  }
  if (root.dataset.wired) {
    if (!pendingOpen) restoreAfterJump();
    update(); consumePending(); return;
  }
  root.dataset.wired = '1';
  root.innerHTML =
    '<div class="at-ctl">' +
      '<div class="at-search"><svg class="mg" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M10.6 17.8a7.2 7.2 0 1 0 0-14.4 7.2 7.2 0 0 0 0 14.4ZM20.6 20.6l-4.9-4.9"/></svg>' +
        '<input id="atq" type="search" placeholder="Search 1,057 industries, niches and services" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-controls="atsugg">' +
        '<button class="at-qx" id="atqx" aria-label="Clear search" hidden>&times;</button>' +
        '<div class="at-sugg" id="atsugg" role="listbox" hidden></div></div>' +
      '<div class="at-grades" id="atgrades" role="group" aria-label="Buyability"></div>' +
      '<div class="at-dds" id="atdd"></div>' +
      '<div class="at-pop" id="atpop" hidden></div>' +
    '</div>' +
    '<div class="at-scrim" id="atscrim" hidden></div>' +
    '<div class="at-resbar"><span class="at-count" id="atcount"></span><div class="at-applied" id="atapplied"></div></div>' +
    '<div id="atlist"></div>' +
    '<div class="at-foot">' +
      '<p><b>How it is organized.</b> Sectors hold industries, and industries hold three kinds of detail. <em>Buyer profiles</em> are full write-ups of a specific kind of business. <em>Niches</em> are narrower business types. <em>Recurring services</em> are jobs those businesses are paid to repeat; <span class="at-mand">required</span> means a code, law or standard forces the work.</p>' +
      '<p><b>What the grades mean.</b> <em>Commonly bought</em>: small owner-run firms sell regularly. <em>With a catch</em>: deals happen, but capital, cycles, permits or scale narrow the field. <em>Licensed only</em>: most states require the owner to hold a professional license. <em>Not practical</em>: government, nonprofit, or corporate-scale capital.</p>' +
      '<p><b>Where the list comes from.</b> All 1,057 six-digit industries in the 2017 North American Industry Classification System (NAICS). The grades and tags are judgments, not official data. "SBA" marks the 25 industries that received the most SBA acquisition-loan dollars in fiscal 2026. Licensing rules vary by state; no entry states a price, multiple or market size.</p>' +
    '</div>';

  const q = $('#atq');
  let t = 0;
  q.addEventListener('input', () => {
    view.sugg = -1; renderSugg(true);
    clearTimeout(t); t = setTimeout(() => { view.q = q.value; view.shown = PAGE; update(); renderSugg(document.activeElement === q); }, 160);
  });
  q.addEventListener('focus', () => { view.open = null; renderPop(); renderSugg(true); });
  q.addEventListener('blur', () => setTimeout(() => renderSugg(false), 150));
  q.addEventListener('keydown', (e) => {
    const box = $('#atsugg'), list = (!box.hidden && box._list && view.q.trim() === q.value.trim()) ? box._list : [];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!list.length) return;
      e.preventDefault();
      if (e.key === 'ArrowDown') view.sugg = view.sugg + 1 >= list.length ? -1 : view.sugg + 1;
      else view.sugg = view.sugg <= -1 ? list.length - 1 : view.sugg - 1;
      renderSugg(true);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (view.sugg >= 0 && list[view.sugg]) { pick(list[view.sugg]); return; }
      clearTimeout(t); view.q = q.value; view.shown = PAGE; update(); renderSugg(false); q.blur();
    } else if (e.key === 'Escape') { renderSugg(false); q.blur(); }
  });
  $('#atqx').onclick = () => { q.value = ''; view.q = ''; update(); q.focus(); };
  $('#atsugg').addEventListener('mousedown', (e) => e.preventDefault()); // keep focus while choosing
  $('#atsugg').addEventListener('click', (e) => {
    const p = e.target.closest('[data-pq]');
    if (p) { q.value = p.dataset.pq; view.q = p.dataset.pq; view.shown = PAGE; update(); renderSugg(false); q.blur(); return; }
    const s = e.target.closest('[data-sg]'); if (!s) return;
    if (s.dataset.sg === 'all') { view.q = q.value; update(); renderSugg(false); q.blur(); return; }
    pick($('#atsugg')._list[+s.dataset.sg]);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && view.open) { view.open = null; renderBar(); } });
  window.addEventListener('resize', () => { if (view.open) renderPop(); });

  root.addEventListener('toggle', (e) => {
    const d = e.target;
    if (!d.classList || !d.classList.contains('at-ind') || !d.open) return;
    const b = d.querySelector('.at-body');
    if (!b.dataset.done) { b.innerHTML = bodyHTML(byC[d.dataset.c]); b.dataset.done = '1'; }
  }, true);

  const onClick = (e) => {
    const x = (s) => e.target.closest(s);
    let el;
    if ((el = x('[data-star]'))) {
      e.preventDefault();
      const c = el.dataset.star, f = stars(), k = f.indexOf(c);
      if (k >= 0) f.splice(k, 1); else f.push(c);
      save();
      el.setAttribute('aria-pressed', starred(c)); el.setAttribute('aria-label', starred(c) ? 'Remove from shortlist' : 'Add to shortlist');
      if (view.shortlist) update(); else renderBar();
      return;
    }
    if ((el = x('[data-grade]'))) { view.grade = el.dataset.grade; view.shown = PAGE; update(); return; }
    if ((el = x('#atstar'))) { view.shortlist = !view.shortlist; view.open = null; view.shown = PAGE; update(); return; }
    if ((el = x('[data-dd]'))) { view.open = view.open === el.dataset.dd ? null : el.dataset.dd; renderBar(); return; }
    if ((el = x('[data-sort]'))) { view.sort = el.dataset.sort; view.open = null; update(); return; }
    if (x('[data-close]') || e.target.id === 'atscrim') { view.open = null; renderBar(); return; }
    if ((el = x('[data-clearf]'))) { sel[el.dataset.clearf].clear(); view.shown = PAGE; update(); return; }
    if ((el = x('[data-f]'))) {
      const s = sel[el.dataset.f], v = el.dataset.v;
      s.has(v) ? s.delete(v) : s.add(v);
      view.shown = PAGE; update(); return;
    }
    if (x('[data-unshort]')) { view.shortlist = false; update(); return; }
    if (x('[data-ungrade]')) { view.grade = 'buy'; update(); return; }
    if (x('[data-unq]')) { view.q = ''; q.value = ''; update(); return; }
    if (x('[data-clear]')) {
      for (const k in sel) sel[k].clear();
      view.q = ''; q.value = ''; view.grade = 'buy'; view.shortlist = false; view.open = null; view.shown = PAGE; update(); return;
    }
    if ((el = x('[data-more]'))) { el.previousElementSibling.innerHTML = byC[el.dataset.more].s.map(svcLi).join(''); el.remove(); return; }
    if (x('[data-page]')) { view.shown += PAGE; renderList(); return; }
  };
  root.addEventListener('click', onClick);
  // The dropdown and its backdrop may sit on <body> (phones), so they handle their own clicks.
  for (const el of [$('#atpop'), $('#atscrim')]) el.addEventListener('click', (e) => { e.stopPropagation(); onClick(e); });
  // A click anywhere else closes an open dropdown.
  document.addEventListener('click', (e) => {
    // composedPath, not closest: choosing an option re-renders the dropdown, detaching the target.
    const inside = e.composedPath().some((n) => n.id === 'atpop' || n.id === 'atdd');
    if (view.open && !inside) { view.open = null; renderBar(); }
  });
  update();
  consumePending();
}
