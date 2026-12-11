/**
 * Flow — the whole ETA process as one walk forward, reached from Learn.
 *
 * The middle of the page is a 3D stage. A single pool of blocks forms the
 * picture for the current step; on Next every block slides, resizes and
 * recolours into the next step's picture while the scene turns once, the floor
 * streams toward you and you pass through a numbered gate. Back runs it in
 * reverse. The words sit under the stage, and the list on the right shows every
 * step, fills as you advance, and jumps to whichever step is pressed.
 */
import { $, esc } from '../ui.js';
import { state, saveLocal } from '../store.js';
import { FLOW } from '../data/flow.js';
import { SCENES, INTRO, POOL } from '../data/flowscenes.js';
import { PALETTE } from '../art.js';

let nav = () => {};
export function initFlow(opts = {}) {
  nav = opts.nav || nav;
  document.addEventListener('keydown', (e) => {
    if (document.body.dataset.panel !== 'flow' || !started()) return;
    if ($('#modal') && $('#modal').classList.contains('on')) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); step(pos() + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); step(pos() - 1); }
  });
  let t = 0;
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => { if (document.body.dataset.panel === 'flow' && $('#fxstage')) still(() => scene(pos())); }, 120);
  });
}

const N = FLOW.length;
const GATE = 700;                       // distance between gates, in px of depth
const TILT = 'rotateX(-22deg) ';
const mem = () => (state.prefs.flow = state.prefs.flow || { on: false, i: 0, max: -1 });
const started = () => !!mem().on;
/** -1 is the opening screen, 0..N-1 the steps, N the finish screen. */
const pos = () => (started() ? Math.max(0, Math.min(N, mem().i | 0)) : -1);
const calm = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const PHASES = [['Search', 'Steps 1&ndash;5'], ['Evaluate', 'Steps 6&ndash;9'], ['Make the deal', 'Steps 10&ndash;16'], ['Run it', 'Steps 17&ndash;18']];
const GATE_COLORS = ['green', 'purple', 'pink', 'blue', 'yellow', 'orange'];

export function renderFlow() {
  const root = $('#flowroot'); if (!root) return;
  root.innerHTML =
    '<div class="fl fx">' +
      '<div class="fl-main">' +
        '<div class="fl-top"><div class="fl-hbar" role="progressbar" aria-valuemin="0" aria-valuemax="' + N + '"><i id="flh"></i></div></div>' +
        '<div class="fx-card">' +
          '<div class="fx-stage" id="fxstage" aria-hidden="true">' +
            '<div class="fx-floor" id="fxfloor"></div>' +
            '<div class="fx-gates" id="fxgates">' +
              Array.from({ length: N + 1 }, (_, k) => '<div class="fx-gate" data-k="' + k + '" style="--gc:' + PALETTE[GATE_COLORS[k % GATE_COLORS.length]][1] +
                ';transform:translateZ(' + (-k * GATE + 500) + 'px)"><span>' + (k < N ? k + 1 : '&#10003;') + '</span></div>').join('') +
            '</div>' +
            '<div class="fx-dolly" id="fxdolly"><div class="fx-bob"><div class="fx-hold" id="fxhold"><b class="fx-disc" id="fxdisc"></b>' +
              Array.from({ length: POOL }, () => '<div class="vx"><i></i><i></i><i></i><i></i><i></i><i></i></div>').join('') +
            '</div></div></div>' +
            '<div class="fx-fog"></div>' +
          '</div>' +
          '<div class="fx-cap" id="fxcap" aria-live="polite"></div>' +
        '</div>' +
        '<div class="fl-ctl" id="flctl">' +
          '<button class="btn ghost" id="flback">Back</button>' +
          '<button class="lnk fl-exit" id="flexit">Exit to Learn</button>' +
          '<button class="btn fl-next" id="flnext">Next</button>' +
        '</div>' +
      '</div>' +
      '<aside class="fl-side" aria-label="All steps">' +
        '<div class="fl-count"><b id="flnow"></b><span id="flpct"></span></div>' +
        '<div class="fl-list"><div class="fl-track"><i id="flfill"></i></div><ol id="fllist"></ol></div>' +
      '</aside>' +
    '</div>';
  $('#flback').onclick = () => step(pos() - 1);
  $('#flnext').onclick = () => step(pos() + 1);
  $('#flexit').onclick = () => { mem().on = false; saveLocal(); nav('learn'); };
  still(() => paint(0));
}

/** Leave the opening screen and fly into step i. */
function begin(i) {
  const m = mem(); m.on = true; m.i = i; m.max = Math.max(m.max, Math.min(i, N - 1)); saveLocal();
  paint(1, i + 1);
}

