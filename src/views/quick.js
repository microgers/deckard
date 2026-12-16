/**
 * Quick rate: the Rate tab's three tools, built for speed. Each opens empty,
 * gives one clear answer, and never touches a saved company until the person
 * chooses "Save as a company". Answers stay on this device (state.scratch)
 * until "Start over".
 *
 *   ratepick  the picker: Industry Scorecard, Double Diamond, IRR Model
 *   qsc       Industry Scorecard, every row's 1–5 right under its question
 *   qdd       Double Diamond, one question at a time, auto-advancing
 *   qpx       IRR Model, asking price + profit (+ owner's pay) in, one verdict out
 *
 * Saved companies keep the full tools (sc, dd, irr, report).
 */
import { $, esc, money, pct } from '../ui.js';
import { art } from '../art.js';
import { SC, SC_SAMPLE } from '../data/scorecard.js';
import { CELLS, GROUPS, ROWS, scoreDiamond, groupOf, rowOf, DG_CLASS } from '../data/diamond.js';
import { DEF, RULES, loanCover, retTone } from '../data/fields.js';
import { model } from '../engine.js';
import { state, scratchCompany, touchCompany, newCompany, SCRATCH_ID } from '../store.js';
import { openModal, closeModal } from '../modal.js';

let nav = () => {};
let notify = () => {};
export function initQuick(opts = {}) {
  nav = opts.nav || nav; notify = opts.onChange || notify;
  ['#p-ratepick', '#p-qsc', '#p-qdd', '#p-qpx'].forEach((s) => {
    const root = $(s); if (!root) return;
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('toggle', onToggle, true);
  });
}

/* ───────── shared ───────── */
const Q = () => {
  const c = scratchCompany();
  if (!c.q || typeof c.q !== 'object') c.q = {};
  return c;
};
const save = () => { touchCompany(SCRATCH_ID); notify(); };
const BACK = '<button class="rt-back" data-act="picker" type="button"><svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M8.5 1.5 2 8l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>All <b>tools</b></span></button>';
const pctW = (v) => Math.round(v * 100) + '%';
const scN = (c) => SC.filter((x) => c.s[x.k]).length;
const ddN = (c) => CELLS.filter((x) => typeof c.g[x.k] === 'number').length;
const smooth = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const showRes = (sel) => setTimeout(() => { const e = $(sel); if (e) e.scrollIntoView({ behavior: smooth() ? 'smooth' : 'auto', block: 'start' }); }, 120);

function confirmBox(title, text, ok, fn) {
  openModal(title, '<p>' + text + '</p>',
    '<button class="btn ghost sm" data-close>Cancel</button><button class="btn sm" id="qok">' + ok + '</button>');
  $('#qok').onclick = () => { closeModal(); fn(); };
}

/** One name for whatever is being rated, shared by all three tools. */
function saveAsCompany(from) {
  const c = Q();
  openModal('Save as a company',
    '<p>It goes into Companies with everything you’ve scored so far, so you can come back and finish it.</p>' +
    '<label class="q-lab" for="qname">Business name</label><input class="q-name" id="qname" placeholder="e.g. Ogden HVAC" value="' + esc(c.q.name || '') + '">',
    '<button class="btn ghost sm" data-close>Cancel</button><button class="btn sm" id="qsave">Save</button>');
  const input = $('#qname'); setTimeout(() => input.focus(), 30);
  const go = () => {
    const name = input.value.trim() || 'Untitled target';
    const extra = { s: { ...c.s }, g: { ...c.g } };
    const p = pxParams(c.q); if (p) extra.i = { ...DEF, ...p };
    closeModal();
    newCompany(name, extra);
    nav('hub', { ctx: 'company' });
  };
  $('#qsave').onclick = go;
  input.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  void from;
}

