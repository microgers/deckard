/**
 * Every company the user has looked into, on one page: what they scored it, what
 * return they modelled, and how far through each tool they are. The rail shows
 * the same companies in a narrow column; this is the full-width history, and it
 * is where "All companies" leads.
 */
import { art } from '../art.js';
import { $, esc, pct } from '../ui.js';
import { state, SEED_ID } from '../store.js';
import { projMetrics } from './metrics.js';
import { stageProgress } from '../progress.js';

let open = () => {};
let select = () => {};
export function initCompanies(opts = {}) { open = opts.open || open; select = opts.select || select; }

const bar = (n, of, done) => {
  const w = Math.round(Math.min(1, done ? 1 : n / of) * 100);
  return '<span class="co-bar"><i style="width:' + w + '%"></i></span><span class="co-n">' + (done ? 'Done' : n + ' / ' + of) + '</span>';
};

/** The My Companies page, and the same list on the profile when it is drawn. */
export function renderCompanies() {
  renderCompanyList($('#coroot'));
  const add = $('#cladd'); if (add) add.onclick = () => { const n = $('#newproj'); if (n) n.click(); };
  const pf = $('#pfco'); if (pf) renderCompanyList(pf, { compact: true });
}

/** Every saved company as cards, into `root`. `compact` drops the count line's New button
 *  in favour of the caller's own heading. */
export function renderCompanyList(root, opts = {}) {
  if (!root) return;
  const ids = Object.keys(state.companies)
    .sort((a, b) => (state.companies[b].updated || state.companies[b].created || 0) - (state.companies[a].updated || state.companies[a].created || 0));
  if (!ids.length) {
    root.innerHTML = '<div class="empty">No companies yet. Add the first one to start screening it.<div class="co-emptyart">' + art('shop') + '</div></div>';
    return;
  }
  root.innerHTML = '<div class="cl-list">' + ids.map((id) => {
    const p = state.companies[id], sp = stageProgress(p), mm = projMetrics(p);
    const sc = sp.scorecard, dd = sp.diamond, md = sp.model;
    const failed = dd.done && mm.dd && !mm.dd.go;
    const status = failed ? 'Didn&rsquo;t pass screening'
      : !(sc.done && dd.done) ? 'Screening'
      : !md.done ? 'Pricing' : 'Report ready';
    const steps = (sc.done ? 1 : 0) + (dd.done ? 1 : 0) + (md.done ? 1 : 0);
    const frac = (Math.min(1, sc.n / sc.of) + Math.min(1, dd.n / dd.of) + (md.done ? 1 : Math.min(1, md.n / md.of))) / 3;
    const sub = [p.industry ? esc(p.industry) : '', status, steps + ' of 3 steps'].filter(Boolean).join(' &middot; ');
    const started = sc.n || dd.n || md.n || md.done;
    const btn = steps === 3 ? 'Open' : started ? 'Resume' : 'Start';
    return '<div class="cl-row' + (id === state.active ? ' active' : '') + '" data-id="' + esc(id) + '">' +
      '<button class="cl-main" data-act="open" aria-label="Open ' + esc(p.name) + '">' +
        '<b>' + esc(p.name) + (id === SEED_ID ? '<em>Example</em>' : '') + '</b><small>' + sub + '</small>' +
        '<span class="cp-bar"><i style="width:' + Math.round(frac * 100) + '%"></i></span>' +
      '</button>' +
      '<button class="btn sm' + (steps === 3 ? ' ghost' : '') + '" data-act="open">' + btn + '</button>' +
    '</div>';
  }).join('') + '</div>';
  Array.prototype.forEach.call(root.querySelectorAll('[data-act="open"]'), (b) => {
    b.onclick = () => open(b.closest('.cl-row').dataset.id);
  });
}
