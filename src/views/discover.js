/**
 * Discover: a search engine and a browse feed for all 1,057 U.S. industries.
 *
 *   Search   whole words, plurals and small typos, matched against each industry's
 *            name, the Census Bureau's 20,000 everyday terms ("plumber", "daycare"),
 *            and the niches inside it; plain phrases like "no license needed" become
 *            filters; and a small model in the browser adds matches by meaning.
 *   Feed     Overlooked niches, industries similar to what you watch, and Lists.
 *            (Trending stays off until real watch counts exist: SHOW_TREND.)
 *   Page     one industry: the verdict, four plain sentences, the deal notes, and
 *            similar industries.
 *
 * The meaning vectors come from scripts/build-search-index.mjs. The watchlist is the
 * old atlas shortlist (state.prefs.atlasStars), so it still syncs with the account.
 */
import { $, esc } from '../ui.js';
import { state, saveLocal, queueProfilePush, scratchCompany, touchCompany, SCRATCH_ID } from '../store.js';

/** The name people say ("Gyms & fitness studios"), not the government's. */
const nm = (r) => r.pn || r.t;
const G = { A: 'Commonly bought', B: 'Bought, with a catch', L: 'Licensed buyers only', X: 'Not practical to buy' };
const GW = { A: 0, B: 1, L: 2, X: 3 };
const DR = { M: 'Required by law or code', C: 'Contracts and routes', R: 'Reorders', N: 'Recurring need', A: 'Rent on an asset', S: 'Subscriptions', D: 'Consumer spending', P: 'One-time customers' };
const CA = { L: 'Light', M: 'Medium', H: 'Heavy' };
// The same customers pay again and again. Law-required work (M) is not assumed to repeat.
const RECUR = new Set(['C', 'R', 'N', 'S']);
const GLANCE = {
  dr: { M: 'Customers must buy it: required by law or code', C: 'Paid on contracts and routes', R: 'Customers reorder on their own', N: 'Customers need it again and again', A: 'You rent out equipment or property', S: 'Customers pay a subscription', D: 'People buy it when they feel like spending', P: 'Each customer buys once, so you keep finding new ones' },
  cu: { B: 'You sell to other businesses', H: 'You sell to households', G: 'You sell to government', X: 'You sell to a mix of customers' },
  li: { 0: 'No special license needed', 1: 'Your staff need licenses or permits', 2: 'A licensed person must hold the license or run it' },
  ca: { L: 'Little equipment needed', M: 'Some equipment needed', H: 'Lots of equipment or property needed' },
};
const TONE = { dr: (v) => (RECUR.has(v) || v === 'M' ? 'up' : v === 'D' || v === 'P' ? 'warn' : ''), li: (v) => (v === '2' ? 'warn' : ''), ca: (v) => (v === 'H' ? 'warn' : v === 'L' ? 'up' : '') };

// Filters a person can add by typing plain words, or by tapping a list.
const FILTERS = [
  { id: 'law', means: 'customers have to buy it because a law or code says so, like inspections and testing.', label: 'Required by law', test: (r) => r.dr === 'M', words: /\b(required by law|legally required|mandated by law|law[- ]mandated)\b/ },
  { id: 'recess', means: 'demand holds up when money is tight: health care, food, fuel, utilities, waste, required testing, and repairs and upkeep people can\u2019t put off. Picked one industry at a time.', label: 'Recession proof', test: (r) => !!r.rp, words: /\b(recession[- ]?(proof|resistant)|downturn[- ]proof|steady demand|essential services?)\b/ },
  { id: 'recur', means: 'the same customers pay again and again: contracts, routes, subscriptions, reorders, or a need that keeps coming back (like oil changes or haircuts).', label: 'Recurring revenue', test: (r) => RECUR.has(r.dr), words: /\b(recurring( revenue)?|repeat (customers|business)|subscription (revenue|model|business)|service contracts)\b/ },
  { id: 'nolic', means: 'no special license to own or run it.', label: 'No license needed', test: (r) => r.li === '0', words: /\b(no licen[cs]e( needed)?|without a licen[cs]e|unlicensed)\b/ },
  { id: 'light', means: 'not much equipment or property to buy.', label: 'Light capital', test: (r) => r.ca === 'L', words: /\b(low capital|light capital|cheap to (start|buy)|low[- ]cost to (start|buy)|inexpensive to (start|buy))\b/ },
  { id: 'b2b', means: 'customers are other businesses (alone or alongside households).', label: 'Sells to businesses', test: (r) => r.cu === 'B' || r.cu === 'X', words: /\b(b2b|sells? to businesses|commercial clients?)\b/ },
  { id: 'homes', means: 'customers are households (alone or alongside businesses).', label: 'Sells to households', test: (r) => r.cu === 'H' || r.cu === 'X', words: /\b(homeowners?|households?|sells? to households)\b/ },
];
const FL = Object.fromEntries(FILTERS.map((f) => [f.id, f]));
const LISTS = [['recess', 'Demand holds when money is tight'], ['law', 'Demand set by code, not taste'], ['recur', 'The same customers keep paying'], ['nolic', 'Nothing to pass before you buy'],
  ['light', 'Not much equipment'], ['b2b', 'Other businesses are customers']];