/* ───────── picker ───────── */
export function renderPicker() {
  const root = $('#p-ratepick'); if (!root) return;
  const c = Q(), s = scN(c), d = ddN(c), px = pxReady(c.q);
  const state3 = (n, of) => n === of ? ['finished', 'See result'] : n ? [n + ' of ' + of + ' done', 'Keep going'] : ['', 'Start'];
  const [ss, sb] = state3(s, SC.length), [ds, db] = state3(d, CELLS.length);
  const card = (go, a, k, h, p, t, b) => '<button class="rp-card" data-act="open" data-go="' + go + '" type="button">' +
    '<div class="rp-art">' + art(a) + '</div><div class="rp-k">' + k + '</div><h2>' + h + '</h2><p>' + p + '</p>' +
    '<p class="rp-t">' + t + '</p><span class="rp-go">' + b + '</span></button>';
  root.innerHTML = '<div class="rp-head"><h1 class="big">Quick rate</h1><p class="lede">Pick a tool. Your answers stay on this device until you start over.</p></div>' +
    '<div class="rp-grid">' +
      card('qsc', 'scorecard', 'Screen &middot; the fit', 'Industry Scorecard', 'Is this business, in this industry, a good fit for you?', '16 taps &middot; about 2 minutes' + (ss ? ' &middot; ' + ss : ''), sb) +
      card('qdd', 'diamond', 'Screen &middot; the business', 'Double Diamond', 'Is this specific business a go?', '16 questions &middot; about 3 minutes' + (ds ? ' &middot; ' + ds : ''), db) +
      card('qpx', 'model', 'Value &middot; the price', 'IRR Model', 'Is the asking price a good deal for you?', (sdeOf(c.q) ? '3 numbers' : '2 numbers') + ' &middot; about 30 seconds' + (px ? ' &middot; filled in' : ''), px ? 'See result' : 'Start') +
    '</div>';
}

/* ───────── Industry Scorecard ───────── */
let scStep = -1;    // which criterion is open; -1 = the result (only once all 16 are in)
let scTimer = 0;
const scFirstOpen = (sc) => SC.findIndex((x) => !sc[x.k]);
/** The live sheet: all 16 criteria, each with its score as five pips; tap one to jump to it. */
function scSheet(c, cur) {
  const total = SC.reduce((a, x) => a + (c.s[x.k] || 0), 0);
  return '<div class="q-sheet">' + SC.map((x, i) => {
    const v = c.s[x.k] || 0;
    return '<button class="q-srow' + (i === cur ? ' cur' : '') + '" data-act="scgo" data-i="' + i + '" type="button"' + (i === cur ? ' aria-current="true"' : '') + '>' +
      '<span class="q-sn">' + esc(x.n) + '</span><span class="q-pips" aria-label="' + (v ? v + ' of 5' : 'not scored') + '">' +
      [1, 2, 3, 4, 5].map((p) => '<i' + (p <= v ? ' class="on"' : '') + '></i>').join('') + '</span></button>';
  }).join('') + '</div><div class="q-stot"><span>Total</span><b>' + total + ' <small>of 80</small></b></div>';
}
export function renderQSC() {
  const root = $('#p-qsc'); if (!root) return;
  const c = Q(), n = scN(c), total = SC.reduce((a, x) => a + (c.s[x.k] || 0), 0), p = total / (SC.length * 5);
  const done = n === SC.length;
  if (scStep >= SC.length || (scStep === -1 && !done)) scStep = done ? -1 : scFirstOpen(c.s);
  let h = BACK +
    '<div class="q-hd"><h1 class="big">Industry Scorecard</h1><p class="lede">Is this business, in this industry, a good fit for you? Rate 16 things from <b>1</b> (bad for you) to <b>5</b> (good for you).</p>' +
    '<button class="lnk" data-act="scex" type="button">See a finished example</button>' +
    (n ? ' <span class="q-dotsep">&middot;</span> <button class="lnk" data-act="screset" type="button">Start over</button>' : '') + '</div>';
  if (scStep >= 0) {
    const x = SC[scStep], v = c.s[x.k];
    h += '<div class="q-ddwrap"><div class="q-ddq">' +
      '<div class="q-prog q-prog-in"><span>Question <b>' + (scStep + 1) + '</b> of 16</span><div class="q-bar"><i style="width:' + (n / 16 * 100) + '%"></i></div></div>' +
      '<div class="q-card"><div class="q-k">' + esc(x.n) + ' &middot; ' + (x.ask ? 'Ask the owner' : 'Find out yourself') + '</div>' +
      '<h2>' + esc(x.q) + '</h2>' + (x.ask || x.find ? '<p class="q-why">' + (x.ask ? 'Ask: ' : 'Look into: ') + esc(x.ask || x.find) + '</p>' : '<p class="q-why"></p>') +
      '<div class="q-chips" role="radiogroup" aria-label="Score from 1 to 5">' +
        [1, 2, 3, 4, 5].map((s) => '<button class="q-chip big' + (v === s ? ' on' : '') + '" data-act="sc" data-v="' + s + '" role="radio" aria-checked="' + (v === s) + '" type="button">' + s + '</button>').join('') + '</div>' +
      '<div class="q-ends"><span><b>1</b> ' + esc(x.one) + '</span><span><b>5</b> ' + esc(x.five) + '</span></div>' +
      '<div class="q-foot"><span></span><span>' +
        (scStep > 0 ? '<button class="btn ghost sm" data-act="scgo" data-i="' + (scStep - 1) + '" type="button">Back</button>' : '') +
        (done ? ' <button class="btn sm" data-act="scgo" data-i="-1" type="button">See result</button>' : '') + '</span></div></div></div>' +
      '<div class="q-ddlive"><div class="q-k">Your scorecard</div>' + scSheet(c, scStep) + '</div></div>';
  } else {
    const low = SC.filter((x) => c.s[x.k] <= 2).map((x) => esc(x.n));
    h += '<div class="q-res" id="qscres"><div class="q-k">' + esc(c.q.name || 'This business') + ' &middot; Industry Scorecard</div>' +
      '<div class="q-big">' + pctW(p) + '</div>' +
      '<p>' + total + ' of 80 points. ' + (low.length ? 'Lowest: ' + low.join(', ') + '.' : 'Nothing scored below 3.') + '</p>' +
      '<div class="q-acts"><button class="btn" data-act="open" data-go="qdd" type="button">Next: Double Diamond</button>' +
      '<button class="btn ghost" data-act="screset" type="button">Rate another</button>' +
      '<button class="btn ghost" data-act="save" type="button">Save as a company</button></div></div>' +
      '<div class="q-k q-gridk">Your scorecard &middot; tap any one to change it</div><div class="q-ddlive q-static">' + scSheet(c, -1) + '</div>';
  }
  root.innerHTML = h;
}

