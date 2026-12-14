/**
 * The Industry Scorecard page: sixteen criteria scored 1 to 5, with the course
 * sheet's own question beside each one, a Total out of 80 and a Score percent.
 */
import { $, el, esc, keepInPlace } from '../ui.js';
import { SC, scoreCard } from '../data/scorecard.js';
import { state, activeCompany, touchCompany, companyById } from '../store.js';
import { stageProgress } from '../progress.js';
import { openModal } from '../modal.js';

/** The quick reminder behind each criterion's name: what it means, the question, a 1 and a 5. */
function explain(c) {
  var first = (c.teach || '').split(/(?<=\.)\s/)[0];
  openModal(c.n,
    '<p class="scx-p">' + esc(first) + '</p>' +
    ((c.ask || c.find) ? '<p class="scx-q"><span>' + (c.ask ? 'Ask the owner' : 'Find out yourself') + '</span>' + esc(c.ask || c.find) + '</p>' : '') +
    '<div class="scx-ends"><div><b>1</b>' + esc(c.one || c.lo) + '</div><div><b>5</b>' + esc(c.five || c.hi) + '</div></div>' +
    '<p class="scx-more">Want the full lesson? It\u2019s in Learn \u2192 The Industry Scorecard.</p>',
    '<button class="btn sm" data-close>Got it</button>');
}

let nav = () => {};
let notify = () => {};
export function initScorecard(opts = {}) { notify = opts.onChange || notify; nav = opts.nav || nav; }

function set(cid, k, v) {
  var c2 = companyById(cid); if (!c2) return;
  keepInPlace('#scboard [data-k="' + k + '"] .schips', function () {
    c2.s[k] = v; touchCompany(cid); renderSC();
  });
  notify();
}

export function scResultHtml(res, name) {
  var tone = res.pct >= 0.8 ? 'up' : res.pct >= 0.6 ? 'warn' : 'down';
  return '<div class="card scres">' +
    '<div><div class="kicker" style="margin-bottom:4px">' + esc(name) + ' &middot; industry scorecard</div>' +
    '<b class="scpct ' + tone + '">' + (res.pct * 100).toFixed(2) + '%</b>' +
    '<p>Total <b>' + res.total + '</b> of ' + res.max + '. Score is the total divided by 80.</p></div>' +
    '<div class="track sctrack"><div class="tf" style="width:' + (res.pct * 100) + '%"></div></div></div>';
}

export function renderSC() {
  var w = $('#scboard'), out = $('#sres'), foot = $('#scconfirm'); if (!w) return;
  w.innerHTML = '';
  var p = activeCompany(), cid = p && p.id;
  $('#scwho').textContent = p ? p.name : 'no company selected';
  if (!p) { out.innerHTML = ''; foot.innerHTML = ''; w.innerHTML = '<div class="note"><b>No company selected.</b> Add one from Companies, then score it here.</div>'; return; }
  var res = scoreCard(p.s);
  out.innerHTML = res.complete ? scResultHtml(res, p.name)
    : '<div class="note"><b>' + (res.of - res.n) + ' of 16 still unscored.</b> Running total: ' + res.total + ' of ' + res.max + '. The score appears when all sixteen are in.</div>';

  var box = el('div', 'critwrap');
  SC.forEach(function (c) {
    var v = p.s[c.k];
    var row = el('div', 'scrow'); row.dataset.k = c.k;
    var q = el('div', 'scq');
    var nb = el('button', 'scn scn-btn', esc(c.n) + '<span class="scn-i" aria-hidden="true">i</span>'); nb.type = 'button';
    nb.setAttribute('aria-label', 'What ' + c.n + ' means');
    nb.onclick = function () { explain(c); };
    q.appendChild(nb); row.appendChild(q);
    var pick = el('div', 'scpick');
    var chips = el('div', 'schips');
    for (var n = 1; n <= 5; n++) {
      var b = el('button', null, String(n)); b.type = 'button';
      b.setAttribute('aria-pressed', v === n ? 'true' : 'false');
      b.setAttribute('aria-label', c.n + ' — ' + n + ' of 5');
      b.onclick = (function (nn) { return function () { set(cid, c.k, nn); }; })(n);
      chips.appendChild(b);
    }
    pick.appendChild(chips);
    row.appendChild(pick);
    box.appendChild(row);
  });
  w.appendChild(box);

  var sp = stageProgress(p), name = esc(p.name);
  foot.innerHTML = '<div class="btnrow stagebar">' +
    '<button class="btn ghost sm" id="scback">&larr; Back to ' + name + '</button>' +
    (sp.scorecard.done ? '<button class="btn stagego" id="scdone">Done &mdash; back to ' + name + '</button>' : '') +
    '<span class="stagecount">' + sp.scorecard.n + ' of ' + sp.scorecard.of + ' scored</span></div>';
  $('#scback').onclick = function () { nav('hub'); };
  if ($('#scdone')) $('#scdone').onclick = function () { nav('hub'); };
}
