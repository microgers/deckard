/**
 * Company hub — the per-company home of the audit funnel.
 *
 * The funnel is Diamond → Model → Report, and this page is where you stand
 * between its stages: what is done, what is half done, and one button back
 * into whichever is next. Creating a company lands here, and tapping a saved
 * company in the rail opens here; the report is now something you reach FROM
 * the hub rather than the thing a company IS.
 *
 * The Operator assessment is deliberately NOT a stage. It scores the user, not
 * the company, and one score is shared across every company — asking for it per
 * company would be asking the same question over and over. It appears once, as
 * a prompt, and only while it has never been taken.
 *
 * There is also deliberately NO headline IRR here, unlike the report. The IRR is
 * an output of the deal model, and this page exists precisely for companies
 * whose model has not been touched: a confident 62.6% above a stage row reading
 * "not started" would be the model's own defaults masquerading as a finding.
 *
 * Shaped like report.js: module-level nav, rebuild #hubroot wholesale, rebind by
 * id afterwards. The counts come from progress.js and are never recomputed here.
 */
import { $, esc, pct } from '../ui.js';
import { state, activeCompany } from '../store.js';
import { stageProgress } from '../progress.js';
import { projMetrics } from './metrics.js';

let nav = () => {};
export function initHub(opts = {}) { nav = opts.nav || nav; }

/* The sketch's [x] / [~] / [ ]. A filled check for done, a half-ring for work in
   progress, an empty ring for untouched — colour alone would not survive a
   greyscale screenshot or a colour-blind reader. */
const MARK = {
  done: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" fill="currentColor" opacity=".16" stroke="none"/><path d="M7.5 12.4l3.1 3.1 5.9-6.6"/></svg>',
  part: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none"/></svg>',
  none: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="3 3"><circle cx="12" cy="12" r="9"/></svg>'
};
const CHEV = '<span class="gc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 5l7 7-7 7"/></svg></span>';

function stageRow(id, mark, title, sub, val, valColor) {
  // .gaterow is reused by class: it is already a ~82px flex row, so the 44px
  // mobile touch floor is met without a new rule. .gv must stay INSIDE it, or it
  // picks up the unrelated 13px gauge .gv.
  return '<button class="gaterow hubstage" id="' + id + '">' +
    '<span class="gi" style="color:' + valColor + '">' + mark + '</span>' +
    '<span class="gt"><b>' + title + '</b><span>' + sub + '</span></span>' +
    '<span class="gv" style="color:' + valColor + '">' + val + '</span>' + CHEV +
    '</button>';
}