/* ───────── Double Diamond ───────── */
const ORDER = CELLS.map((x) => x.k);
function ddWhy(r) {
  const low = r.groups.slice().sort((a, b) => a.pct - b.pct)[0];
  if (r.go) return 'Total is ' + pct(r.total, 1) + ' (needs 80%) and every pillar is at least 60%. Weakest: ' + low.n + ' at ' + pctW(low.pct) + '.';
  if (r.total < 0.8) return 'Total is ' + pct(r.total, 1) + ', and it needs 80%. Weakest: ' + low.n + ' at ' + pctW(low.pct) + '.';
  return low.n + ' is ' + pctW(low.pct) + ', and every pillar needs at least 60%.';
}
let ddStep = -1;     // which question is open; -1 = the result (only once all 16 are in)
let ddTimer = 0;
const firstOpen = (g) => ORDER.findIndex((k) => typeof g[k] !== 'number');
/** The 4×4 diamond itself: fills in as you answer, the open box outlined, any box tappable. */
function ddGrid(c, r, cur) {
  let h = '<div class="q-grid"><div></div>' + GROUPS.map((g) => '<div class="q-gh"><span class="q-gl">' + g.n + '</span><span class="q-gs">' + g.n.slice(0, 4) + '</span></div>').join('');
  ROWS.forEach((rw) => {
    h += '<div class="q-gr">' + rw.n + '</div>' + GROUPS.map((g) => {
      const k = g.k + '_' + rw.k, v = c.g[k], i = ORDER.indexOf(k);
      return '<button class="q-gc' + (i === cur ? ' cur' : '') + (typeof v === 'number' ? ' on' : '') + '" data-act="ddgo" data-i="' + i + '" type="button" aria-label="' + esc(g.n + ' ' + rw.n) + '"' + (i === cur ? ' aria-current="true"' : '') + '>' + (typeof v === 'number' ? v : '') + '</button>';
    }).join('');
  });
  return h + '<div class="q-gr">Grade</div>' + r.groups.map((g) => '<div class="q-gg' + (g.done && g.pct < 0.6 ? ' down' : '') + '">' + (g.grade || '&ndash;') + '</div>').join('') + '</div>';
}
export function renderQDD() {
  const root = $('#p-qdd'); if (!root) return;
  const c = Q(), r = scoreDiamond(c.g), n = r.n;
  // No start screen: open on the first empty box, or on the result once all 16 are in.
  if (ddStep >= CELLS.length || (ddStep === -1 && !r.complete)) ddStep = r.complete ? -1 : firstOpen(c.g);
  let h = BACK + '<div class="q-hd"><h1 class="big">Double Diamond</h1><p class="lede">Is this specific business a go? Score 16 things from <b>0</b> (bad for you) to <b>10</b> (good for you).</p>' +
    '<button class="lnk" data-act="ddex" type="button">See a finished example</button>' +
    (n ? ' <span class="q-dotsep">&middot;</span> <button class="lnk" data-act="ddreset" type="button">Start over</button>' : '') + '</div>';
  if (ddStep >= 0) {
    const x = CELLS[ddStep], g = groupOf(x.g), rw = rowOf(x.r), v = c.g[x.k];
    const whole = typeof v === 'number' ? Math.floor(v) : null, half = typeof v === 'number' && v % 1 !== 0;
    h += '<div class="q-ddwrap"><div class="q-ddq">' +
      '<div class="q-prog q-prog-in"><span>Question <b>' + (ddStep + 1) + '</b> of 16</span><div class="q-bar"><i style="width:' + (n / 16 * 100) + '%"></i></div></div>' +
      '<div class="q-card"><div class="q-k">' + esc(g.n) + ' &middot; ' + esc(rw.n) + '</div>' +
      '<h2>' + esc(x.q) + '</h2><p class="q-why">' + esc(rw.n) + ': ' + esc(rw.d) + '</p>' +
      '<div class="q-chips eleven" role="radiogroup" aria-label="Score from 0 to 10">' +
        Array.from({ length: 11 }, (_, s) => '<button class="q-chip' + (whole === s ? ' on' : '') + '" data-act="dd" data-v="' + s + '" role="radio" aria-checked="' + (whole === s) + '" type="button">' + s + '</button>').join('') + '</div>' +
      '<div class="q-ends"><span><b>0</b> ' + esc(x.lo) + '</span><span><b>10</b> ' + esc(x.hi) + '</span></div>' +
      '<div class="q-foot"><button class="q-toggle' + (half ? ' on' : '') + '" data-act="ddhalf" type="button"' + (whole == null || whole === 10 ? ' disabled' : '') + '>+ &frac12;</button><span>' +
        (ddStep > 0 ? '<button class="btn ghost sm" data-act="ddgo" data-i="' + (ddStep - 1) + '" type="button">Back</button>' : '') +
        (r.complete ? ' <button class="btn sm" data-act="ddgo" data-i="-1" type="button">See result</button>' : '') + '</span></div></div></div>' +
      '<div class="q-ddlive"><div class="q-k">Your diamond</div>' + ddGrid(c, r, ddStep) + '</div></div>';
  } else {
    h += '<div class="q-res" id="qddres"><div class="q-k">' + esc(c.q.name || 'This business') + ' &middot; Go Forward</div>' +
      '<div class="q-big ' + (r.go ? 'up' : 'down') + '">' + (r.go ? 'YES' : 'NO') + '</div><p>' + ddWhy(r) + '</p>' +
      '<div class="q-acts"><button class="btn" data-act="open" data-go="qpx" type="button">Next: IRR Model</button>' +
      '<button class="btn ghost" data-act="ddreset" type="button">Start over</button>' +
      '<button class="btn ghost" data-act="save" type="button">Save as a company</button></div></div>' +
      '<div class="q-k q-gridk">Your diamond &middot; tap any box to change it</div>' + ddGrid(c, r, -1);
  }
  root.innerHTML = h;
}

