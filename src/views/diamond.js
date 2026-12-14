/**
 * The Double Diamond page: four groups, four questions each, every box scored
 * 0 to 10 in half points. The result above the board is the spreadsheet's:
 * a grade per group, the Total, the Lowest, and Go Forward.
 */
import { $, el, esc, keepInPlace } from '../ui.js';
import { GROUPS, ROWS, CELLS, cellsOf, rowOf, scoreDiamond, GO_TOTAL, GO_LOWEST } from '../data/diamond.js';
import { state, activeCompany, touchCompany, companyById } from '../store.js';
import { stageProgress } from '../progress.js';

let nav = () => {};
let notify = () => {};
export function initDiamond(opts = {}) { notify = opts.onChange || notify; nav = opts.nav || nav; }
function onChange() { renderDdConfirm(); notify(); }

const pc = (v, dp) => (v * 100).toFixed(dp == null ? 0 : dp) + '%';
const fmt = (v) => (v % 1 ? v.toFixed(1) : String(v));
const tone = (g) => (g === 'A' || g === 'B' ? 'up' : g === 'C' || g === 'D' ? 'warn' : 'down');

/** The foot of the page. Stores nothing: the sixteen scores are the record. */
export function renderDdConfirm() {
  var w = $('#ddconfirm'); if (!w) return;
  var p = activeCompany();
  if (!p) { w.innerHTML = ''; return; }
  var sp = stageProgress(p), name = esc(p.name);
  var h = '<div class="btnrow stagebar">' +
    '<button class="btn ghost sm" id="ddback">&larr; Back to ' + name + '</button>';
  if (sp.diamond.done) h += '<button class="btn stagego" id="dddone">Done &mdash; back to ' + name + '</button>';
  h += '<span class="stagecount">' + sp.diamond.n + ' of ' + sp.diamond.of + ' scored</span></div>';
  w.innerHTML = h;
  var back = $('#ddback'); if (back) back.onclick = function () { nav('hub'); };
  var done = $('#dddone'); if (done) done.onclick = function () { nav('hub'); };
}

/**
 * One box. Whole numbers are the eleven chips; the ½ chip adds half a point to
 * whatever is selected, which is how the class sheet reaches scores like 9.5.
 * Handlers resolve the company by id at press time, never from the closure: a
 * cloud snapshot replaces company objects wholesale, and a score written to a
 * stale one is a press that looks ignored.
 */
function boxRow(cid, c, v) {
  var row = el('div', 'gbox'); row.dataset.k = c.k;
  var r = rowOf(c.r);
  row.appendChild(el('div', 'gq',
    '<div class="gr">' + esc(r.n) + '</div><div class="gqq">' + esc(c.q) + '</div>'));
  var pick = el('div', 'gpick');
  var whole = v == null ? null : Math.floor(v), half = v != null && v % 1 !== 0;
  var chips = el('div', 'gchips');
  for (var n = 0; n <= 10; n++) {
    var b = el('button', null, String(n)); b.type = 'button';
    b.setAttribute('aria-pressed', whole === n ? 'true' : 'false');
    b.setAttribute('aria-label', r.n + ' — ' + n + ' of 10');
    b.onclick = (function (nn) { return function () { set(cid, c.k, nn === 10 ? 10 : nn + (half && whole === nn ? 0.5 : 0)); }; })(n);
    chips.appendChild(b);
  }
  var hb = el('button', 'ghalf', '+&frac12;'); hb.type = 'button';
  hb.setAttribute('aria-pressed', half ? 'true' : 'false');
  hb.setAttribute('aria-label', 'Add half a point');
  hb.disabled = v == null || whole >= 10;
  hb.onclick = function () { set(cid, c.k, half ? whole : whole + 0.5); };
  pick.appendChild(chips);
  pick.appendChild(el('div', 'gends',
    '<span>0 &middot; ' + esc(c.lo) + '</span><span>10 &middot; ' + esc(c.hi) + '</span>'));
  var side = el('div', 'gside');
  side.appendChild(hb);
  side.appendChild(el('b', 'gval' + (v == null ? ' none' : ''), v == null ? '&mdash;' : fmt(v)));
  row.appendChild(pick); row.appendChild(side);
  return row;
}

