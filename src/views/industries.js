/**
 * Industries: a research shelf of 538 recurring services that something or
 * someone has to keep buying (the Service Register). Search and filter them,
 * open one to read why it exists and where the gap is, and star the ones worth
 * a closer look. Stars and notes live in prefs, so they sync with the account.
 * The register is loaded on first visit, in its own file, to keep the app small.
 */
import { $, $$, esc } from '../ui.js';
import { state, saveLocal, queueProfilePush } from '../store.js';
import { openModal } from '../modal.js';

let REG = null, loading = null;
const view = { q: '', dom: -1, req: false, fav: false, shown: 30 };
const PAGE = 30;

const slug = (r) => (r.d + '-' + r.n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
const favs = () => (state.prefs.favInd = Array.isArray(state.prefs.favInd) ? state.prefs.favInd : []);
const notes = () => (state.prefs.indNotes = state.prefs.indNotes && typeof state.prefs.indNotes === 'object' ? state.prefs.indNotes : {});
const isFav = (id) => favs().includes(id);
const save = () => { saveLocal(); queueProfilePush(); };
const short = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t);
const cap = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

function load() {
  if (REG) return Promise.resolve(REG);
  if (!loading) {
    loading = import('../data/register.json').then((m) => {
      const d = m.default || m;
      REG = { doms: d.doms, rows: d.rows.map((r) => ({ ...r, id: slug(r), hay: [r.n, r.s, r.i, r.w, r.f, r.u, r.m].join(' ').toLowerCase() })) };
      return REG;
    });
  }
  return loading;
}

function toggleFav(id) {
  const f = favs(), k = f.indexOf(id);
  if (k >= 0) f.splice(k, 1); else f.push(id);
  save();
}

function matches() {
  const q = view.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return REG.rows.filter((r) =>
    (view.dom < 0 || r.d === view.dom) && (!view.req || r.r) && (!view.fav || isFav(r.id)) &&
    q.every((w) => r.hay.includes(w)));
}

const star = (id) => '<button class="ind-star" data-star="' + id + '" aria-pressed="' + isFav(id) + '" aria-label="' +
  (isFav(id) ? 'Remove from favorites' : 'Add to favorites') + '"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">' +
  '<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.6l6.1-.8Z"/></svg></button>';

function card(r) {
  return '<article class="ind" data-open="' + r.id + '" tabindex="0">' +
    '<div class="ind-top"><span class="ind-dom d' + r.d + '">' + esc(REG.doms[r.d]) + '</span>' + star(r.id) + '</div>' +
    '<h3>' + esc(r.n) + '</h3>' +
    '<div class="ind-tags">' + (r.r ? '<span class="ind-req">Required</span>' : '') +
      '<span class="ind-sys">' + esc(r.s) + '</span></div>' +
    '<p class="ind-gap"><b>The gap</b>' + esc(short(cap(r.u), 150)) + '</p>' +
    (notes()[r.id] ? '<p class="ind-mynote">Your note: ' + esc(short(notes()[r.id], 70)) + '</p>' : '') +
  '</article>';
}

