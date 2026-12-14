/**
 * The Double Diamond page: four groups, four questions each, every box scored
 * 0 to 10 in half points. The result above the board is the spreadsheet's:
 * a grade per group, the Total, the Lowest, and Go Forward.
 */
import { $, el, esc, keepInPlace } from '../ui.js';
import { GROUPS, ROWS, CELLS, cellsOf, rowOf, scoreDiamond, GO_TOTAL, GO_LOWEST } from '../data/diamond.js';
import { state, activeCompany, touchCompany, companyById } from '../store.js';
import { stageProgress } from '../progress.js';
import { openModal, closeModal } from '../modal.js';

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
  if (v == null) delete c2.g[k]; else c2.g[k] = v;
  touchCompany(cid); renderDD(); scoreD();
  onChange();
}

/* ── the scoring pop-up ───────────────────────────────────────────────── */
var KEYS = [];
ROWS.forEach(function (r) { GROUPS.forEach(function (g) { KEYS.push(g.k + '_' + r.k); }); });
var cellBy = {}; CELLS.forEach(function (c) { cellBy[c.k] = c; });
var openKey = null, openCid = null;

function allFilled(g) { return KEYS.every(function (k) { return g[k] != null; }); }

function openBox(cid, k) {
  openKey = k; openCid = cid;
  var c = cellBy[k], grp = GROUPS.find(function (x) { return x.k === c.g; }), row = rowOf(c.r);
  openModal(grp.n + ' \u00b7 ' + row.n,
    '<p class="ddx-q">' + esc(c.ask || c.q) + '</p>' +
    '<div class="scx-ends"><div><b>0</b>' + esc(c.zero || c.lo) + '</div><div><b>10</b>' + esc(c.ten || c.hi) + '</div></div>' +
    '<div class="ddx-pick" id="ddxpick"></div>' +
    '<div class="ddx-half"><span>In between two numbers?</span><button type="button" class="ddx-hb" id="ddxhalf">+ &frac12;</button></div>',
    '<button class="lnk" id="ddxclear">Clear</button><button class="btn sm" id="ddxnext">Next box</button>');
  paintBox();
  $('#ddxhalf').onclick = function () {
    var p = companyById(openCid), v = p && p.g[openKey]; if (v == null || v >= 10) return;
    set(openCid, openKey, v % 1 ? Math.floor(v) : v + 0.5); paintBox();
  };
  $('#ddxclear').onclick = function () { set(openCid, openKey, null); paintBox(); };
  $('#ddxnext').onclick = function () {
    var p = companyById(openCid); if (!p) return;
    if (allFilled(p.g)) { closeModal(); finish(); return; }
    var i = KEYS.indexOf(openKey);
    var nk = KEYS.slice(i + 1).concat(KEYS.slice(0, i)).find(function (x) { return p.g[x] == null; });
    if (nk) openBox(openCid, nk);
  };
}

function paintBox() {
  var w = $('#ddxpick'); if (!w) return;
  var p = companyById(openCid), v = p ? p.g[openKey] : null;
  var whole = v == null ? null : Math.floor(v), half = v != null && v % 1 !== 0;
  w.innerHTML = '';
  for (var n = 0; n <= 10; n++) {
    var b = el('button', whole === n ? 'on' : null, String(n)); b.type = 'button';
    b.setAttribute('aria-pressed', whole === n ? 'true' : 'false');
    b.onclick = (function (nn) { return function () { set(openCid, openKey, nn); paintBox(); }; })(n);
    w.appendChild(b);
  }
  var hb = $('#ddxhalf'); hb.classList.toggle('on', half); hb.disabled = v == null || v >= 10;
  var nx = $('#ddxnext'), done = p && allFilled(p.g);
  if (done !== nx.classList.contains('done')) { nx.classList.toggle('done', !!done); nx.textContent = done ? 'Done' : 'Next box'; }
}