/* ───────── IRR Model ───────── */
const PXDEF = { down: 0.15, growth: DEF.growth, years: DEF.holdYears, rate: DEF.sbaRate };
/** The slider values in force. An older saved down payment below the SBA minimum is lifted to it, matching the slider. */
const adjOf = (q) => { const a = { ...PXDEF, ...(q.adj || {}) }; a.down = Math.max(RULES.MIN_DOWN, a.down); return a; };
const sdeOf = (q) => q.sde !== false;
function pxReady(q) { return !!(q && q.price > 0 && q.profit > 0 && (!sdeOf(q) || q.owner > 0)); }
/** The engine's inputs, from the asking price and profit the person typed. */
function pxParams(q) {
  if (!pxReady(q)) return null;
  const a = adjOf(q), sde = sdeOf(q);
  const ebitda0 = sde ? q.profit - q.owner : q.profit;
  return {
    etype: sde ? 'sde' : 'ebitda', earnings: q.profit, ownerComp: sde ? q.owner : DEF.ownerComp,
    entryMultiple: q.price / q.profit,
    sbaPct: Math.max(0, 1 - a.down - DEF.sellerPct), sellerPct: DEF.sellerPct, sbaRate: a.rate,
    growth: a.growth, holdYears: a.years,
    // Write-offs scale with the deal: a buyer writes the price off over 15 years (goodwill, IRS §197).
    da: q.price / 15,
    // Sell for what you paid, grown with profit: the sale multiple is applied to
    // profit after owner pay, so it is set to the EBITDA multiple the price implies.
    exitMultiple: ebitda0 > 0 ? q.price / ebitda0 : DEF.exitMultiple
  };
}
/**
 * Loan coverage is judged in the tightest year on profit left after taxes and
 * equipment spending (loanCover), never on profit before them, so the loan line
 * can't say "pays its loans" in a year the next line says you add your own cash.
 */
