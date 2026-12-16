/**
 * Company report — the read view.
 *
 * The rail is a watchlist; this is the ticker page behind it. Everything a
 * saved company knows, in one scroll: the verdict, the sixteen scores that
 * produced it, the deal model's headline numbers, and the year-by-year cash.
 * It computes from the company's own record, never from the Model panel's
 * working copy, so opening a report never disturbs what you were editing.
 */
import { $, el, esc, money, dollars, pct, markScrollers } from '../ui.js';
import { model } from '../engine.js';
import { RULES, retTone, covTone } from '../data/fields.js';
import { stageProgress } from '../progress.js';
import { state, activeCompany } from '../store.js';
import { GROUPS, cellsOf, rowOf, scoreDiamond } from '../data/diamond.js';
import { SC, scoreCard } from '../data/scorecard.js';
import { scResultHtml } from './scorecard.js';
import { ddResultHtml } from './diamond.js';
import { cashChart } from './model.js';

let nav = () => {};
export function initReport(opts = {}) { nav = opts.nav || nav; }

function gridTable(scores) {
  return '<div class="crlist">' + GROUPS.map(function (g) {
    return cellsOf(g.k).map(function (c) {
      var v = scores[c.k];
      var col = v == null ? 'var(--tx3)' : v <= 3 ? 'var(--down)' : v <= 6 ? 'var(--warn)' : 'var(--up)';
      return '<div class="crrow"><div class="crmain"><b>' + esc(g.n) + ' &middot; ' + esc(rowOf(c.r).n) + '</b>' +
        '<span class="crsaid">' + esc(c.q) + '</span></div><div class="crw"></div>' +
        '<div class="crs" style="color:' + col + '">' + (v == null ? '&mdash;' : (v % 1 ? v.toFixed(1) : v) + '<span>/10</span>') + '</div></div>';
    }).join('');
  }).join('') + '</div>';
}
function cardTable(scores) {
  return '<div class="crlist">' + SC.map(function (c) {
    var v = scores[c.k];
    var col = v == null ? 'var(--tx3)' : v <= 2 ? 'var(--down)' : v === 3 ? 'var(--warn)' : 'var(--up)';
    return '<div class="crrow"><div class="crmain"><b>' + esc(c.n) + '</b>' +
      '<span class="crsaid">' + esc(c.ask || c.find) + '</span></div><div class="crw"></div>' +
      '<div class="crs" style="color:' + col + '">' + (v == null ? '&mdash;' : v + '<span>/5</span>') + '</div></div>';
  }).join('') + '</div>';
}