// The filter panel: the questions a buyer should ask, each tied to the course's Scorecard.
// Within a group, options widen (any of); across groups, they narrow (all of).
const FACETS = [
  { k: 'dr', q: 'How do customers pay?', why: 'Repeat customers make cash flow predictable, and buyers and banks pay more for it.', sc: 'Recurring Revenue',
    opts: [['M', 'Required by law'], ['C', 'Contracts and routes'], ['S', 'Subscriptions'], ['R', 'Reorders'], ['N', 'A need that keeps coming back'], ['A', 'Renting out equipment or property'], ['P', 'Once per customer'], ['D', 'When they feel like spending']] },
  { k: 'rp', q: 'Does demand hold up in a recession?', why: 'If customers can cut it when money is tight, your loan payments don’t shrink with them.', sc: 'Threat of Disruption',
    opts: [['1', 'Yes, it holds up']] },
  { k: 'cu', q: 'Who are the customers?', why: 'Many small customers means no single one can sink you. A few big ones can.', sc: 'Customer Concentration',
    opts: [['H', 'Households'], ['B', 'Other businesses'], ['G', 'Government']] },
  { k: 'li', q: 'Do you need a license?', why: 'Licenses keep competitors out, but you or a key employee has to hold one.', sc: 'Permitting/License, Barriers to Entry',
    opts: [['0', 'No special license'], ['1', 'Staff need licenses'], ['2', 'A licensed person must hold it or run it']] },
  { k: 'ca', q: 'How much equipment or property?', why: 'Equipment costs money to buy and to replace, and that comes out of your cash.', sc: 'CapEx',
    opts: [['L', 'Little'], ['M', 'Some'], ['H', 'A lot']] },
  { k: 'g', q: 'Do people like you buy these?', why: 'Some industries rarely sell to an individual buyer, or only to someone licensed.', sc: null,
    opts: [['A', 'Commonly bought'], ['B', 'Bought, with a catch'], ['L', 'Licensed buyers only'], ['X', 'Not practical to buy']] },
];
const facet = Object.fromEntries(FACETS.map((f) => [f.k, new Set()]));
const facetCount = () => FACETS.reduce((n, f) => n + facet[f.k].size, 0);
const passFacets = (r) => FACETS.every(({ k }) => {
  const want = facet[k]; if (!want.size) return k !== 'g' || r.g !== 'X'; // hide Not practical unless asked for
  if (k === 'rp') return !!r.rp;
  if (k === 'cu') return want.has(r.cu) || (r.cu === 'X' && (want.has('H') || want.has('B')));
  return want.has(String(r[k]));
});
const optLabel = (k, v) => FACETS.find((f) => f.k === k).opts.find((o) => o[0] === v)[1];
// Sorting results. Best match keeps search order; the rest are plain orders a person can check.
const SORTS = [['best', 'Best match'], ['bought', 'Most commonly bought'], ['light', 'Least equipment first'], ['az', 'A to Z']];
let sortBy = 'best';
const CW = { L: 0, M: 1, H: 2 };
function sortRows(list, get = (x) => x) {
  if (sortBy === 'best') return list;
  const f = { bought: (a, b) => GW[a.g] - GW[b.g], light: (a, b) => CW[a.ca] - CW[b.ca] || GW[a.g] - GW[b.g], az: (a, b) => nm(a).localeCompare(nm(b)) }[sortBy];
  return list.slice().sort((x, y) => f(get(x), get(y)) || nm(get(x)).localeCompare(nm(get(y))));
}

const SUGG = ['plumber', 'work with kids', 'food truck', 'recession proof', 'no license needed', 'helping old people'];
// Trending needs real watch counts; these are placeholders, so the shelf stays off.
const SHOW_TREND = false;
const TREND = [['561730', 41, 18], ['562991', 33, 25], ['238220', 29, 4], ['811192', 22, 11], ['621210', 17, 6]];
const MIMETIC = /pool|pest|janitorial|landscape|hvac|garage door|tree service/i;
const STOP = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'with', 'for', 'business', 'businesses', 'company', 'companies', 'industry', 'industries', 'i', 'me', 'my', 'like', 'love', 'want', 'something', 'things', 'stuff', 'people', 'own', 'buy', 'work', 'job']);
const ALIAS = { daycare: 'day care', childcare: 'child care', carwash: 'car wash', eldercare: 'elder care', lawncare: 'lawn care' };

