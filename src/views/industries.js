/**
 * Discover: two research shelves in one place.
 *  - Businesses to buy: 241 small-business niches (the Acquisition Register),
 *    with why demand lasts, why owners sell, the tech upside and what to watch.
 *  - Required services: 538 recurring services something or someone has to keep
 *    buying (the Service Register), with what forces them and where the gap is.
 * One search covers both. Stars and notes live in prefs, so they sync with the
 * account. Both registers load on first visit, in their own files.
 */
import { $, $$, esc } from '../ui.js';
import { state, saveLocal, queueProfilePush } from '../store.js';
import { openModal } from '../modal.js';

const PAGE = 24;
const view = { src: 'biz', q: '', dom: -1, req: false, shown: PAGE };
let DATA = null, loading = null;

const slug = (r) => (r.d + '-' + r.n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
const favs = () => (state.prefs.favInd = Array.isArray(state.prefs.favInd) ? state.prefs.favInd : []);
const notes = () => (state.prefs.indNotes = state.prefs.indNotes && typeof state.prefs.indNotes === 'object' ? state.prefs.indNotes : {});
const isFav = (id) => favs().includes(id);
const save = () => { saveLocal(); queueProfilePush(); };
const short = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t);
const cap = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

const SRC = {
  biz: { name: 'Businesses to buy', unit: 'businesses', blurb: 'Kinds of small business people buy, and why they make good targets.' },
  svc: { name: 'Required services', unit: 'services', blurb: 'Work a home, building or business must keep paying for, often by law.' },
};

function load() {
  if (DATA) return Promise.resolve(DATA);
  if (!loading) {
    loading = Promise.all([import('../data/acqregister.json'), import('../data/register.json')]).then(([a, s]) => {
      a = a.default || a; s = s.default || s;
      DATA = {
        biz: { doms: a.doms, blurb: a.blurb, rows: a.rows.map((r) => ({ ...r, src: 'biz', id: 'a-' + slug(r), hay: [r.n, r.s, r.w, r.e, r.u, r.k, r.m, a.doms[r.d]].join(' ').toLowerCase() })) },
        svc: { doms: s.doms, blurb: [], rows: s.rows.map((r) => ({ ...r, src: 'svc', id: slug(r), hay: [r.n, r.s, r.i, r.w, r.f, r.u, r.m, s.doms[r.d]].join(' ').toLowerCase() })) },
      };
      return DATA;
    });
  }
  return loading;
}

function toggleFav(id) {
  const f = favs(), k = f.indexOf(id);
  if (k >= 0) f.splice(k, 1); else f.push(id);
  save();
}

const terms = () => view.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
const hit = (r, q) => q.every((w) => r.hay.includes(w));
const allRows = () => DATA.biz.rows.concat(DATA.svc.rows);

function matches() {
  const q = terms();
  if (view.src === 'fav') return allRows().filter((r) => isFav(r.id) && hit(r, q));
  return DATA[view.src].rows.filter((r) =>
    (view.dom < 0 || r.d === view.dom) && (view.src !== 'svc' || !view.req || r.r) && hit(r, q));
}

const star = (id) => '<button class="ind-star" data-star="' + id + '" aria-pressed="' + isFav(id) + '" aria-label="' +
  (isFav(id) ? 'Remove from favorites' : 'Add to favorites') + '"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">' +
  '<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.6l6.1-.8Z"/></svg></button>';

function card(r) {
  const D = DATA[r.src], biz = r.src === 'biz';
  return '<article class="ind" data-open="' + r.id + '" tabindex="0">' +
    '<div class="ind-top"><span class="ind-dom c' + (r.d % 6) + '">' + esc(D.doms[r.d]) + '</span>' + star(r.id) + '</div>' +
    '<h3>' + esc(r.n) + '</h3>' +
    '<div class="ind-tags">' + (view.src === 'fav' ? '<span class="ind-kind">' + (biz ? 'Business' : 'Service') + '</span>' : '') +
      (r.r ? '<span class="ind-req">Required</span>' : '') + '<span class="ind-sys">' + esc(r.s) + '</span></div>' +
    (biz ? '<p class="ind-gap"><b>Why owners sell</b>' + esc(short(r.e, 140)) + '</p>'
         : '<p class="ind-gap"><b>The gap</b>' + esc(short(cap(r.u), 140)) + '</p>') +
    (notes()[r.id] ? '<p class="ind-mynote">Your note: ' + esc(short(notes()[r.id], 70)) + '</p>' : '') +
  '</article>';
}