function pxVerdict(m) {
  const L = loanCover(m), minD = L.none ? Infinity : L.c;
  const irr = m.irr && m.irr.ok ? m.irr.irr : null;
  let tone, v;
  if (minD < 1) { tone = 'down'; v = 'Doesn’t work at this price.'; }
  else if (minD < RULES.COVER || L.neg.length || irr == null || irr < RULES.RET_OK) { tone = 'warn'; v = 'Risky at this price.'; }
  else if (irr >= RULES.RET_GOOD) { tone = 'up'; v = 'Good price for you.'; }
  else { tone = 'warn'; v = 'OK, not great.'; }
  return { tone, v, L, neg: L.neg, irr };
}
/** The loan line, in words that match the cash line under it. */
function loanLine(L) {
  const yrs = (a) => 'year' + (a.length > 1 ? 's ' : ' ') + a.join(', ');
  if (L.none) return 'There are no loan payments to cover.';
  const per = '$' + L.c.toFixed(2) + ' for every $1 of loan payments';
  if (L.c < 1) return 'In year ' + L.y + ', after taxes and equipment, the business has only ' + per + '. You\u2019d have to cover the rest.';
  if (L.neg.length) return 'After taxes and equipment, profit covers the loan payments every year (tightest: year ' + L.y + ', ' + per + '), but cash kept in the business as it grows leaves you short in ' + yrs(L.neg) + '.';
  if (L.c < RULES.COVER) return 'After taxes and equipment, the business can pay its loans every year, but thinly: in year ' + L.y + ' it has ' + per + ', under the $' + RULES.COVER.toFixed(2) + ' banks usually want.';
  return 'After taxes and equipment, the business can pay its loans every year with room to spare. Tightest year: year ' + L.y + ', ' + per + '.';
}
const field = (k, l, v, ph, hint) => '<div class="q-field"><label for="qf-' + k + '">' + l + '</label>' +
  '<div class="q-money"><span>$</span><input id="qf-' + k + '" data-in="' + k + '" inputmode="numeric" autocomplete="off" placeholder="' + ph + '" value="' + (v ? Number(v).toLocaleString('en-US') : '') + '"></div>' +
  (hint ? '<div class="q-hint">' + hint + '</div>' : '') + '</div>';
const slider = (k, l, v, mn, mx, st, f) => '<div class="q-slider"><div class="q-sl"><span>' + l + '</span><b>' + f(v) + '</b></div>' +
  '<input type="range" data-adj="' + k + '" min="' + mn + '" max="' + mx + '" step="' + st + '" value="' + v + '" aria-label="' + l + '"></div>';
const chk = (t, s) => '<li><span class="q-dot ' + t + '"></span><span>' + s + '</span></li>';