function step(to) {
  to = Math.max(0, Math.min(N, to));
  const from = pos(); if (to === from) return;
  const m = mem(); m.i = to; m.max = Math.max(m.max, Math.min(to, N - 1)); saveLocal();
  paint(to > from ? 1 : -1, Math.abs(to - from));
}

function capHtml(i) {
  if (i < 0) {
    const m = mem(), resume = m.max >= 0 && m.i > 0 && m.i < N;
    return '<div class="kicker" style="justify-content:center"><span class="dotb"></span>Start here</div>' +
      '<h2 class="fx-title">The ETA <span>deal flow</span></h2>' +
      '<p class="fl-say">The step-by-step process of buying a business.</p>' +
      '<p class="fl-more">' + N + ' steps, in order, from deciding how you&rsquo;ll buy to running the company. About five minutes.</p>' +
      '<div class="fx-phases">' + PHASES.map((ph) => '<span><b>' + ph[0] + '</b>' + ph[1] + '</span>').join('<i>&rarr;</i>') + '</div>' +
      '<div class="btnrow" style="justify-content:center;margin-top:18px">' +
        '<button class="btn fl-go" data-fbegin="' + (resume ? m.i : 0) + '">' + (resume ? 'Continue from step ' + (m.i + 1) : 'Walk me through it') + '</button>' +
        (resume ? '<button class="btn ghost fl-go" data-fbegin="0">Start over</button>' : '') +
        '<button class="btn ghost fl-go" data-fgo="learn">Back to Learn</button></div>';
  }
  if (i >= N) {
    return '<div class="fl-num">&#10003;</div>' +
      '<h2>That&rsquo;s the whole flow.</h2>' +
      '<p class="fl-say">You now know every step from idea to owner.</p>' +
      '<div class="btnrow" style="justify-content:center;margin-top:16px">' +
        '<button class="btn" data-fgo="companies">Rate a company</button>' +
        '<button class="btn ghost" data-fgo="learn">Back to Learn</button>' +
        '<button class="btn ghost" data-fre="1">Start over</button></div>';
  }
  const s = FLOW[i];
  return '<div class="fl-num">' + (i + 1) + '<small>of ' + N + '</small></div>' +
    '<h2>' + esc(s.t) + '</h2>' +
    '<p class="fl-say">' + esc(s.say) + '</p>' +
    '<p class="fl-more">' + esc(s.more) + '</p>' +
    (s.term ? '<p class="fl-term"><b>' + esc(s.term[0]) + '</b> ' + esc(s.term[1]) + '</p>' : '') +
    (s.loop ? '<p class="fl-loop">&#8635; Steps 7 to 9 repeat. You go around until the numbers make sense, or you walk away.</p>' : '') +
    (s.go ? '<button class="btn ghost sm fl-tool" data-fgo="' + s.go[0] + '">' + esc(s.go[1]) + ' in Deckard</button>' : '');
}

/** Pixels per scene unit, from the stage's size. */
function unit() {
  const st = $('#fxstage'); if (!st || !st.clientWidth) return 24;
  return Math.max(12, Math.min(34, st.clientWidth / 17, st.clientHeight / 10.5));
}

/** Put every block where step i's picture needs it. CSS transitions do the morph. */
function scene(i) {
  const hold = $('#fxhold'); if (!hold) return;
  const sc = i < 0 ? INTRO : SCENES[Math.min(i, SCENES.length - 1)], U = unit();
  const disc = $('#fxdisc'); disc.style.width = disc.style.height = (13.5 * U) + 'px'; disc.style.margin = (-6.75 * U) + 'px 0 0 ' + (-6.75 * U) + 'px';
  Array.prototype.forEach.call(hold.querySelectorAll('.vx'), (el, k) => {
    const b = sc[k];
    el.style.transitionDelay = (k * 22) + 'ms';
    if (!b) {
      // Not needed in this picture: shrink to nothing where it stands.
      el.style.transform = (el.dataset.at || 'translate3d(0px,0px,0px)') + ' rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale3d(.001,.001,.001)';
      return;
    }
    const at = 'translate3d(' + (b[0] * U).toFixed(1) + 'px,' + (-(b[1] + b[4] / 2) * U).toFixed(1) + 'px,' + (b[2] * U).toFixed(1) + 'px)';
    el.dataset.at = at;
    el.style.transform = at + ' rotateX(' + (b[7] || 0) + 'deg) rotateY(' + (b[8] || 0) + 'deg) rotateZ(' + (b[9] || 0) + 'deg) scale3d(' +
      (b[3] * U / 100).toFixed(4) + ',' + (b[4] * U / 100).toFixed(4) + ',' + (b[5] * U / 100).toFixed(4) + ')';
    const p = PALETTE[b[6]];
    el.style.setProperty('--t', p[0]); el.style.setProperty('--f', p[1]); el.style.setProperty('--s', p[2]);
  });
}