function tiles() {
  const D = DATA[view.src];
  const n = (k) => D.rows.filter((r) => r.d === k).length;
  return '<h2 class="ind-h2">Browse by industry</h2><div class="ind-tiles">' +
    D.doms.map((d, k) => '<button class="ind-tile c' + (k % 6) + '" data-tile="' + k + '"><b>' + n(k) + '</b><span>' + esc(d) + '</span>' +
      (D.blurb[k] ? '<i>' + esc(D.blurb[k]) + '</i>' : '') + '</button>').join('') + '</div>';
}

function renderTop() {
  $$('#indsrc [data-src]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.src === view.src)));
  $('#indfavn').textContent = favs().length;
  const chips = $('#indchips');
  if (view.src === 'fav') { chips.innerHTML = ''; chips.hidden = true; return; }
  const D = DATA[view.src];
  chips.hidden = false;
  chips.innerHTML =
    (view.src === 'svc' ? '<button class="ind-chip req" id="indreq" aria-pressed="' + view.req + '">Required by code only</button><span class="ind-sep"></span>' : '') +
    '<button class="ind-chip" data-dom="-1" aria-pressed="' + (view.dom < 0) + '">All industries</button>' +
    D.doms.map((d, k) => '<button class="ind-chip" data-dom="' + k + '" aria-pressed="' + (view.dom === k) + '">' + esc(d) + '</button>').join('');
}

function renderList() {
  const out = $('#indlist'); if (!out || !DATA) return;
  renderTop();
  const m = matches(), q = terms();
  const total = view.src === 'fav' ? favs().length : DATA[view.src].rows.length;
  const unit = view.src === 'fav' ? 'favorites' : SRC[view.src].unit;
  $('#indcount').textContent = m.length === total ? m.length + ' ' + unit : m.length + ' of ' + total + ' ' + unit;

  // A search can find more in the other list: say so, and offer the switch.
  let other = '';
  if (q.length && view.src !== 'fav') {
    const o = view.src === 'biz' ? 'svc' : 'biz';
    const n = DATA[o].rows.filter((r) => hit(r, q)).length;
    if (n) other = '<button class="ind-other" data-src="' + o + '">' + n + ' more in ' + SRC[o].name + ' &rarr;</button>';
  }
  const browse = view.src !== 'fav' && view.dom < 0 && !q.length && !view.req;

  if (!m.length) {
    out.innerHTML = other + '<div class="ind-empty">' + (view.src === 'fav' && !favs().length
      ? '<b>No favorites yet.</b>Tap the star on any business or service to save it here.'
      : '<b>Nothing matches.</b>Try fewer words, or clear a filter.') + '</div>';
    return;
  }
  out.innerHTML = other + (browse ? tiles() + '<h2 class="ind-h2">All ' + SRC[view.src].unit + '</h2>' : '') +
    '<div class="ind-grid">' + m.slice(0, view.shown).map(card).join('') + '</div>' +
    (m.length > view.shown ? '<div class="ind-more"><button class="btn ghost" id="indmore">Show more (' + (m.length - view.shown) + ' left)</button></div>' : '');
}

function openDetail(id) {
  const r = allRows().find((x) => x.id === id); if (!r) return;
  const D = DATA[r.src], biz = r.src === 'biz';
  const row = (h, t, cls) => '<div class="indd-row' + (cls ? ' ' + cls : '') + '"><h4>' + h + '</h4><p>' + esc(cap(t)) + '</p></div>';
  const rows = biz
    ? row('Why demand lasts', r.w) + row('Why owners sell', r.e) + row('Tech upside', r.u, 'gap') + row('Watch out', r.k, 'warn') + row('The market', r.m)
    : row('How often', r.i) + row('What forces it', r.w) + row('What goes wrong without it', r.f) + row('The gap: what nobody has built', r.u, 'gap') + row('Who does it today', r.m);
  const body =
    '<div class="indd">' +
      '<div class="indd-k">' + (biz ? 'Business to buy' : 'Required service') + ' &middot; ' + esc(D.doms[r.d]) + ' &middot; ' + esc(r.s) + '</div>' +
      '<h2>' + esc(r.n) + '</h2>' +
      (biz ? '' : '<div class="ind-tags">' + (r.r ? '<span class="ind-req">Required by a code or standard</span>' : '<span class="ind-sys">Forced by warranty, insurer or physics</span>') + '</div>') +
      rows +
      '<label class="indd-note"><span>Your notes</span><textarea id="indnote" rows="3" placeholder="What you learned, who to call, how it fits your buy box...">' + esc(notes()[r.id] || '') + '</textarea></label>' +
      (biz ? '' : '<p class="indd-fine">Some lines end in &hellip; because the source register shortens them.</p>') +
    '</div>';
  const foot = '<button class="btn ' + (isFav(r.id) ? 'ghost' : '') + '" id="inddfav">' + (isFav(r.id) ? '&#9733; In favorites' : '&#9734; Add to favorites') + '</button>' +
    '<button class="btn ghost sm" data-close>Close</button>';
  openModal(biz ? 'Business to buy' : 'Required service', body, foot);
  $('#inddfav').onclick = () => {
    toggleFav(r.id);
    const b = $('#inddfav'); b.innerHTML = isFav(r.id) ? '&#9733; In favorites' : '&#9734; Add to favorites'; b.classList.toggle('ghost', isFav(r.id));
    renderList();
  };
  let t = 0;
  $('#indnote').addEventListener('input', (e) => {
    clearTimeout(t);
    t = setTimeout(() => {
      const v = e.target.value.trim();
      if (v) notes()[r.id] = v.slice(0, 2000); else delete notes()[r.id];
      save(); renderList();
    }, 500);
  });
}

function setSrc(s) { view.src = s; view.dom = -1; view.req = false; view.shown = PAGE; renderList(); }

export function renderIndustries() {
  const root = $('#indroot'); if (!root) return;
  if (!DATA) {
    root.innerHTML = '<div class="ind-empty"><b>Loading&hellip;</b></div>';
    load().then(renderIndustries).catch(() => { root.innerHTML = '<div class="ind-empty"><b>Could not load the lists.</b>Check your connection and try again.</div>'; });
    return;
  }
  const req = DATA.svc.rows.filter((r) => r.r).length;
  root.innerHTML =
    '<div class="ind-how">' +
      '<div><b>1</b><span><em>Search or browse</em>Look through kinds of businesses, or services someone has to keep paying for.</span></div>' +
      '<div><b>2</b><span><em>Read the case</em>Open one to see why it lasts, why owners sell, and what to watch.</span></div>' +
      '<div><b>3</b><span><em>Star the good ones</em>Favorites and notes save to your account.</span></div>' +
    '</div>' +
    '<div class="ind-ctl">' +
      '<div class="ind-search"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M10.6 17.8a7.2 7.2 0 1 0 0-14.4 7.2 7.2 0 0 0 0 14.4ZM20.6 20.6l-4.9-4.9"/></svg>' +
        '<input id="indq" type="search" placeholder="Search: HVAC, funeral, septic..." autocomplete="off" value="' + esc(view.q) + '">' +
        '<span id="indcount"></span></div>' +
      '<div class="ind-src" id="indsrc" role="group" aria-label="Which list">' +
        '<button data-src="biz" aria-pressed="false"><b>' + DATA.biz.rows.length + '</b>Businesses to buy</button>' +
        '<button data-src="svc" aria-pressed="false"><b>' + DATA.svc.rows.length + '</b>Required services<i>' + req + ' required by code</i></button>' +
        '<button data-src="fav" aria-pressed="false" class="fav"><b id="indfavn"></b>&#9733; Favorites</button>' +
      '</div>' +
      '<div class="ind-chips" id="indchips"></div>' +
    '</div>' +
    '<div id="indlist"></div>';
  let t = 0;
  $('#indq').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { view.q = e.target.value; view.shown = PAGE; renderList(); }, 120); });
  $$('#indsrc [data-src]').forEach((b) => (b.onclick = () => setSrc(b.dataset.src)));
  $('#indchips').addEventListener('click', (e) => {
    if (e.target.closest('#indreq')) { view.req = !view.req; view.shown = PAGE; renderList(); return; }
    const c = e.target.closest('[data-dom]'); if (c) { view.dom = +c.dataset.dom; view.shown = PAGE; renderList(); }
  });
  const list = $('#indlist');
  list.addEventListener('click', (e) => {
    const s = e.target.closest('[data-star]');
    if (s) { e.stopPropagation(); toggleFav(s.dataset.star); renderList(); return; }
    const o = e.target.closest('.ind-other'); if (o) { setSrc(o.dataset.src); return; }
    const tl = e.target.closest('[data-tile]');
    if (tl) { view.dom = +tl.dataset.tile; view.shown = PAGE; renderList(); $('#indroot .ind-ctl').scrollIntoView({ block: 'start' }); return; }
    if (e.target.closest('#indmore')) { view.shown += PAGE; renderList(); return; }
    const c = e.target.closest('[data-open]'); if (c) openDetail(c.dataset.open);
  });
  list.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const c = e.target.closest('[data-open]'); if (c && e.target === c) { e.preventDefault(); openDetail(c.dataset.open); }
  });
  renderList();
}
