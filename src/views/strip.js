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
import { retTone, loanCover } from '../data/fields.js';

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
      ? 'Total <b>' + (mm.dd.total * 100).toFixed(1) + '%</b> &middot; Go forward <b class="' + (mm.dd.go ? 'up' : 'down') + '">' + (mm.dd.go ? 'YES' : 'NO') + '</b>'
      : 'Go Forward appears at sixteen',
    '#dres', mm && mm.dd ? 'See result' : '');
  draw('#sstrip', sp ? sp.scorecard.n : 0, 16, 'scored',
    mm && mm.sc ? 'Total <b>' + mm.sc.total + '</b> of 80 &middot; Score <b>' + Math.round(mm.sc.pct * 100) + '%</b>' : 'Score appears at sixteen',
    '#sres', mm && mm.sc ? 'See score' : '');

  let sum = 'Add a company to model a deal';
  if (p) {
    try {
      const m = model(p.i);
      if (m.error) sum = 'Fix the inputs to see a return';
      else {
        const ok = m.irr.ok && m.irr.unique;
        // Loans judged in the tightest year, after taxes and equipment (loanCover).
        const L = loanCover(m);
        sum = 'Return <b class="' + (ok ? retTone(m.irr.irr) : '') + '">' + (ok ? pct(m.irr.irr, 1) : '—') + '</b> a year' +
          ' &middot; <b>' + (m.moic != null && isFinite(m.moic) ? m.moic.toFixed(1) + '&times;' : '—') + '</b> your money' +
          ' &middot; loans <b class="' + (L.none ? '' : L.tone) + '">' + (L.none ? '—' : L.tone === 'down' ? 'not covered' : L.tone === 'warn' ? 'tight' : 'covered') + '</b>' + (L.none ? '' : ' in year ' + L.y);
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
  const mm = p ? projMetrics(p) : null;
  const failed = !!(p && mm && mm.dd && !mm.dd.go);
  const quick = state.prefs.ctx === 'rate';
  const h = (quick
      ? '<button class="rt-back" data-rtgo="ratepick" type="button"><svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M8.5 1.5 2 8l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '<span>All <b>tools</b></span></button>'
      : '<button class="rt-back" data-rtgo="hub" type="button"><svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M8.5 1.5 2 8l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '<span>Back to <b>' + (p ? esc(p.name) : 'Companies') + '</b></span></button>');
  const warn = failed && (cur === 'irr' || cur === 'report')
    ? '<div class="phasewarn rt-warn" role="note"><b>This company didn&rsquo;t pass screening.</b> Go Forward is NO on the Double Diamond. You can still price it, but it isn&rsquo;t one to pursue.</div>' : '';
  boxes.forEach((b) => { b.innerHTML = h + warn; });
}