export function renderQPX() {
  const root = $('#p-qpx'); if (!root) return;
  const q = Q().q, a = adjOf(q), sde = sdeOf(q);
  let h = BACK + '<div class="q-hd"><h1 class="big">IRR Model</h1><p class="lede">Is the asking price a good deal for you? ' + (sde ? 'Enter two numbers from the listing and one estimate.' : 'Enter two numbers from the listing.') + '</p>' +
    (q.example ? '' : '<button class="lnk" data-act="pxex" type="button">Try an example</button>') + '</div>';
  if (q.example) h += '<div class="q-exbar"><span><b>Example:</b> an HVAC company in Ogden, UT</span><button class="lnk" data-act="pxclear" type="button">Clear</button></div>';
  h += field('price', 'Asking price', q.price, '1,600,000', q.price > 0 && q.profit > 0 ? 'That’s ' + (q.price / q.profit).toFixed(2) + '&times; the yearly profit. Most small businesses sell for 2&ndash;5&times;.' : '') +
    field('profit', 'Yearly profit', q.profit, '400,000', 'Use the profit number on the listing (often called SDE or cash flow).') +
    '<div class="q-field"><div class="q-lab">Does that profit include the owner’s own pay?</div><div class="q-seg" role="radiogroup">' +
      '<button data-act="pxsde" data-v="1" class="' + (sde ? 'on' : '') + '" role="radio" aria-checked="' + sde + '" type="button">Yes (most listings)</button>' +
      '<button data-act="pxsde" data-v="0" class="' + (!sde ? 'on' : '') + '" role="radio" aria-checked="' + !sde + '" type="button">No, it’s already paid</button></div></div>' +
    (sde ? field('owner', 'What would it cost to hire someone to do the owner’s job?', q.owner, '90,000', 'This comes out of profit, so the numbers hold up even if you run it yourself.') : '') +
    '<div id="qpxout">' + pxOut(q, a) + '</div>';
  root.innerHTML = h;
}
function pxCalc(q) {
  const p = pxParams(q); if (!p) return null;
  return model({ ...DEF, ...p });
}
function pxCard(q, a, m) {
  if (m.error) return '<div class="q-res"><div class="q-verdict down">' + (m.error === 'NO_EBITDA' ? 'The owner\u2019s pay is bigger than the profit.' : 'Loans can\u2019t cover the whole price.') + '</div><p>Check the numbers above.</p></div>';
  const V = pxVerdict(m);
  return '<div class="q-res" id="qpxres"><div class="q-k">Your answer</div><div class="q-verdict big2 ' + V.tone + '">' + V.v + '</div>' +
    '<div class="q-three"><div><small>You put in</small><b>' + money(m.outflow) + '</b></div><div><small>You get back</small><b>' + money(m.inflow) + '</b></div>' +
    '<div><small>Return per year</small><b class="' + retTone(V.irr) + '">' + (V.irr == null ? 'n/a' : pctW(V.irr)) + '</b></div></div>' +
    (sdeOf(q) ? '<p class="q-pay">Plus <b>' + money(q.owner) + ' a year</b> in pay if you run it yourself. That&rsquo;s already taken out above.</p>' : '') +
    pxChart(m) +
    '<ul class="q-checks">' +
      chk(V.L.tone, loanLine(V.L)) +
      chk(V.neg.length ? 'down' : 'up', V.neg.length ? 'You\u2019d add your own cash in year' + (V.neg.length > 1 ? 's ' : ' ') + V.neg.join(', ') + '.' : 'Cash comes back to you every year.') +
      chk(m.equity / m.totalUses >= RULES.MIN_DOWN - 1e-9 ? 'up' : 'warn', 'Your down payment is ' + pctW(m.equity / m.totalUses) + ' of the price. Loans cover the rest. SBA lenders want at least ' + pctW(RULES.MIN_DOWN) + '.') +
    '</ul>' +
    '<p class="q-hint">Rules of thumb: banks want $' + RULES.COVER.toFixed(2) + ' of profit for every $1 of loan payments (checked here on profit after taxes and equipment), and buyers of small businesses often aim for about ' + pctW(RULES.RET_GOOD) + ' a year. ' + pxAssume(a) + '</p>' +
    '<div class="q-acts"><button class="btn" data-act="save" type="button">Save as a company</button><button class="btn ghost" data-act="pxclear" type="button">Start over</button></div></div>';
}
/** Every assumption behind the answer, read from DEF and the sliders. */
function pxAssume(a) {
  const yrs = (n) => n + ' year' + (n === 1 ? '' : 's');
  return 'Assumes ' + pctW(a.down) + ' down; a bank loan at ' + pct(a.rate, 1) + ' over ' + yrs(DEF.sbaTerm) +
    '; the seller lending ' + pctW(DEF.sellerPct) + ' of the price at ' + pct(DEF.sellerRate, 1) + ' over ' + yrs(DEF.sellerTerm) +
    (DEF.sellerStandby ? ', with no payments for the first ' + yrs(DEF.sellerStandby) : '') +
    '; ' + (DEF.closingCosts ? money(DEF.closingCosts) + ' of closing costs' : 'no closing costs') +
    '; ' + pct(a.growth, 1) + ' profit growth a year; a ' + pctW(DEF.taxRate) + ' tax rate, with the price written off over 15 years' +
    '; equipment spending of ' + pctW(DEF.capexPct) + ' of profit; ' + pctW(DEF.nwcPct) + ' of each year\u2019s new profit kept in the business' +
    '; and selling after ' + yrs(a.years) + ' for what you paid, grown with profit. The sale ignores broker fees and taxes on the sale.';
}
function pxChart(m) {
  const n = m.rows.length, yrs = m.rows.map((r) => r.fcfe), sale = m.exitEquity;
  const top = Math.max(m.equity, ...yrs.map((v, i) => Math.max(0, v) + (i === n - 1 ? Math.max(0, sale) : 0)), 1);
  const hgt = (v) => Math.max(1.5, Math.abs(v) / top * 100).toFixed(1);
  let bars = '<div class="q-bc"><div class="q-bs"><i class="out" style="height:' + hgt(m.equity) + '%"></i></div><span>Today</span><em>&minus;' + money(m.equity) + '</em></div>';
  yrs.forEach((v, i) => {
    const last = i === n - 1;
    bars += '<div class="q-bc"><div class="q-bs">' +
      (last && sale > 0 ? '<i class="sale" style="height:' + hgt(sale) + '%"></i>' : '') +
      '<i class="' + (v < 0 ? 'out' : 'in') + '" style="height:' + hgt(v) + '%"></i></div><span>Yr ' + (i + 1) + '</span><em>' + money(v + (last ? sale : 0)) + '</em></div>';
  });
  return '<div class="q-chart"><div class="q-ck">Your cash, year by year</div><div class="q-bars">' + bars + '</div>' +
    '<div class="q-leg"><span><i class="out"></i>You put in</span><span><i class="in"></i>Cash to you</span><span><i class="sale"></i>When you sell</span></div></div>';
}
function pxMath(m) {
  if (m.error) return '';
  return '<div class="q-tw"><table class="q-table"><tr><th>Year</th><th>Profit</th><th>Loan payments</th><th>Taxes &amp; upkeep</th><th>Cash to you</th></tr>' +
    m.rows.map((r) => '<tr><td>' + r.y + '</td><td>' + money(r.ebitda) + '</td><td>' + money(r.interest + r.principal) + '</td><td>' + money(r.taxes + r.capex + r.dNwc) + '</td><td>' + money(r.fcfe) + '</td></tr>').join('') +
    '<tr><td>Sale</td><td colspan="3">Sell for ' + money(m.exitEV) + ', pay off ' + money(m.remaining) + ' of loans</td><td>' + money(m.exitEquity) + '</td></tr></table></div>';
}
const ADJ = [
  ['down', 'Your down payment', RULES.MIN_DOWN, 0.4, 0.01, pctW],
  ['rate', 'Bank interest rate', 0.05, 0.14, 0.0025, (v) => pct(v, 2)],
  ['growth', 'Profit growth per year', -0.05, 0.1, 0.005, (v) => pct(v, 1)],
  ['years', 'Years you own it', 3, 10, 1, (v) => v + ' years']
];
function pxOut(q, a) {
  const m = pxCalc(q);
  if (!m) return '<div class="q-wait">Your answer shows up here once the numbers are in.</div>';
  return '<div id="qpxcard">' + pxCard(q, a, m) + '</div>' + (m.error ? '' :
    '<details class="q-fold" data-fold="adj"' + (q.openAdj ? ' open' : '') + '><summary>Change the assumptions</summary><div class="q-fb">' +
      ADJ.map(([k, l, mn, mx, st, f]) => slider(k, l, a[k], mn, mx, st, f)).join('') +
      '<button class="lnk" data-act="pxadjreset" type="button">Back to the usual assumptions</button></div></details>' +
    '<details class="q-fold" data-fold="math"' + (q.openMath ? ' open' : '') + '><summary>Show the math, year by year</summary><div class="q-fb"><div id="qpxmath">' + pxMath(m) + '</div>' +
      '<p class="q-hint">Profit here is after paying someone to do the owner\u2019s job. Upkeep is equipment and the extra cash a growing business ties up.</p></div></details>');
}
/** A slider moved: refresh the answer and the table, never the slider being dragged. */
function refreshPx() {
  const q = Q().q, a = adjOf(q), m = pxCalc(q); if (!m) return;
  const card = $('#qpxcard'), math = $('#qpxmath');
  if (card) card.innerHTML = pxCard(q, a, m);
  if (math) math.innerHTML = pxMath(m);
}