export function renderReport() {
  var root = $('#reportroot'); if (!root) return;
  var p = activeCompany();
  if (!p) {
    root.innerHTML = '<div class="hero"><h1 class="big">No company selected</h1>' +
      '<p class="lede">Pick one from Saved companies, or add a new target.</p></div>';
    return;
  }

  var D = scoreDiamond(p.g), S = scoreCard(p.s);
  var scored = D.n, complete = D.complete;
  // Every figure the engine produces is derived from p.i, which is pre-filled from
  // DEF the moment a company is born — so the model renders just as confidently for
  // a company nobody has opened as for one that was worked for an hour. Gating on
  // the user's own confirmation is the only thing that separates the two.
  var modelRun = stageProgress(p).model.done;
  var full = complete && modelRun;
  var m = null, err = null;
  try { m = model(p.i); if (m.error) { err = m.error; m = null; } } catch (e) { err = 'ERR'; }
  var r = m ? m.irr : null;
  var irrOk = r && r.ok && r.unique;
  var irrTxt = irrOk ? pct(r.irr, 1) : (r && r.ok ? pct(r.allRoots[0], 1) + '*' : '—');
  var irrCls = irrOk ? retTone(r.irr) : 'warn';

  var d1 = m && m.rows.length ? m.rows[0] : null;
  var y1coc = (d1 && m.equity > 0) ? d1.fcfe / m.equity : null;
  // Coverage in the tightest year (lender basis), labelled with that year.
  var tl = m ? m.tightLender : null, minDscr = tl ? tl.dscr : null;
  var dCls = covTone(minDscr);

  var updated = p.updated ? new Date(p.updated).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';

  var h = '';

  /* ── header ─────────────────────────────────────────────────────────── */
  h += '<div class="hero">' +
    '<div class="btnrow" style="margin:0 0 14px"><button class="btn ghost sm" id="rphub">&larr; Back to ' + esc(p.name) + '</button><button class="btn ghost sm" id="rpback">All companies</button></div>' +
    '<div class="kicker"><span class="dotb"></span>Company report' + (updated ? ' &middot; updated ' + esc(updated) : '') + '</div>' +
    '<h1 class="big" style="margin-bottom:10px">' + esc(p.name) + '</h1>' +
    '<div class="heroline">' +
    (modelRun ? '<span class="bignum ' + irrCls + '">' + irrTxt + '</span>' : '<span class="bignum">&mdash;</span>') +
    '<span class="delta">' + (modelRun ? 'modelled equity IRR' : 'deal model not run yet') +
    (complete ? ' &middot; Double Diamond ' + (D.total * 100).toFixed(1) + '% &middot; go forward ' + (D.go ? 'YES' : 'NO') : ' &middot; ' + scored + ' of 16 Diamond boxes scored') + '</span></div>' +
    '<div style="margin-top:12px"><span class="pill ' + (full ? 'ok' : 'mid') + '">' + (full ? 'Complete' : 'Partial') + '</span></div>' +
    '</div>';

  /* ── headline numbers ───────────────────────────────────────────────── */
  if (!modelRun) {
    h += '<div class="note"><b>The deal model has not been run for this company.</b> ' +
      'Every figure it would show is the worked example\'s defaults, not this business. ' +
      'Open the model, set the assumptions, and confirm them.' +
      '<div class="btnrow" style="margin-top:12px"><button class="btn sm" id="rprunmodel">Run the deal model</button></div></div>';
  } else if (m) {
    h += '<div class="card"><div class="statrow">' +
      '<div class="st"><div class="k">MOIC</div><div class="v">' + (m.moic != null && isFinite(m.moic) ? m.moic.toFixed(2) + '&times;' : '—') + '</div><div class="s">' + dollars(m.inflow) + ' back on ' + dollars(m.outflow) + '</div></div>' +
      '<div class="st"><div class="k">Lowest DSCR' + (tl ? ' (year ' + tl.y + ')' : '') + '</div><div class="v ' + dCls + '">' + (minDscr != null ? minDscr.toFixed(2) + '&times;' : '—') + '</div><div class="s">' + (minDscr == null ? 'no debt' : minDscr < 1 ? 'Loan not serviceable' : minDscr < RULES.COVER ? 'Below the ' + RULES.COVER.toFixed(2) + '&times; threshold' : 'Clears the ' + RULES.COVER.toFixed(2) + '&times; threshold') + '</div></div>' +
      '<div class="st"><div class="k">Yr-1 cash yield</div><div class="v ' + (y1coc != null && y1coc < 0 ? 'down' : '') + '">' + (y1coc != null ? pct(y1coc, 0) : '—') + '</div><div class="s">On equity invested</div></div>' +
      '<div class="st"><div class="k">Purchase price</div><div class="v">' + money(m.price) + '</div><div class="s">' + (p.i.etype === 'sde' ? dollars(p.i.earnings) + ' SDE &times; ' + p.i.entryMultiple.toFixed(1) : dollars(m.ebitda0) + ' EBITDA &times; ' + p.i.entryMultiple.toFixed(1)) + '</div></div>' +
      '<div class="st"><div class="k">Equity in</div><div class="v">' + money(m.equity) + '</div><div class="s">' + pct(m.totalUses > 0 ? m.equity / m.totalUses : 0, 1) + ' of total uses</div></div>' +
      '<div class="st"><div class="k">Exit proceeds</div><div class="v ' + (m.exitEquity < 0 ? 'down' : '') + '">' + money(m.exitEquity) + '</div><div class="s">' + money(m.exitEV) + ' sale less ' + money(m.remaining) + ' debt</div></div>' +
      '</div></div>';
  } else {
    h += '<div class="note bad">' + (err === 'NO_EBITDA'
      ? '<b>No EBITDA left to buy.</b> A market-rate salary exceeds what this business earns. Open the Model and lower the salary, or the price.'
      : '<b>The capital stack does not balance.</b> The loan and seller note fund more than the purchase price, leaving no equity cheque. Open the Model to fix it.') + '</div>';
  }

  /* ── double diamond ─────────────────────────────────────────────────── */
  h += '<div class="sectitle">The Double Diamond</div>';
  h += complete ? ddResultHtml(D, p.name)
    : '<div class="note"><b>' + (D.of - D.n) + ' of 16 boxes still unscored.</b> Go Forward appears when all sixteen are in.</div>';
  h += gridTable(p.g);

  /* ── industry scorecard ─────────────────────────────────────────────── */
  h += '<div class="sectitle">Industry Scorecard</div>';
  h += S.complete ? scResultHtml(S, p.name)
    : '<div class="note"><b>' + (S.of - S.n) + ' of 16 still unscored.</b> Running total ' + S.total + ' of ' + S.max + '.</div>';
  h += cardTable(p.s);

  /* ── deal model ─────────────────────────────────────────────────────── */
  if (m && modelRun) {
    h += '<div class="sectitle">Sources &amp; uses</div>' +
      '<div class="xs"><table><tbody>' +
      '<tr><td>Purchase price</td><td style="text-align:right"><b>' + dollars(m.price) + '</b></td></tr>' +
      '<tr><td>Closing costs</td><td style="text-align:right">' + dollars(p.i.closingCosts) + '</td></tr>' +
      '<tr style="background:var(--surf)"><td><b>Total uses</b></td><td style="text-align:right"><b>' + dollars(m.totalUses) + '</b></td></tr>' +
      '<tr><td>SBA 7(a) loan</td><td style="text-align:right">' + dollars(m.sba) + '</td></tr>' +
      '<tr><td>Seller note</td><td style="text-align:right">' + dollars(m.seller) + '</td></tr>' +
      '<tr style="background:var(--surf)"><td><b>Your equity</b></td><td style="text-align:right"><b>' + dollars(m.equity) + '</b></td></tr>' +
      '</tbody></table></div>';

    h += '<div class="sectitle">Equity cash flows</div><div class="chart">' + cashChart(m) + '</div>';

    var rows = m.rows.map(function (x) {
      return '<tr><td>Year ' + x.y + '</td><td>' + dollars(x.ebitda) + '</td><td>' + dollars(-x.capex) + '</td><td>' + dollars(-x.interest) + '</td><td>' + dollars(-x.principal) + '</td><td>' + dollars(-x.taxes) + '</td>' +
        '<td class="' + (x.fcfe < 0 ? 'neg' : '') + '"><b>' + dollars(x.fcfe) + '</b></td>' +
        '<td class="' + (x.dscr != null && x.dscr < RULES.COVER ? 'neg' : '') + '">' + (x.dscr != null ? x.dscr.toFixed(2) + '&times;' : '—') + '</td><td>' + dollars(x.debt) + '</td></tr>';
    }).join('');
    h += '<div class="sectitle">Year by year</div><div class="xs"><table><thead><tr><th>Period</th><th>EBITDA</th><th>Capex</th><th>Interest</th><th>Principal</th><th>Tax</th><th>Cash to equity</th><th>DSCR</th><th>Debt left</th></tr></thead><tbody>' + rows +
      '<tr style="background:var(--surf)"><td><b>Exit (Y' + p.i.holdYears + ')</b></td><td>' + dollars(m.exitEbitda) + '</td>' +
      '<td colspan="4" style="text-align:left;color:var(--tx3)">&times; ' + p.i.exitMultiple.toFixed(1) + ' = ' + dollars(m.exitEV) + ' less ' + dollars(m.remaining) + ' debt</td>' +
      '<td><b>' + dollars(m.exitEquity) + '</b></td><td></td><td>&mdash;</td></tr></tbody></table></div>';
  }

  h += '<div class="btnrow" style="margin-top:26px">' +
    '<button class="btn ghost sm" id="rpdd">Edit the Diamond</button>' +
    '<button class="btn ghost sm" id="rpirr">Edit the model</button>' +
    '</div>' +
    '<div class="note" style="margin-top:20px"><b>A saved snapshot, not a valuation.</b> Every number here is recomputed from the assumptions you entered for this company. Change them in the Model and this report moves with them.</div>';

  root.innerHTML = h;
  markScrollers();
  var back = $('#rpback'); if (back) back.onclick = function () { nav('companies'); };
  var hub = $('#rphub'); if (hub) hub.onclick = function () { nav('hub'); };
  var bdd = $('#rpdd'); if (bdd) bdd.onclick = function () { nav('dd'); };
  var birr = $('#rpirr'); if (birr) birr.onclick = function () { nav('irr'); };
  var brun = $('#rprunmodel'); if (brun) brun.onclick = function () { nav('irr'); };
}