/** The note, unless it only repeats the industry's name ("Steel foundries."). */
function noteOf(r) {
  if (!r.note) return '';
  const nw = new Set(words(nm(r) + ' ' + r.t).map(stem));
  return words(r.note).every((w) => nw.has(stem(w)) || STOP.has(w)) ? '' : r.note;
}

/* ── data ─────────────────────────────────────────────── */
let atlas = null, BY = {}, DOCS = [], VEC = [], CODES = [], loading = null;
function load() {
  if (atlas) return Promise.resolve();
  if (!loading) loading = Promise.all([import('../data/atlas.json'), import('../data/search.json')]).then(([a, s]) => {
    atlas = (a.default || a).rows;
    const idx = s.default || s;
    BY = Object.fromEntries(atlas.map((r) => [r.c, r]));
    const TERMS = Object.fromEntries(idx.map((x) => [x.c, x.terms]));
    CODES = idx.map((x) => x.c);
    VEC = idx.map((x) => { const b = atob(x.v), v = new Int8Array(b.length); for (let i = 0; i < b.length; i++) v[i] = (b.charCodeAt(i) << 24) >> 24; return v; });
    DOCS = atlas.map((r) => ({
      r, title: nm(r).toLowerCase(), official: r.t.toLowerCase(),
      terms: [...(TERMS[r.c] || []), ...(r.al || [])].map((t) => t.toLowerCase()),
      niches: [...(r.p || []).map((p) => p.n), ...(r.n || []).map((n) => n.n || n), ...(r.ty || []).map((t) => t.n)].map((t) => String(t).toLowerCase()),
    }));
  });
  return loading;
}

/* ── watchlist (the old shortlist, so it keeps syncing) ── */
const stars = () => (state.prefs.atlasStars = Array.isArray(state.prefs.atlasStars) ? state.prefs.atlasStars : []);
const watching = (c) => stars().includes(c);
function toggleWatch(c) {
  const s = stars(), i = s.indexOf(c);
  if (i >= 0) s.splice(i, 1); else s.push(c);
  saveLocal(); queueProfilePush();
}
/** The watched industries as rows { c, t, g, grade, sec }, in the order added. */
export function starredIndustries() {
  return load().then(() => stars().filter((c) => BY[c]).map((c) => ({ c, t: nm(BY[c]), g: BY[c].g, grade: G[BY[c].g], sec: BY[c].sec })));
}
export const starredCount = () => stars().length;
let pendingOpen = null;
/** Open one industry's page, from anywhere. */
export function openIndustry(c) {
  pendingOpen = c;
  document.dispatchEvent(new CustomEvent('deckard:go', { detail: 'ind' }));
}