function set(cid, k, v) {
  var c2 = companyById(cid); if (!c2) return;
  keepInPlace('#ddboard [data-k="' + k + '"] .gchips', function () {
    if (v == null) delete c2.g[k]; else c2.g[k] = v;
    touchCompany(cid); renderDD(); scoreD();
  });
  onChange();
}

/**
 * The class sheet, as a table: pillars across, the four questions down, then
 * Score (/40), Percent and Grade. Every box is typed straight in, 0 to 10 in
 * half points. While a box has focus only the other cells and the totals are
 * redrawn, so typing and tabbing are never interrupted.
 */
function renderGrid() {
  var w = $('#ddgrid'); if (!w) return;
  var p = activeCompany();
  if (!p) { w.innerHTML = ''; return; }
  var res = scoreDiamond(p.g), focus = document.activeElement;
  if (w.querySelector('table') && w.contains(focus)) {
    w.querySelectorAll('input[data-k]').forEach(function (i) {
      if (i !== focus) { var v = p.g[i.dataset.k]; i.value = v == null ? '' : fmt(v); }
    });
    w.querySelector('tfoot').innerHTML = gridFoot(res);
    return;
  }
  w.innerHTML = '<div class="card ddgrid"><table><thead><tr><th></th>' +
    GROUPS.map(function (g) { return '<th>' + esc(g.n) + '</th>'; }).join('') + '</tr></thead><tbody>' +
    ROWS.map(function (r) {
      return '<tr><th>' + esc(r.n) + '</th>' + GROUPS.map(function (g) {
        var k = g.k + '_' + r.k, v = p.g[k];
        return '<td><input data-k="' + k + '" inputmode="decimal" autocomplete="off" placeholder="&ndash;" aria-label="' +
          esc(g.n + ' ' + r.n + ', 0 to 10') + '" value="' + (v == null ? '' : fmt(v)) + '"></td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody><tfoot>' + gridFoot(res) + '</tfoot></table></div>';
  var cid = p.id;
  w.querySelectorAll('input[data-k]').forEach(function (i) {
    i.addEventListener('change', function () {
      var t = i.value.trim(), v = null;
      if (t !== '') {
        v = Number(t.replace(',', '.'));
        if (!isFinite(v)) { var o = (companyById(cid) || {}).g || {}; i.value = o[i.dataset.k] == null ? '' : fmt(o[i.dataset.k]); return; }
        v = Math.max(0, Math.min(10, Math.round(v * 2) / 2));
      }
      i.value = v == null ? '' : fmt(v);
      set(cid, i.dataset.k, v);
    });
    i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } });
  });
}

function gridFoot(res) {
  var g = res.groups;
  return '<tr class="gsum"><th>Score (/40)</th>' + g.map(function (x) { return '<td>' + (x.done ? fmt(x.sum) : '&ndash;') + '</td>'; }).join('') + '</tr>' +
    '<tr><th>Percent</th>' + g.map(function (x) { return '<td>' + (x.done ? pc(x.pct, 1) : '&ndash;') + '</td>'; }).join('') + '</tr>' +
    '<tr class="ggrade"><th>Grade</th>' + g.map(function (x) { return '<td class="' + (x.done ? tone(x.grade) : '') + '">' + (x.done ? x.grade : '&ndash;') + '</td>'; }).join('') + '</tr>';
}

function renderDD() {
  renderGrid();
  var w = $('#ddboard'); w.innerHTML = '';
  var p = activeCompany(), cid = p && p.id;
  if (!p) { w.innerHTML = '<div class="note"><b>No company selected.</b> Add one from Companies, then score it here.</div>'; return; }
  var res = scoreDiamond(p.g);
  GROUPS.forEach(function (g, i) {
    var gr = res.groups[i];
    var box = el('div', 'critwrap gwrap');
    box.appendChild(el('div', 'crithead',
      '<span class="dm"></span><b>' + esc(g.n) + '</b>' +
      '<span class="tiny" style="flex:1 1 100%;order:9">' + esc(g.d) + '</span>' +
      '<span class="sc ' + (gr.done ? tone(gr.grade) : '') + '">' +
        (gr.done ? fmt(gr.sum) + '<small>/40 &middot; ' + pc(gr.pct, 1) + ' &middot; ' + gr.grade + '</small>'
                 : gr.scored + '<small>/4 scored</small>') + '</span>'));
    cellsOf(g.k).forEach(function (c) { box.appendChild(boxRow(cid, c, p.g[c.k])); });
    w.appendChild(box);
  });
}

/** The result card, shared with the report. `res` must be complete. */
export function ddResultHtml(res, name) {
  var go = res.go;
  return '<div class="card ddres">' +
    '<div class="ddgo ' + (go ? 'yes' : 'no') + '">' +
      '<div class="kicker" style="margin-bottom:4px">' + esc(name) + ' &middot; go forward?</div>' +
      '<b>' + (go ? 'YES' : 'NO') + '</b>' +
      '<p>' + (go
        ? 'Total is at least ' + pc(GO_TOTAL) + ' and no pillar is below ' + pc(GO_LOWEST) + '.'
        : (res.total < GO_TOTAL ? 'Total is below ' + pc(GO_TOTAL) + '. ' : '') +
          (res.lowest < GO_LOWEST ? esc(res.lowestGroup) + ' is below ' + pc(GO_LOWEST) + '.' : '')) + '</p>' +
      '<div class="ddtl"><span><b>' + pc(res.total, 2) + '</b>Total</span>' +
      '<span><b>' + pc(res.lowest, 2) + '</b>Lowest &middot; ' + esc(res.lowestGroup) + '</span></div>' +
    '</div>' +
    '<div class="ddgroups">' + res.groups.map(function (g) {
      return '<div class="ddg"><span class="ddgl ' + tone(g.grade) + '">' + g.grade + '</span>' +
        '<span class="ddgn"><b>' + esc(g.n) + '</b><span>' + fmt(g.sum) + ' / 40 &middot; ' + pc(g.pct, 2) + '</span></span>' +
        '<span class="track"><span class="tf" style="width:' + (g.pct * 100) + '%"></span></span></div>';
    }).join('') + '</div></div>';
}

function scoreD() {
  var out = $('#dres'), p = activeCompany();
  if (!p) { out.innerHTML = ''; return; }
  var res = scoreDiamond(p.g);
  if (!res.complete) {
    out.innerHTML = '<div class="note"><b>' + (res.of - res.n) + ' of 16 boxes still unscored.</b> ' +
      'Go Forward appears when all sixteen are in. Each pillar gets its grade as soon as its four boxes are scored.</div>';
    return;
  }
  // The weakest boxes, so a NO (or a narrow YES) says where to look.
  var low = [];
  GROUPS.forEach(function (g) { cellsOf(g.k).forEach(function (c) { if (p.g[c.k] <= 6) low.push({ c: c, g: g, v: p.g[c.k] }); }); });
  low.sort(function (a, b) { return a.v - b.v; });
  var lowHtml = low.length
    ? '<div class="sectitle">Lowest boxes</div><div class="gauges">' + low.slice(0, 4).map(function (x) {
        return '<div class="gauge"><div class="gh"><span class="gn">' + esc(x.g.n) + ' &middot; ' + esc(rowOf(x.c.r).n) + '</span>' +
          '<span class="gv">' + fmt(x.v) + ' / 10</span></div>' +
          '<div class="track"><div class="tf" style="width:' + (x.v * 10) + '%;background:' + (x.v <= 3 ? 'var(--down)' : 'var(--warn)') + '"></div></div>' +
          '<div class="gd">' + esc(x.c.q) + '</div></div>';
      }).join('') + '</div>'
    : '';
  out.innerHTML = ddResultHtml(res, p.name) + lowHtml;
}

export { renderDD, scoreD, ROWS };