/* ───────── events ───────── */
function onClick(e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const c = Q(), act = b.dataset.act;
  if (act === 'picker') return nav('ratepick');
  if (act === 'open') { if (b.dataset.go === 'qdd') ddStep = -1; if (b.dataset.go === 'qsc') scStep = -1; return nav(b.dataset.go); }
  if (act === 'save') return saveAsCompany();
  if (act === 'sc') {
    const k = SC[scStep].k; c.s[k] = +b.dataset.v; save(); renderQSC();
    clearTimeout(scTimer);
    scTimer = setTimeout(() => {
      const next = SC.findIndex((x, j) => j > scStep && !c.s[x.k]);
      scStep = next >= 0 ? next : scFirstOpen(c.s);
      renderQSC();
      if (scStep === -1) showRes('#qscres');
    }, 280);
    return;
  }
  if (act === 'scgo') { clearTimeout(scTimer); scStep = +b.dataset.i; renderQSC(); if (scStep === -1) showRes('#qscres'); return; }
  if (act === 'screset') return confirmBox('Start over?', 'This clears all 16 scores.', 'Start over', () => { c.s = {}; scStep = -1; save(); renderQSC(); window.scrollTo(0, 0); });
  if (act === 'scex') {
    const tot = SC.reduce((a, x) => a + (SC_SAMPLE[x.k] || 0), 0), p = tot / (SC.length * 5);
    return openModal('Example: a septic & drain company',
      '<p>A finished sheet, so you can see what one looks like. It doesn’t touch your answers.</p><div class="q-exl">' +
      SC.map((x) => '<div><span>' + esc(x.n) + '</span><b>' + SC_SAMPLE[x.k] + '</b></div>').join('') + '</div>' +
      '<p><b>' + tot + ' of 80 &middot; ' + pctW(p) + '</b></p>');
  }
  if (act === 'ddgo') { clearTimeout(ddTimer); ddStep = +b.dataset.i; renderQDD(); if (ddStep === -1) showRes('#qddres'); return; }
  if (act === 'dd') {
    const k = ORDER[ddStep]; c.g[k] = +b.dataset.v; save(); renderQDD();
    clearTimeout(ddTimer);
    ddTimer = setTimeout(() => {
      const next = ORDER.findIndex((kk, j) => j > ddStep && typeof c.g[kk] !== 'number');
      ddStep = next >= 0 ? next : ORDER.findIndex((kk) => typeof c.g[kk] !== 'number');
      renderQDD();
      if (ddStep === -1) showRes('#qddres');
    }, 280);
    return;
  }
  if (act === 'ddhalf') {
    clearTimeout(ddTimer);
    const k = ORDER[ddStep], v = c.g[k]; if (typeof v !== 'number') return;
    c.g[k] = v % 1 ? Math.floor(v) : Math.min(10, v + 0.5); save(); renderQDD(); return;
  }
  if (act === 'ddreset') return confirmBox('Start over?', 'This clears all 16 boxes.', 'Start over', () => { c.g = {}; ddStep = -1; save(); renderQDD(); window.scrollTo(0, 0); });
  if (act === 'ddex') {
    const r = scoreDiamond(DG_CLASS);
    return openModal('Example: the class worked example',
      '<p>A finished diamond. It doesn’t touch your answers.</p><div class="q-exl">' +
      r.groups.map((g) => '<div><span>' + g.n + '</span><b>' + g.sum + ' / 40 &middot; ' + g.grade + '</b></div>').join('') + '</div>' +
      '<p><b class="' + (r.go ? 'up' : 'down') + '">Go Forward: ' + (r.go ? 'YES' : 'NO') + '.</b> ' + ddWhy(r) + '</p>');
  }
  if (act === 'pxsde') { c.q.sde = b.dataset.v === '1'; save(); renderQPX(); return; }
  if (act === 'pxex') { c.q = { name: c.q.name, price: 1600000, profit: 400000, owner: 90000, sde: true, example: true }; save(); renderQPX(); showRes('#qpxres'); return; }
  if (act === 'pxclear') { c.q = { name: c.q.name }; save(); renderQPX(); window.scrollTo(0, 0); return; }
  if (act === 'pxadjreset') { delete c.q.adj; save(); const y = window.scrollY; renderQPX(); window.scrollTo(0, y); return; }
}
function onInput(e) {
  const t = e.target, c = Q();
  if (t.dataset.in === 'name') { c.q.name = t.value; save(); return; }
  if (t.dataset.in) {
    const k = t.dataset.in, fromEnd = t.value.length - t.selectionStart;
    const raw = t.value.replace(/[^0-9]/g, '').slice(0, 12);
    c.q[k] = raw ? +raw : null; if (c.q.example) delete c.q.example;
    save(); renderQPX();
    const n = $('#qf-' + k); if (n) { n.focus(); const p = Math.max(0, n.value.length - fromEnd); n.setSelectionRange(p, p); }
    return;
  }
  if (t.dataset.adj) {
    const k = t.dataset.adj, def = ADJ.find((x) => x[0] === k);
    c.q.adj = { ...(c.q.adj || {}), [k]: +t.value };
    save();
    const lab = t.parentNode.querySelector('.q-sl b'); if (lab && def) lab.textContent = def[5](+t.value);
    refreshPx();
  }
}
function onToggle(e) {
  const d = e.target; if (!d.dataset || !d.dataset.fold) return;
  const c = Q(); c.q[d.dataset.fold === 'adj' ? 'openAdj' : 'openMath'] = d.open; save();
}