/* ── keyword search ───────────────────────────────────── */
const stem = (w) => w.replace(/(ies)$/, 'y').replace(/(ers|er|ing|s)$/, '');
const words = (s) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1);
const swap1 = (a, b) => { const d = [...a].map((ch, i) => (ch !== b[i] ? i : -1)).filter((i) => i >= 0); return d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]; };
function lev1(a, b) { // at most one letter added, dropped or changed
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
  return e + (a.length - i) + (b.length - j) <= 1;
}
function wordHit(qw, text) {
  const tw = words(text);
  if (tw.some((w) => w === qw || stem(w) === stem(qw) || (qw.length > 4 && w.startsWith(qw)))) return 1;
  // Typos: swapped letters from 4 letters up, other one-letter slips from 5 up ("kids" never becomes "kits").
  if (qw.length >= 4 && tw.some((w) => w.length === qw.length && swap1(w, qw))) return 0.6;
  if (qw.length >= 5 && tw.some((w) => w.length >= 5 && lev1(w, qw))) return 0.6;
  return 0;
}
function keyword(q0) {
  const q = q0.toLowerCase().split(/\s+/).map((w) => ALIAS[w] || w).join(' ').trim();
  const qws = words(q).filter((w) => !STOP.has(w));
  if (!qws.length) return [];
  const re = new RegExp('\\b' + qws.join(' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(s|es)?\\b');
  const out = [];
  for (const d of DOCS) {
    let score = 0, why = '', count = 0, fz = false;
    if (re.test(d.title)) score = 110;
    else if (re.test(d.official)) score = 100;
    else if (qws.every((w) => wordHit(w, d.title) > 0)) score = 72 * Math.min(...qws.map((w) => wordHit(w, d.title)));
    else if (qws.every((w) => wordHit(w, d.official) > 0)) score = 66 * Math.min(...qws.map((w) => wordHit(w, d.official)));
    for (const t of d.terms.concat(d.niches)) {
      let s1 = 0;
      // A short everyday term that IS the query ("Plumbers", "Car washes") wins.
      if (re.test(t)) s1 = 80 + (words(t).length <= qws.length + 1 ? 15 : 0);
      else { const h = qws.map((w) => wordHit(w, t)); if (h.every((x) => x > 0)) { s1 = 55 * Math.min(...h); if (Math.min(...h) < 1) fz = true; } }
      if (s1) { count++; if (s1 > score) { score = s1; why = t; } }
    }
    if (!score) continue;
    score += 8 * Math.log2(1 + count) - GW[d.r.g] * 6;
    out.push({ r: d.r, score, why: score >= 100 ? '' : why, fz: fz && score < 60 });
  }
  const exact = out.filter((x) => !x.fz);
  const list = (exact.length ? exact : out).sort((a, b) => b.score - a.score);
  const top = list.length ? list[0].score : 0;
  return list.filter((x) => x.score >= top * 0.72);
}

/* ── meaning search: a small model that runs in the browser ── */
let embed = null, modelReady = null;
function loadModel() {
  if (!modelReady) modelReady = (async () => {
    const url = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3';
    const { pipeline, env } = await import(/* @vite-ignore */ url);
    env.allowLocalModels = false;
    embed = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8' });
  })().catch((e) => { console.warn('Meaning search unavailable', e); modelReady = null; throw e; });
  return modelReady;
}
async function meaning(q) {
  await loadModel();
  const e = (await embed(q, { pooling: 'mean', normalize: true })).data;
  return VEC.map((v, i) => { let d = 0; for (let j = 0; j < e.length; j++) d += e[j] * v[j]; return { c: CODES[i], s: d / 127 }; }).sort((a, b) => b.s - a.s);
}
function similar(code, n = 5) {
  const a = VEC[CODES.indexOf(code)]; if (!a) return [];
  return VEC.map((v, k) => { let d = 0; for (let j = 0; j < a.length; j++) d += a[j] * v[j]; return { c: CODES[k], s: d }; })
    .filter((x) => x.c !== code && BY[x.c].g !== 'X').sort((x, y) => y.s - x.s).slice(0, n);
}

/** Fallback when the meaning model can't load: closest spelling, by shared letter triples. */
function spelling(q) {
  const tri = (t) => { const s0 = ' ' + t.toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ', o = new Set(); for (let i = 0; i < s0.length - 2; i++) o.add(s0.slice(i, i + 3)); return o; };
  const qt = tri(q);
  return DOCS.map((d) => {
    let best = 0;
    for (const t of [d.title, d.official, ...d.terms, ...d.niches]) { const tt = tri(t); let n = 0; qt.forEach((x) => { if (tt.has(x)) n++; }); const sc = n / (qt.size + tt.size - n); if (sc > best) best = sc; }
    return { c: d.r.c, s: best };
  }).sort((a, b) => b.s - a.s);
}

/* ── results ──────────────────────────────────────────── */
const active = new Set();
const dot = (g) => '<span class="dv-dot g' + g + '"></span>';
const row = (r, why) => '<button class="dv-r" data-c="' + r.c + '" type="button"><div class="dv-rt">' + esc(nm(r)) + '</div>' + (r.pn && r.pn.toLowerCase() !== r.t.toLowerCase() ? '<div class="dv-off">' + esc(r.t) + '</div>' : '') +
  '<div class="dv-rs">' + dot(r.g) + G[r.g] + (r.g !== 'X' ? ' &middot; ' + DR[r.dr] : '') + '</div>' +
  (noteOf(r) ? '<div class="dv-rn">' + esc(noteOf(r)) + '</div>' : '') + (why ? '<div class="dv-why">Matched &ldquo;<b>' + esc(why) + '</b>&rdquo;</div>' : '') + '</button>';
let seq = 0;
async function search() {
  const root = $('#dvroot'); if (!root) return;
  const raw = $('#dvq').value;
  let q = raw.toLowerCase();
  const auto = [];
  const said = {};
  for (const f of FILTERS) { const m = q.match(f.words); if (m) { auto.push(f.id); said[f.id] = m[0]; q = q.replace(f.words, ' '); } }
  q = q.replace(/\s+/g, ' ').trim();
  const ids = [...new Set([...active, ...auto])];
  const on = !!raw.trim() || active.size > 0 || facetCount() > 0;
  root.classList.toggle('dv-searching', on);
  updateFilterBtn();
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  $('#dvapplied').innerHTML = ids.map((id) => '<button class="dv-chip on" data-f="' + id + '" type="button">' + esc(cap(said[id] || FL[id].label)) + ' &times;</button>').join('') +
    FACETS.flatMap(({ k }) => [...facet[k]].map((v) => '<button class="dv-chip on" data-fk="' + k + '" data-fv="' + v + '" type="button">' + esc(optLabel(k, v)) + ' &times;</button>')).join('') +
    (ids.length ? '<div class="dv-means">' + ids.map((id) => '<span><b>' + esc(cap(said[id] || FL[id].label)) + ':</b> ' + FL[id].means + '</span>').join('') + '</div>' : '');
  if (!on) { $('#dvresults').innerHTML = ''; return; }
  const keep = (r) => ids.every((id) => FL[id].test(r)) && passFacets(r);
  const my = ++seq;
  const head = (n) => '<div class="dv-meta"><span>' + n + '</span><label class="dv-sort">Sort <select id="dvsort" aria-label="Sort results">' +
    SORTS.filter(([v]) => q || v !== 'best').map(([v, l]) => '<option value="' + v + '"' + (v === (q || sortBy !== 'best' ? sortBy : 'bought') ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label></div>';
  if (!q) {
    let pool = atlas.filter((r) => keep(r)).sort((a, b) => GW[a.g] - GW[b.g] || ((b.p || []).length > 0) - ((a.p || []).length > 0) || RECUR.has(b.dr) - RECUR.has(a.dr));
    pool = sortRows(pool);
    $('#dvresults').innerHTML = head(pool.length + ' industr' + (pool.length === 1 ? 'y' : 'ies')) + (pool.length ? pool.slice(0, 80).map((r) => row(r)).join('') + (pool.length > 80 ? '<div class="dv-thinking">Showing 80 of ' + pool.length + '. Add a filter or a search word to narrow it down.</div>' : '')
      : '<div class="dv-thinking">No industry matches all of these. Remove a filter to widen it.</div>');
    return;
  }
  const kw = keyword(q).filter((x) => keep(x.r));
  const seen = new Set(kw.map((x) => x.r.c));
  // A sentence ("I like cars", "work with kids") reads as an idea: lead with meaning matches.
  const sentence = /\b(i|i'm|like|love|want|with|people|help|helping|something|work|outdoors?)\b/.test(q);
  const relBox = '<div id="dvrel"><div class="dv-thinking">' + (embed ? 'Thinking&hellip;' : 'Loading the meaning search (first time only)&hellip;') + '</div></div>';
  const kwBox = sortRows(kw.slice(0, sentence ? 5 : 12), (x) => x.r).map((x) => row(x.r, x.why)).join('');
  $('#dvresults').innerHTML = sentence
    ? head('Closest in meaning') + relBox + (kw.length ? '<div class="dv-sh">Word matches</div>' + kwBox : '')
    : head(kw.length ? kw.length + ' direct match' + (kw.length > 1 ? 'es' : '') : 'No direct matches') + kwBox + '<div class="dv-sh">Related by meaning</div>' + relBox;
  let m;
  try { m = await meaning(q); } catch { m = spelling(q); }
  if (my !== seq) return;
  const top = m[0] ? m[0].s : 0;
  let rel = m.filter((x) => !seen.has(x.c) && keep(BY[x.c]) && x.s > Math.max(0.25, top * 0.78)).slice(0, 8);
  // Something always surfaces: with no word matches, show the closest ones whatever their score.
  if (!kw.length && rel.length < 5) rel = m.filter((x) => keep(BY[x.c])).slice(0, 8);
  if (!kw.length) { const mt = $('.dv-meta span'); if (mt) mt.textContent = 'Closest we found'; }
  const el = $('#dvrel'); if (el) el.innerHTML = rel.length ? rel.map((x) => row(BY[x.c])).join('') : '<div class="dv-thinking">Nothing else close.</div>';
}

/* ── filter panel ─────────────────────────────────────── */
function updateFilterBtn() {
  const b = $('#dvfbtn'); if (!b) return;
  const n = facetCount();
  b.innerHTML = FILTER_ICON + 'Filter' + (n ? ' <span class="dv-fn">' + n + '</span>' : '');
  b.classList.toggle('on', n > 0);
}
const FILTER_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
function panelCount() {
  const q = $('#dvq').value.trim();
  return q ? null : atlas.filter((r) => [...active].every((id) => FL[id].test(r)) && passFacets(r)).length;
}
function renderPanel() {
  const p = $('#dvpanel'); if (!p) return;
  const n = panelCount();
  p.innerHTML = '<div class="dv-ph"><div><h2>What should you look for?</h2><p>Each question is one a buyer should ask. Pick what matters to you.</p></div><button class="dv-pclose" data-pclose type="button" aria-label="Close filters">&times;</button></div>' +
    FACETS.map((f) => '<fieldset class="dv-fs"><legend>' + f.q + '</legend><p class="dv-fy">' + f.why + (f.sc ? ' <span class="dv-sc">Scorecard: ' + f.sc + '</span>' : '') + '</p><div class="dv-fo">' +
      f.opts.map(([v, l]) => { const c = atlas.filter((r) => f.k === 'rp' ? !!r.rp : f.k === 'cu' ? r.cu === v || (r.cu === 'X' && v !== 'G') : String(r[f.k]) === v).length;
        return '<button class="dv-opt' + (facet[f.k].has(v) ? ' on' : '') + '" data-fk="' + f.k + '" data-fv="' + v + '" data-toggle type="button" aria-pressed="' + facet[f.k].has(v) + '">' + esc(l) + '<small>' + c + '</small></button>'; }).join('') +
      '</div></fieldset>').join('') +
    '<div class="dv-pf"><button class="dv-clear" data-fclear type="button">Clear all</button><button class="dv-show" data-pclose type="button">' + (n == null ? 'Show results' : 'Show ' + n + ' industr' + (n === 1 ? 'y' : 'ies')) + '</button></div>';
}
function togglePanel(open) {
  const p = $('#dvpanel'); if (!p) return;
  const show = open ?? p.hidden;
  p.hidden = !show; $('#dvfbtn').setAttribute('aria-expanded', show);
  if (show) renderPanel();
}

/* ── feed ─────────────────────────────────────────────── */
function feedHTML() {
  const over = atlas.filter((r) => r.g === 'A' || r.g === 'B').flatMap((r) => (r.p || []).map((p) => ({ r, p }))).filter(({ p }) => !MIMETIC.test(p.n) && (RECUR.has(p.dr) || p.dr === 'M'))
    .sort((a, b) => (a.p.dr === 'M' ? 0 : 1) - (b.p.dr === 'M' ? 0 : 1) || (a.p.ca === 'L' ? 0 : 1) - (b.p.ca === 'L' ? 0 : 1)).slice(0, 14);
  const LW = { M: 'Required by law', C: 'Contracts', R: 'Reorders', N: 'Recurring need', S: 'Subscriptions' };
  const w = stars().filter((c) => BY[c]);
  const last = w[w.length - 1];
  return '<section class="dv-shelf"><div class="dv-h"><h2>Overlooked</h2><p>Repeat or law-required work in industries people do buy, leaving out the usual picks like HVAC, pest control and landscaping.</p></div><div class="dv-rail">' +
      over.map(({ r, p }) => '<button class="dv-oc" data-c="' + r.c + '" type="button"><div class="dv-k">' + esc(r.sub || r.sec) + '</div><h3>' + esc(p.n) + '</h3><p>' + esc(p.w || p.what) + '</p>' +
        '<div class="dv-ft"><span class="dv-pill">' + (LW[p.dr] || DR[p.dr]) + '</span><span class="dv-pill">' + CA[p.ca] + ' capital</span></div></button>').join('') + '</div></section>' +
    '<section class="dv-shelf' + (SHOW_TREND ? ' dv-two' : '') + '">' +
      (SHOW_TREND ? '<div class="dv-panel"><div class="dv-h"><h2>Trending with students</h2><p>Most watched this week.</p></div>' +
        TREND.map(([c, n, d], i) => '<button class="dv-mv" data-c="' + c + '" type="button"><span class="n">' + (i + 1) + '</span><span><b>' + esc(nm(BY[c])) + '</b><small>' + G[BY[c].g] + '</small></span><span class="d">+' + d + '<small>' + n + ' watching</small></span></button>').join('') + '</div>' : '') +
      '<div class="dv-panel"><div class="dv-h"><h2>' + (last ? 'Similar to ' + esc(nm(BY[last])) : 'Similar industries') + '</h2><p>' + (last ? 'Closest to it by what the business does and sells.' : 'Watch an industry and similar ones show up here.') + '</p></div>' +
        '<div id="dvbecause">' + (last ? '<div class="dv-thinking">Loading&hellip;</div>' : '') + '</div></div>' +
    '</section>' +
    '<section class="dv-shelf"><div class="dv-h"><h2>Lists</h2><p>Tap one to see every industry in it.</p></div><div class="dv-lists">' +
      LISTS.map(([id, s]) => '<button class="dv-li" data-list="' + id + '" type="button"><b>' + FL[id].label + '</b><span>' + atlas.filter((r) => r.g !== 'X' && FL[id].test(r)).length + ' industries &middot; ' + s + '</span></button>').join('') +
    '</div></section>';
}
function fillBecause() {
  const w = stars().filter((c) => BY[c]), last = w[w.length - 1], el = $('#dvbecause');
  if (!last || !el) return;
  el.innerHTML = similar(last).map((x) => '<button class="dv-mv" data-c="' + x.c + '" type="button"><span class="n">' + dot(BY[x.c].g) + '</span><span><b>' + esc(nm(BY[x.c])) + '</b><small>' + DR[BY[x.c].dr] + '</small></span><span></span></button>').join('');
}

/* ── one industry ─────────────────────────────────────── */
function sheet() {
  let s = $('#dvsheet');
  if (!s) {
    document.body.insertAdjacentHTML('beforeend', '<div class="dv-scrim" id="dvscrim"></div><aside class="dv-sheet" id="dvsheet" aria-label="Industry" role="dialog"><div class="dv-in" id="dvsheetin"></div></aside>');
    s = $('#dvsheet');
    $('#dvscrim').addEventListener('click', closeSheet);
    s.addEventListener('click', onClick);
  }
  return s;
}
function closeSheet() { document.body.classList.remove('dv-open'); }
function openInd(c) {
  const r = BY[c]; if (!r) return;
  const s = sheet();
  const deep = [...(r.p || []).map((p) => ({ n: p.n, what: p.what, w: p.w, e: p.e, k: p.k, u: p.u, m: p.m })),
                ...(r.n || []).filter((n) => n && n.n).map((n) => ({ n: n.n, w: n.w, e: n.e, k: n.k, u: n.u, m: n.m }))];
  let h = '<button class="dv-back" data-close type="button">&lsaquo; Back</button><div class="dv-ip"><div class="dv-ipk">' + esc(r.sub) + '</div><h1>' + esc(nm(r)) + '</h1>' + (r.pn && r.pn.toLowerCase() !== r.t.toLowerCase() ? '<div class="dv-ipo">Official name: ' + esc(r.t) + '</div>' : '') +
    '<div class="dv-bigg">' + dot(r.g) + G[r.g] + '</div>' +
    (noteOf(r) ? '<p class="dv-note">' + (r.g === 'B' && r.ck ? '<b>The catch:</b> ' : '') + esc(noteOf(r)) + '</p>' : '') +
    '<div class="dv-acts"><button class="btn" data-rate="' + c + '" type="button">Rate a business here</button>' +
    '<button class="btn ghost' + (watching(c) ? ' on' : '') + '" data-watch="' + c + '" type="button">' + (watching(c) ? '&#9733; Watching' : '&#9734; Watch') + '</button></div>';
  if (r.g !== 'X') h += '<h2>At a glance</h2><ul class="dv-glance">' + ['dr', 'cu', 'li', 'ca'].map((k) => {
    const t = TONE[k] ? TONE[k](r[k]) : ''; return '<li><span class="dv-gd ' + t + '"></span>' + GLANCE[k][r[k]] + '</li>'; }).join('') + '</ul>';
  if ((r.ty || []).length) h += '<h2>Kinds you could buy</h2><div class="dv-types">' + r.ty.map((t) => '<div class="dv-type"><b>' + esc(t.n) + '</b><p>' + esc(t.d) + '</p></div>').join('') + '</div>';
  if (deep.length) h += '<h2>' + (deep.length > 1 ? 'Where the deals are' : 'What to know') + '</h2>' + deep.slice(0, 5).map((d, i) => '<details class="dv-deal"' + (i === 0 ? ' open' : '') + '><summary>' + esc(d.n) + '</summary>' +
    (d.what ? '<p class="dv-dw">' + esc(d.what) + '</p>' : '') +
    [['Why demand is steady', d.w], ['Who owns them now', d.e], ['Watch out for', d.k], ['Tools that help', d.u], ['Competition', d.m]]
      .filter(([, v]) => v).map(([l, v]) => '<div class="dv-dk"><small>' + l + '</small><p>' + esc(v) + '</p></div>').join('') + '</details>').join('');
  h += '<h2>Similar industries</h2><div id="dvsim">' + (embed || VEC.length ? '' : '<div class="dv-thinking">Loading&hellip;</div>') + '</div></div>';
  $('#dvsheetin').innerHTML = h; s.scrollTop = 0;
  $('#dvsim').innerHTML = similar(c).map((x) => '<button class="dv-sim" data-c="' + x.c + '" type="button"><span>' + dot(BY[x.c].g) + esc(nm(BY[x.c])) + '</span><em>' + G[BY[x.c].g] + '</em></button>').join('');
  document.body.classList.add('dv-open');
}

/* ── wiring ───────────────────────────────────────────── */
let t = 0;
function onClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.close != null) return closeSheet();
  if (b.dataset.watch) { toggleWatch(b.dataset.watch); openInd(b.dataset.watch); const f = $('#dvfeed'); if (f) { f.innerHTML = feedHTML(); fillBecause(); } return; }
  if (b.dataset.rate) {
    // Start a quick Scorecard with this industry's name on it.
    const q = scratchCompany(); q.q = { ...(q.q || {}), name: nm(BY[b.dataset.rate]) }; touchCompany(SCRATCH_ID);
    closeSheet(); return document.dispatchEvent(new CustomEvent('deckard:go', { detail: 'qsc' }));
  }
  if (b.id === 'dvfbtn') return togglePanel();
  if (b.dataset.pclose != null) { togglePanel(false); return $('#dvresults').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  if (b.dataset.fclear != null) { FACETS.forEach(({ k }) => facet[k].clear()); renderPanel(); return search(); }
  if (b.dataset.fk) { const set = facet[b.dataset.fk], v = b.dataset.fv; set.has(v) ? set.delete(v) : set.add(v); if (!$('#dvpanel').hidden) renderPanel(); return search(); }
  if (b.dataset.c) return openInd(b.dataset.c);
  if (b.dataset.s) { $('#dvq').value = b.dataset.s; return search(); }
  if (b.dataset.list) { active.clear(); active.add(b.dataset.list); $('#dvq').value = ''; window.scrollTo(0, 0); return search(); }
  if (b.dataset.f) { const f = FL[b.dataset.f]; active.delete(b.dataset.f); $('#dvq').value = $('#dvq').value.replace(f.words, ' ').replace(/\s+/g, ' ').trim(); return search(); }
  if (b.id === 'dvx') { $('#dvq').value = ''; active.clear(); FACETS.forEach(({ k }) => facet[k].clear()); sortBy = 'best'; if (!$('#dvpanel').hidden) renderPanel(); search(); $('#dvq').focus(); }
}
export function renderAtlas() {
  const root = $('#dvroot'); if (!root) return;
  if (!atlas) {
    root.innerHTML = '<div class="dv-thinking dv-center">Loading 1,057 industries&hellip;</div>';
    load().then(renderAtlas).catch(() => { root.innerHTML = '<div class="dv-thinking dv-center">Couldn&rsquo;t load the industries. Check your connection and try again.</div>'; });
    return;
  }
  if (!root.dataset.wired) {
    root.dataset.wired = '1';
    root.innerHTML = '<div class="dv-hero"><h1>What could you own?</h1>' +
      '<div class="dv-box"><svg class="dv-mag" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5.5 5.5"/></svg>' +
        '<input id="dvq" type="search" autocomplete="off" spellcheck="false" placeholder="Try &ldquo;plumber&rdquo; or &ldquo;work with kids&rdquo;" aria-label="Search industries">' +
        '<button class="dv-x" id="dvx" type="button" aria-label="Clear search">&times;</button></div>' +
      '<div class="dv-tools"><button class="dv-fbtn" id="dvfbtn" type="button" aria-expanded="false" aria-controls="dvpanel"></button></div>' +
      '<div class="dv-panel-f" id="dvpanel" hidden></div>' +
      '<div class="dv-sugg">' + SUGG.map((s) => '<button class="dv-chip" data-s="' + s + '" type="button">' + s + '</button>').join('') + '</div>' +
      '<div class="dv-applied" id="dvapplied"></div></div>' +
      '<div id="dvresults"></div><div id="dvfeed"></div>';
    root.addEventListener('click', onClick);
    root.addEventListener('change', (e) => { if (e.target.id === 'dvsort') { sortBy = e.target.value; search(); } });
    $('#dvq').addEventListener('input', () => { clearTimeout(t); t = setTimeout(search, 120); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
    // Warm up the meaning model in the background once the page is up.
    setTimeout(() => loadModel().catch(() => {}), 1500);
  }
  $('#dvfeed').innerHTML = feedHTML(); fillBecause(); updateFilterBtn();
  if (pendingOpen) { const c = pendingOpen; pendingOpen = null; setTimeout(() => openInd(c), 0); }
}
