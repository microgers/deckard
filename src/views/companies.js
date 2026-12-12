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
  const pf = $('#pfco'); if (pf) renderCompanyList(pf, { compact: true });
}

/** Every saved company as cards, into `root`. `compact` drops the count line's New button
 *  in favour of the caller's own heading. */
export function renderCompanyList(root, opts = {}) {
  if (!root) return;
  const ids = Object.keys(state.companies)
    .sort((a, b) => (state.companies[b].created || 0) - (state.companies[a].created || 0));
  const ready = ids.filter((id) => stageProgress(state.companies[id]).next === 'report').length;
  let h = '<div class="co-head"><p class="tiny">' + ids.length + (ids.length === 1 ? ' company' : ' companies') +
    (ready ? ' &middot; ' + ready + ' with a finished report' : '') + '</p>' +
    '<button class="btn' + (opts.compact ? ' ghost sm' : '') + '" data-act="new">+ New company</button></div>';
  if (!ids.length) h += '<div class="empty">No companies yet. Add the first one to start rating it.<div class="co-emptyart">' + art('shop') + '</div></div>';
  h += '<div class="co-grid">' + ids.map((id) => {
    const p = state.companies[id], mm = projMetrics(p), sp = stageProgress(p);
    const irrCls = mm.irr == null ? '' : mm.irr < 0 ? ' down' : mm.irr < 0.15 ? ' warn' : ' up';
    const done = sp.next === 'report';
    return '<article class="co-card' + (id === state.active ? ' active' : '') + '" data-id="' + esc(id) + '">' +
      '<button class="co-main" data-act="open" aria-label="Open ' + esc(p.name) + '">' +
        '<span class="co-name">' + esc(p.name) + (id === SEED_ID ? '<em>Example</em>' : '') + '</span>' +
        '<span class="co-nums">' +
          '<span><b class="' + (mm.dd ? (mm.dd.go ? 'up' : 'down') : '') + '">' + (mm.dd ? (mm.dd.go ? 'YES' : 'NO') : '—') + '</b>Go forward</span>' +
          '<span><b>' + (mm.dd ? Math.round(mm.dd.total * 100) + '%' : '—') + '</b>Diamond</span>' +
          '<span><b>' + (mm.sc ? Math.round(mm.sc.pct * 100) + '%' : '—') + '</b>Scorecard</span>' +
          '<span><b class="' + irrCls.trim() + '">' + (mm.irr != null ? pct(mm.irr, 0) : '—') + '</b>Return</span>' +
        '</span>' +
        '<span class="co-prog"><span class="co-l">Scorecard</span>' + bar(sp.scorecard.n, sp.scorecard.of, sp.scorecard.done) + '</span>' +
        '<span class="co-prog"><span class="co-l">Diamond</span>' + bar(sp.diamond.n, sp.diamond.of, sp.diamond.done) + '</span>' +
        '<span class="co-prog"><span class="co-l">Deal model</span>' + bar(sp.model.n, sp.model.of, sp.model.done) + '</span>' +
      '</button>' +
      '<div class="co-acts">' +
        '<button class="btn sm" data-act="open">Open</button>' +
        (done ? '<button class="btn ghost sm" data-act="report">Report</button>' : '') +
        '<span class="co-sp"></span>' +
        '<button class="lnk" data-act="ren">Rename</button>' +
        '<button class="lnk" data-act="dup">Duplicate</button>' +
        '<button class="lnk danger" data-act="del">Delete</button>' +
      '</div></article>';
  }).join('') + '</div>';
  root.innerHTML = h;

  $('[data-act="new"]', root).onclick = () => $('#newproj').click();
  // Rename, Duplicate and Delete are the rail's own dialogs, which act on the
  // selected company: select this card's company, then hand over to them.
  const RAIL = { ren: '#renproj', dup: '#dupproj', del: '#delproj' };
  Array.prototype.forEach.call(root.querySelectorAll('.co-card [data-act]'), (b) => {
    b.onclick = () => {
      const id = b.closest('.co-card').dataset.id, act = b.dataset.act;
      if (act === 'open') open(id);
      else if (act === 'report') open(id, 'report');
      else { select(id); const t = $(RAIL[act]); if (t) t.click(); }
    };
  });
}
