/**
 * The Double Diamond course's stage: the class sheet as a 3D table. Pillars run
 * across, the four questions run down, then Score (/40), Percent and Grade.
 * As the course moves, the table tilts toward what is being taught: a whole
 * row for each question, then one box at a time, down each pillar's column and
 * across to the next. Boxes fill with the class example as they are passed, and
 * a pillar's Score, Percent and Grade appear the moment its column is complete.
 */
import { GROUPS, ROWS, CELLS, scoreDiamond } from '../data/diamond.js';

/** The worked example from the class sheet. */
export const CLASS_EXAMPLE = {
  cust_conc: 9, cust_sust: 7, cust_power: 6.5, cust_planz: 9.5,
  comp_conc: 6, comp_sust: 5, comp_power: 5, comp_planz: 8,
  team_conc: 9, team_sust: 10, team_power: 10, team_planz: 9,
  supp_conc: 9, supp_sust: 9, supp_power: 9, supp_planz: 9
};
const RES = scoreDiamond(CLASS_EXAMPLE);
const BIG = 7;
const ORDER = CELLS.map((c) => c.k);
const fmt = (v) => (v % 1 ? v.toFixed(1) : String(v));
const pct = (v) => (Math.round(v * 1000) / 10).toFixed(1).replace(/\.0$/, '') + '%';
const tone = (g) => (g === 'A' || g === 'B' ? 'up' : g === 'C' || g === 'D' ? 'warn' : 'down');

export function gridHtml() {
  const head = '<div class="dg-x"></div>' + GROUPS.map((g) => '<div class="dg-h" data-h="' + g.k + '">' + g.n + '</div>').join('');
  const body = ROWS.map((r) => '<div class="dg-rl" data-rl="' + r.k + '">' + r.n + '</div>' +
    GROUPS.map((g) => '<div class="dg-c" data-k="' + g.k + '_' + r.k + '"><b>' + fmt(CLASS_EXAMPLE[g.k + '_' + r.k]) + '</b><i></i></div>').join('')).join('');
  const foot = [['sum', 'Score (/40)'], ['pct', 'Percent'], ['grade', 'Grade']].map(([f, n], fi) =>
    '<div class="dg-rl dg-fl" data-fl="' + f + '">' + n + '</div>' + RES.groups.map((x, gi) =>
      '<div class="dg-f' + (fi === 0 ? ' top' : '') + (f === 'grade' ? ' ' + tone(x.grade) : '') + '" data-f="' + f + '" data-g="' + GROUPS[gi].k + '"><b>' +
        (f === 'sum' ? fmt(x.sum) : f === 'pct' ? pct(x.pct) : x.grade) + '</b></div>').join('')).join('');
  return '<div class="dg3" id="dg3"><div class="dg3-t" id="dg3t">' + head + body + foot + '</div>' +
    '<div class="dg3-go" id="dg3go"><span>Total <b>' + pct(RES.total) + '</b></span><span>Lowest <b>' + pct(RES.lowest) +
    '</b> ' + RES.lowestGroup + '</span><span class="yes">Go Forward <b>' + (RES.go ? 'YES' : 'NO') + '</b></span></div></div>';
}

/** What step i shows: which boxes are filled, what is lit, and where the table leans. */
function stateFor(i, N) {
  const all = new Set(ORDER), every = new Set(GROUPS.map((g) => g.k));
  if (i < 0 || i >= N) return { fill: all, foot: every, go: true, col: 1.5, row: 2 };
  if (i === 0) return { fill: new Set(), foot: new Set(), heads: true, col: 1.5, row: 1.5 };
  if (i <= 4) {
    const r = ROWS[i - 1].k;
    return { fill: new Set(GROUPS.map((g) => g.k + '_' + r)), foot: new Set(), band: r, col: 1.5, row: i - 1 };
  }
  if (i === 5) return { fill: all, foot: every, footHl: true, col: 1.5, row: 4.5 };
  if (i === 6) return { fill: all, foot: every, go: true, low: GROUPS[Math.max(0, RES.groups.findIndex((g) => g.n === RES.lowestGroup))].k, col: 1.5, row: 4.5 };
  const c = i - BIG, cur = ORDER[c], cell = CELLS[c];
  const gi = GROUPS.findIndex((g) => g.k === cell.g), ri = ROWS.findIndex((r) => r.k === cell.r);
  const foot = new Set(GROUPS.slice(0, gi).map((g) => g.k));
  return { fill: new Set(ORDER.slice(0, c)), foot, cur, curG: cell.g, curR: cell.r, next: ri < 3 ? 'down' : gi < 3 ? 'across' : 'done', col: gi, row: ri };
}

export function paintGrid(i, N) {
  const t = document.getElementById('dg3t'); if (!t) return;
  const s = stateFor(i, N);
  t.style.transform = 'translateX(-50%) rotateX(' + (24 - s.row * 1.6) + 'deg) rotateY(' + (-(s.col - 1.5) * 9) + 'deg) translateX(' + (-(s.col - 1.5) * 14) + 'px)';
  t.querySelectorAll('.dg-c').forEach((el) => {
    const k = el.dataset.k, g = k.split('_')[0], r = k.split('_')[1];
    el.classList.toggle('on', s.fill.has(k) || k === s.cur);
    el.classList.toggle('cur', k === s.cur);
    el.classList.toggle('band', s.band === r);
    el.classList.toggle('low', s.low === g);
    el.querySelector('i').textContent = k === s.cur ? (s.next === 'down' ? '↓' : s.next === 'across' ? '↗' : '✓') : '';
  });
  t.querySelectorAll('.dg-h').forEach((el) => {
    el.classList.toggle('hl', !!s.heads || s.curG === el.dataset.h);
    el.classList.toggle('low', s.low === el.dataset.h);
  });
  t.querySelectorAll('.dg-rl[data-rl]').forEach((el) => el.classList.toggle('hl', !!s.heads || s.band === el.dataset.rl || s.curR === el.dataset.rl));
  t.querySelectorAll('.dg-f').forEach((el) => {
    el.classList.toggle('on', s.foot.has(el.dataset.g));
    el.classList.toggle('hl', !!s.footHl || !!(s.cur && s.foot.has(el.dataset.g) && GROUPS.findIndex((g) => g.k === el.dataset.g) === GROUPS.findIndex((g) => g.k === s.curG) - 1));
    el.classList.toggle('low', s.low === el.dataset.g);
  });
  t.querySelectorAll('.dg-fl').forEach((el) => el.classList.toggle('hl', !!s.footHl));
  document.getElementById('dg3go').classList.toggle('on', !!s.go);
}