/** Every box is in: flash the table, then bring the answer up. */
function finish() {
  var cells = document.querySelectorAll('#ddgrid td.c');
  cells.forEach(function (td, i) { td.style.animationDelay = (i * 35) + 'ms'; td.classList.remove('flash'); void td.offsetWidth; td.classList.add('flash'); });
  setTimeout(function () {
    var r = $('#dres .ddgo2'); if (!r) return;
    r.classList.remove('reveal'); void r.offsetWidth; r.classList.add('reveal');
    r.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, cells.length * 35 + 250);
}

/**
 * The class sheet, as a table: pillars across, the four questions down, then
 * Score (/40), Percent and Grade. Every box is typed straight in, 0 to 10 in
 * half points. While a box has focus only the other cells and the totals are
 * redrawn, so typing and tabbing are never interrupted.
 */
/**
 * The class sheet, as a table: pillars across, the four questions down, then
 * Score (/40), Percent and Grade. Tapping a box opens the scoring pop-up.
 */
function renderGrid() {
  var w = $('#ddgrid'); if (!w) return;
  var p = activeCompany();
  if (!p) { w.innerHTML = '<div class="note"><b>No company selected.</b> Add one from Companies, then score it here.</div>'; return; }
  var res = scoreDiamond(p.g), cid = p.id;
  w.innerHTML = '<div class="ddt"><table><colgroup><col class="lab">' + GROUPS.map(function () { return '<col>'; }).join('') +
    '</colgroup><thead><tr><th></th>' +
    GROUPS.map(function (g) { return '<th>' + esc(g.n) + '</th>'; }).join('') + '</tr></thead><tbody>' +
    ROWS.map(function (r) {
      return '<tr><th>' + esc(r.n) + '</th>' + GROUPS.map(function (g) {
        var k = g.k + '_' + r.k, v = p.g[k];
        return '<td class="c' + (v == null ? ' e' : '') + '"><button type="button" data-k="' + k + '" aria-label="' +
          esc(g.n + ' ' + r.n + (v == null ? ', not scored' : ', ' + fmt(v) + ' of 10')) + '">' + (v == null ? '+' : fmt(v)) + '</button></td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody><tfoot>' + gridFoot(res) + '</tfoot></table></div>';
  w.querySelectorAll('button[data-k]').forEach(function (b) { b.onclick = function () { openBox(cid, b.dataset.k); }; });
}

function gridFoot(res) {
  var g = res.groups;
  return '<tr class="gsum"><th>Score /40</th>' + g.map(function (x) { return '<td>' + (x.done ? fmt(x.sum) : '&ndash;') + '</td>'; }).join('') + '</tr>' +
    '<tr><th>Percent</th>' + g.map(function (x) { return '<td>' + (x.done ? pc(x.pct, 1) : '&ndash;') + '</td>'; }).join('') + '</tr>' +
    '<tr class="ggrade"><th>Grade</th>' + g.map(function (x) { return '<td class="' + (x.done ? tone(x.grade) : '') + '">' + (x.done ? x.grade : '&ndash;') + '</td>'; }).join('') + '</tr>';
}

function renderDD() {
  renderGrid();
  var w = $('#ddboard'); if (w) w.innerHTML = '';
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
  if (!out) return;
  if (!p) { out.innerHTML = ''; return; }
  var res = scoreDiamond(p.g);
  out.innerHTML = res.complete
    ? '<div class="ddgo2 ddsum">' +
        '<div><span>Total</span><b>' + pc(res.total, 2) + '</b></div>' +
        '<div><span>Lowest</span><b>' + pc(res.lowest, 2) + '</b></div>' +
        '<div><span>Go Forward</span><b class="' + (res.go ? 'up' : 'down') + '">' + (res.go ? 'YES' : 'NO') + '</b></div>' +
      '</div>'
    : '<div class="ddgo2"><b>' + res.n + ' of 16</b><span>Go Forward appears when every box is scored.</span></div>';
}

export { renderDD, scoreD, ROWS };