function renderList() {
  const out = $('#indlist'); if (!out || !REG) return;
  const m = matches();
  $('#indcount').textContent = m.length === REG.rows.length ? m.length + ' services' : m.length + ' of ' + REG.rows.length;
  $$('#indchips [data-dom]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.dom === view.dom)));
  $('#indreq').setAttribute('aria-pressed', String(view.req));
  $('#indfav').setAttribute('aria-pressed', String(view.fav));
  $('#indfavn').textContent = favs().length;
  if (!m.length) {
    out.innerHTML = '<div class="ind-empty">' + (view.fav && !favs().length
      ? '<b>No favorites yet.</b>Tap the star on any service to save it here.'
      : '<b>Nothing matches.</b>Try fewer words, or clear a filter.') + '</div>';
    return;
  }
  out.innerHTML = '<div class="ind-grid">' + m.slice(0, view.shown).map(card).join('') + '</div>' +
    (m.length > view.shown ? '<div class="ind-more"><button class="btn ghost" id="indmore">Show more (' + (m.length - view.shown) + ' left)</button></div>' : '');
  const more = $('#indmore'); if (more) more.onclick = () => { view.shown += PAGE; renderList(); };
}

function openDetail(id) {
  const r = REG.rows.find((x) => x.id === id); if (!r) return;
  const row = (h, t, cls) => '<div class="indd-row' + (cls ? ' ' + cls : '') + '"><h4>' + h + '</h4><p>' + esc(cap(t)) + '</p></div>';
  const body =
    '<div class="indd">' +
      '<div class="indd-k">' + esc(REG.doms[r.d]) + ' &middot; ' + esc(r.s) + '</div>' +
      '<h2>' + esc(r.n) + '</h2>' +
      '<div class="ind-tags">' + (r.r ? '<span class="ind-req">Required by a code or standard</span>' : '<span class="ind-sys">Forced by warranty, insurer or physics</span>') + '</div>' +
      row('How often', r.i) +
      row('What forces it', r.w) +
      row('What goes wrong without it', r.f) +
      row('The gap: what nobody has built', r.u, 'gap') +
      row('Who does it today', r.m) +
      '<label class="indd-note"><span>Your notes</span><textarea id="indnote" rows="3" placeholder="What you learned, who to call, how it fits your buy box...">' + esc(notes()[r.id] || '') + '</textarea></label>' +
      '<p class="indd-fine">Some lines end in &hellip; because the source register shortens them.</p>' +
    '</div>';
  const foot = '<button class="btn ' + (isFav(r.id) ? 'ghost' : '') + '" id="inddfav">' + (isFav(r.id) ? '&#9733; In favorites' : '&#9734; Add to favorites') + '</button>' +
    '<button class="btn ghost sm" data-close>Close</button>';
  openModal('Industry', body, foot);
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

export function renderIndustries() {
  const root = $('#indroot'); if (!root) return;
  if (!REG) {
    root.innerHTML = '<div class="ind-empty"><b>Loading the register&hellip;</b></div>';
    load().then(renderIndustries).catch(() => { root.innerHTML = '<div class="ind-empty"><b>Could not load the register.</b>Check your connection and try again.</div>'; });
    return;
  }
  const req = REG.rows.filter((r) => r.r).length;
  root.innerHTML =
    '<div class="ind-stats"><span><b>' + REG.rows.length + '</b>recurring services</span><span><b>' + req + '</b>required by a code or standard</span>' +
      '<span><b>' + new Set(REG.rows.map((r) => r.s)).size + '</b>systems, in ' + REG.doms.length + ' areas</span></div>' +
    '<div class="ind-ctl">' +
      '<div class="ind-search"><input id="indq" type="search" placeholder="Search: septic, backflow, elevator, OSHA..." autocomplete="off" value="' + esc(view.q) + '">' +
        '<span id="indcount"></span></div>' +
      '<div class="ind-chips" id="indchips">' +
        '<button class="ind-chip fav" id="indfav" aria-pressed="false">&#9733; Favorites <i id="indfavn"></i></button>' +
        '<button class="ind-chip req" id="indreq" aria-pressed="false">Required only</button>' +
        '<span class="ind-sep"></span>' +
        '<button class="ind-chip" data-dom="-1">All areas</button>' +
        REG.doms.map((d, k) => '<button class="ind-chip" data-dom="' + k + '">' + esc(d) + '</button>').join('') +
      '</div>' +
    '</div>' +
    '<div id="indlist"></div>';
  let t = 0;
  $('#indq').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { view.q = e.target.value; view.shown = PAGE; renderList(); }, 120); });
  $$('#indchips [data-dom]').forEach((b) => (b.onclick = () => { view.dom = +b.dataset.dom; view.shown = PAGE; renderList(); }));
  $('#indreq').onclick = () => { view.req = !view.req; view.shown = PAGE; renderList(); };
  $('#indfav').onclick = () => { view.fav = !view.fav; view.shown = PAGE; renderList(); };
  const list = $('#indlist');
  list.addEventListener('click', (e) => {
    const s = e.target.closest('[data-star]');
    if (s) { e.stopPropagation(); toggleFav(s.dataset.star); renderList(); return; }
    const c = e.target.closest('[data-open]'); if (c) openDetail(c.dataset.open);
  });
  list.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const c = e.target.closest('[data-open]'); if (c && e.target === c) { e.preventDefault(); openDetail(c.dataset.open); }
  });
  renderList();
}