/** Run fn with every transition switched off (first paint, resize). */
function still(fn) {
  const root = $('#flowroot'); root.classList.add('fx-now'); fn(); void root.offsetWidth; root.classList.remove('fx-now');
}

let spin = null, push = null;
/** dir: 1 forward, -1 back, 0 no motion (first paint, or a re-render). */
function paint(dir, hops) {
  const i = pos(); if (!$('#fxstage')) return;
  scene(i);

  // The corridor: gates slide past, the floor streams under you.
  $('#fxgates').style.transform = 'translateZ(' + (i * GATE) + 'px)';
  Array.prototype.forEach.call($('#fxgates').children, (g) => {
    const d = +g.dataset.k - i;
    g.style.opacity = d <= 0 ? 0 : d === 1 ? 1 : d === 2 ? 0.5 : d === 3 ? 0.26 : d === 4 ? 0.12 : 0;
  });
  $('#fxfloor').style.backgroundPosition = '0 ' + (i * GATE) + 'px';

  // The scene turns once and is pulled ahead, then you catch up to it.
  if (dir && !calm()) {
    const ms = hops > 1 ? 1150 : 1000;
    if (spin) spin.cancel(); if (push) push.cancel();
    spin = $('#fxhold').animate(
      [{ transform: TILT + 'rotateY(' + (-32 - 360 * dir) + 'deg)' }, { transform: TILT + 'rotateY(-32deg)' }],
      { duration: ms, easing: 'cubic-bezier(.55,0,.15,1)' });
    push = $('#fxdolly').animate(
      [{ transform: 'translateZ(0px)' }, { transform: 'translateZ(' + (dir > 0 ? -620 : 320) + 'px)', offset: 0.32 }, { transform: 'translateZ(0px)' }],
      { duration: ms, easing: 'ease-in-out' });
  }

  // The words.
  const cap = $('#fxcap');
  cap.innerHTML = capHtml(i);
  Array.prototype.forEach.call(cap.querySelectorAll('[data-fgo]'), (b) => { b.onclick = () => nav(b.dataset.fgo); });
  const re = cap.querySelector('[data-fre]'); if (re) re.onclick = () => step(0);
  Array.prototype.forEach.call(cap.querySelectorAll('[data-fbegin]'), (b) => { b.onclick = () => begin(+b.dataset.fbegin); });
  if (dir && !calm() && cap.animate) {
    cap.animate([{ opacity: 0, transform: 'translateY(' + (14 * dir) + 'px)' }, { opacity: 1, transform: 'none' }],
      { duration: 420, delay: 260, easing: 'ease-out', fill: 'backwards' });
  }

  // The list, its fill, and the counters.
  const done = Math.min(i, N);
  $('#fllist').innerHTML = FLOW.map((s, k) =>
    '<li><button class="' + (k === i ? 'cur' : k < i ? 'past' : '') + '" data-k="' + k + '"' + (k === i ? ' aria-current="step"' : '') + '>' +
    '<i></i><span>' + esc(s.t) + '</span></button></li>').join('');
  Array.prototype.forEach.call($('#fllist').querySelectorAll('button'), (b) => { b.onclick = () => (started() ? step(+b.dataset.k) : begin(+b.dataset.k)); });
  const frac = i >= N ? 1 : i < 0 ? 0 : (N > 1 ? i / (N - 1) : 1);
  $('#flfill').style.height = Math.round(frac * 100) + '%';
  $('#flh').style.width = Math.round(Math.max(0, done + (i < N ? 1 : 0)) / N * 100) + '%';
  $('#flnow').textContent = i >= N ? 'Finished' : i < 0 ? N + ' steps' : 'Step ' + (i + 1) + ' of ' + N;
  $('#flpct').textContent = i < 0 ? '' : Math.round((i >= N ? 1 : (i + 1) / N) * 100) + '%';
  $('#flback').disabled = i <= 0;
  $('#flctl').style.visibility = i < 0 ? 'hidden' : '';
  $('#flnext').textContent = i === N - 1 ? 'Finish' : 'Next';
  $('#flnext').style.visibility = i >= N ? 'hidden' : '';
  const cur = $('#fllist').querySelector('.cur');
  const list = $('.fl-list');
  if (cur && list && list.scrollHeight > list.clientHeight) list.scrollTop = cur.offsetTop - list.clientHeight / 2;
}