export function renderHub() {
  var root = $('#hubroot'); if (!root) return;
  var p = activeCompany();

  // prefs.panel === 'hub' survives a reload and a cross-device profile merge, so
  // this panel can be the first thing rendered on a device with no companies.
  // Guarded exactly as report.js is: an empty state, never a throw.
  if (!p) {
    root.innerHTML = '<div class="hero"><h1 class="big">No company selected</h1>' +
      '<p class="lede">Pick one from Saved companies, or add a new target.</p></div>';
    return;
  }

  var sp = stageProgress(p);
  var updated = p.updated
    ? new Date(p.updated).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : '';

  var mm = projMetrics(p);
  var sc = sp.scorecard, dd = sp.diamond, md = sp.model;
  var failed = dd.done && mm.dd && !mm.dd.go;
  var phase1Done = sc.done && dd.done;
  var status = failed ? "Didn&rsquo;t pass screening"
    : !phase1Done ? 'Screening &middot; Phase 1 of 2'
    : !md.done ? 'Pricing &middot; Phase 2 of 2' : 'Report ready';
  var meta = [p.industry, p.place, p.source ? (p.source === 'Other' ? (p.sourceNote ? 'Source: ' + p.sourceNote : 'Other source') : p.source === 'Proprietary' ? 'Proprietary search' : 'From a broker') : '',
    p.created ? 'Added ' + new Date(p.created).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '']
    .filter(Boolean).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');

  var h = '<div class="cp-head">' +
    '<div class="cp-top"><button class="btn ghost sm" id="hubback">&lsaquo; Companies</button>' +
    '</div>' +
    '<div class="kicker" style="margin-top:22px">Company</div>' +
    '<h1 class="big hubname">' + esc(p.name) + '</h1>' +
    (meta ? '<div class="cp-meta">' + meta + '</div>' : '') +
    '<div class="cp-status"><i class="' + (failed ? 'dn' : phase1Done && md.done ? 'up' : 'on') + '"></i>' + status + '</div></div>';

  // One row: name, what's done, a progress bar; on the right the result and a button.
  function row(id, title, sub, frac, val, valLab, valCls, btn, primary, dim) {
    return '<div class="cp-row' + (dim ? ' dim' : '') + '">' +
      '<div class="cp-t"><b>' + title + '</b><small>' + sub + '</small>' +
        (frac == null ? '' : '<span class="cp-bar"><i style="width:' + Math.round(frac * 100) + '%"></i></span>') + '</div>' +
      '<div class="cp-r">' + (val ? '<span class="cp-v ' + (valCls || '') + '">' + val + '<small>' + valLab + '</small></span>' : '') +
        '<button class="btn sm' + (primary ? '' : ' ghost') + '" id="' + id + '">' + btn + '</button></div></div>';
  }
  var btnFor = function (st, done) { return done ? 'Edit' : st.n ? 'Resume' : 'Start'; };
  var nextId = sp.next;

  h += '<div class="cp-phase"><div class="cp-ph"><span>Phase 1</span><b>Screen</b><em>' + ((sc.done ? 1 : 0) + (dd.done ? 1 : 0)) + ' of 2 done</em></div>';
  h += row('hubsc', 'Industry Scorecard',
    sc.done ? 'Done &middot; ' + mm.sc.total + ' of 80' : sc.n ? sc.n + ' of 16 scored' : '16 quick checks',
    sc.n / sc.of, sc.done ? Math.round(mm.sc.pct * 100) + '%' : sc.n ? sc.n + '/16' : '', sc.done ? 'Score' : 'In progress', sc.done ? 'up' : '',
    btnFor(sc, sc.done), nextId === 'sc');
  h += row('hubdd', 'Double Diamond',
    dd.done ? 'Total ' + (mm.dd.total * 100).toFixed(1) + '% &middot; Lowest ' + (mm.dd.lowest * 100).toFixed(0) + '%' : dd.n ? dd.n + ' of 16 scored' : '16 boxes, 0 to 10',
    dd.n / dd.of, dd.done ? (mm.dd.go ? 'YES' : 'NO') : dd.n ? dd.n + '/16' : '', dd.done ? 'Go Forward' : 'In progress', dd.done ? (mm.dd.go ? 'up' : 'dn') : '',
    btnFor(dd, dd.done), nextId === 'dd');
  h += '</div>';

  h += '<div class="cp-phase"><div class="cp-ph"><span>Phase 2</span><b>Value</b><em>' + ((md.done ? 1 : 0)) + ' of 1 done</em></div>';
  if (failed) h += '<div class="phasewarn" role="note"><b>This company didn&rsquo;t pass screening.</b> Go Forward is NO. You can still price it, but the Double Diamond says don&rsquo;t pursue it.</div>';
  else if (!phase1Done) h += '<p class="cp-hint">Finish Phase 1 first to know if this company is worth pricing.</p>';
  var dimP2 = !phase1Done && !failed;
  h += row('hubirr', 'Price the deal',
    md.done ? 'Reviewed and confirmed' : md.n ? md.n + ' of ' + md.of + ' reviewed' : 'Not started',
    md.done ? 1 : md.n / md.of, md.n || md.done ? (mm.irr != null ? pct(mm.irr, 0) : '&mdash;') : '', 'Return', mm.irr != null && mm.irr < 0 ? 'dn' : 'up',
    failed && !md.n ? 'Start anyway' : btnFor(md, md.done), nextId === 'irr', dimP2);
  var anyWork = sc.n || dd.n || md.n || md.done;
  h += row('hubreport', 'Report',
    dd.done && md.done ? 'Everything in one place' : anyWork ? 'Shows what you have so far' : 'Nothing yet',
    null, '', '', '', 'Open', nextId === 'report', !anyWork);
  h += '</div>';

  h += '<div class="cp-acts"><button class="lnk" id="hubren">Rename</button><button class="lnk" id="hubdup">Duplicate</button><button class="lnk danger" id="hubdel">Delete</button></div>';
  root.innerHTML = h;

  var back = $('#hubback'); if (back) back.onclick = function () { nav('companies'); };
  [['#hubren', '#renproj'], ['#hubdup', '#dupproj'], ['#hubdel', '#delproj']].forEach(function (x) {
    var b = $(x[0]); if (b) b.onclick = function () { var t = $(x[1]); if (t) t.click(); };
  });
  var dd = $('#hubdd'); if (dd) dd.onclick = function () { nav('dd'); };
  var scb = $('#hubsc'); if (scb) scb.onclick = function () { nav('sc'); };
  var irr = $('#hubirr'); if (irr) irr.onclick = function () { nav('irr'); };
  var rp = $('#hubreport'); if (rp) rp.onclick = function () { nav('report'); };
  // Read stageProgress again at click time, not from the closure: the rail can
  // make another company active while this panel is still on screen.
  var nx = $('#hubnext'); if (nx) nx.onclick = function () {
    var c = activeCompany(); if (c) nav(stageProgress(c).next);
  };
  var as = $('#hubassess'); if (as) as.onclick = function () { nav('assess'); };
}
