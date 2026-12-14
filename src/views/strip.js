/**
 * A thin strip pinned under the header on the three long stage pages. It says
 * how far through the page you are and what the page currently concludes, so
 * neither depends on scrolling back to the top of a 6,000px screen.
 *
 * Fixed height, always present: it never changes the position of a control,
 * which the scoring rows rely on (see keepInPlace in ui.js).
 */
import { $, pct, esc } from '../ui.js';
import { state, activeCompany } from '../store.js';
import { scoreAssessment } from '../data/questions.js';
import { projMetrics } from './metrics.js';
import { stageProgress } from '../progress.js';
import { model } from '../engine.js';

function draw(id, n, of, unit, summary, target, cta) {
  const w = $(id); if (!w) return;
  const pc = Math.round(Math.min(1, of ? n / of : 0) * 100);
  w.innerHTML =
    '<span class="ss-n"><b>' + n + ' of ' + of + '</b> ' + unit + '</span>' +
    '<span class="ss-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + of + '" aria-valuenow="' + n + '"><i style="width:' + pc + '%"></i></span>' +
    '<span class="ss-sum">' + summary + '</span>' +
    (cta ? '<button class="ss-go" type="button">' + cta + '</button>' : '');
  const b = w.querySelector('.ss-go');
  if (b) b.onclick = () => { const t = $(target); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
}

export function renderStrips() {
  const answered = Object.keys(state.assessment || {}).length;
  const r = scoreAssessment(state.assessment);
  draw('#astrip', answered, 12, 'answered',
    r ? 'Readiness <b>' + r.score + '</b> &middot; ' + r.rung.name : 'Result appears at twelve',
    '#ares', r ? 'See result' : '');

  const p = activeCompany();
  const sp = p ? stageProgress(p) : null;
  const mm = p ? projMetrics(p) : null;
  draw('#dstrip', sp ? sp.diamond.n : 0, 16, 'scored',
    mm && mm.dd
      ? 'Total <b>' + (mm.dd.total * 100).toFixed(1) + '%</b> &middot; Lowest <b>' + (mm.dd.lowest * 100).toFixed(1) + '%</b> &middot; Go forward <b class="' + (mm.dd.go ? 'up' : 'down') + '">' + (mm.dd.go ? 'YES' : 'NO') + '</b>'
      : 'Go Forward appears at sixteen',
    '#dres', mm && mm.dd ? 'See result' : '');
  draw('#sstrip', sp ? sp.scorecard.n : 0, 16, 'scored',
    mm && mm.sc ? 'Total <b>' + mm.sc.total + '</b> of 80 &middot; Score <b>' + (mm.sc.pct * 100).toFixed(1) + '%</b>' : 'Score appears at sixteen',
    '#sres', mm && mm.sc ? 'See score' : '');

  let sum = 'Add a company to model a deal';
  if (p) {
    try {
      const m = model(p.i);
      if (m.error) sum = 'Fix the inputs to see a return';
      else {
        const ok = m.irr.ok && m.irr.unique;
        const d1 = m.rows.length ? m.rows[0].dscr : null;
        sum = 'Return <b class="' + (ok ? (m.irr.irr < 0 ? 'down' : m.irr.irr < 0.15 ? 'warn' : 'up') : '') + '">' + (ok ? pct(m.irr.irr, 1) : '—') + '</b> a year' +
          ' &middot; <b>' + (m.moic != null && isFinite(m.moic) ? m.moic.toFixed(1) + '&times;' : '—') + '</b> your money' +
          ' &middot; loans <b class="' + (d1 == null ? '' : d1 < 1 ? 'down' : d1 < 1.25 ? 'warn' : 'up') + '">' + (d1 == null ? '—' : d1 < 1 ? 'not covered' : d1 < 1.25 ? 'tight' : 'covered') + '</b>';
      }
    } catch (e) { sum = ''; }
  }
  renderRateTabs();
  draw('#istrip', sp ? (sp.model.done ? sp.model.of : sp.model.n) : 0, 18, 'reviewed', sum, '#ires', p ? 'See the answer' : '');
}


/**
 * The sub-tabs at the top of Scorecard, Double Diamond, the deal model and the
 * report: which company is being rated, and where each of its three ratings
 * stands. Rendered into every [data-rt] at once so all four panels agree.
 */
export function renderRateTabs() {
  const boxes = document.querySelectorAll('[data-rt]'); if (!boxes.length) return;
  const p = activeCompany(), cur = document.body.dataset.panel;
  const sp = p ? stageProgress(p) : null, mm = p ? projMetrics(p) : null;
  const badge = (t, c) => '<i class="' + (c || '') + '">' + t + '</i>';
  const tabs = [
    ['sc', 'Scorecard', 'Scorecard', !p ? '' : mm.sc ? badge(Math.round(mm.sc.pct * 100) + '%', 'on') : sp.scorecard.n ? badge(sp.scorecard.n + '/16') : ''],
    ['dd', 'Double Diamond', 'Diamond', !p ? '' : mm.dd ? badge(mm.dd.go ? 'YES' : 'NO', mm.dd.go ? 'up' : 'down') : sp.diamond.n ? badge(sp.diamond.n + '/16') : ''],
    ['irr', 'Price the deal', 'Price', !p ? '' : mm.irr != null ? badge(pct(mm.irr, 0), mm.irr < 0 ? 'down' : 'on') : ''],
    ['report', 'Report', 'Report', '']
  ];
  const failed = !!(p && mm && mm.dd && !mm.dd.go);
  const btn = (t) => '<button role="tab" data-rtgo="' + t[0] + '" aria-selected="' + (cur === t[0] ? 'true' : 'false') + '"><span class="rt-l">' + t[1] + '</span><span class="rt-s">' + t[2] + '</span>' + t[3] + '</button>';
  const quick = state.prefs.ctx === 'rate';
  const h = (quick
      ? '<div class="rt-co rt-quick"><span>Quick rating &middot; not saved</span><b>Rate anything, fast</b></div>'
      : '<button class="rt-back" data-rtgo="hub" type="button"><svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M8.5 1.5 2 8l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '<span>Back to <b>' + (p ? esc(p.name) : 'Companies') + '</b></span></button>') +
    '<div class="rt-tabs" role="tablist">' +
      '<span class="rt-ph">1 &middot; Screen</span>' + tabs.slice(0, 2).map(btn).join('') +
      '<span class="rt-sep" aria-hidden="true"></span>' +
      '<span class="rt-ph">2 &middot; Value</span>' + tabs.slice(2).map(btn).join('') + '</div>';
  const warn = failed && (cur === 'irr' || cur === 'report')
    ? '<div class="phasewarn rt-warn" role="note"><b>This company didn&rsquo;t pass screening.</b> Go Forward is NO on the Double Diamond. You can still price it, but it isn&rsquo;t one to pursue.</div>' : '';
  boxes.forEach((b) => { b.innerHTML = h + warn; });
}
