/**
 * Walkthroughs — a course shown as one 3D stage you step through, reached from Learn.
 *
 * The middle of the page is a 3D stage. A single pool of blocks forms the
 * picture for the current step; on Next every block slides, resizes and
 * recolours into the next step's picture. The words sit under the stage, and
 * the list on the right shows every step, fills as you advance, and jumps to
 * whichever step is pressed.
 *
 * There are two decks, and they differ only in content and in how moving on feels:
 *   flow — the ETA deal flow. You move FORWARD: the scene turns once, the floor
 *          streams toward you and you pass through a numbered gate.
 *   sc   — the Industry Scorecard. You move DOWN a checklist: the row you were
 *          on is ticked and slides up, the next row arrives, the scene tumbles over.
 */
import { $, esc } from '../ui.js';
import { state, saveLocal, queueProfilePush } from '../store.js';
import { FLOW } from '../data/flow.js';
import { SCENES, INTRO, POOL as FLOW_POOL } from '../data/flowscenes.js';
import { SCWALK, SC_INTRO, SC_DONE, SC_GRID } from '../data/scwalk.js';
import { DDWALK, DD_INTRO, DD_DONE } from '../data/ddwalk.js';
import { gridHtml, paintGrid } from './ddgrid.js';
import { PALETTE } from '../art.js';

const DECKS = {
  flow: {
    key: 'flow', store: 'flow', motion: 'forward', steps: FLOW,
    scene: (i) => (i < 0 ? INTRO : SCENES[Math.min(i, SCENES.length - 1)]),
    title: { kicker: 'Basics', h: 'The ETA', accent: 'deal flow', say: 'The step-by-step process of buying a business.',
      more: (n) => n + ' steps, in order, from deciding how you&rsquo;ll buy to running the company. About five minutes.',
      phases: [['Search', 'Steps 1&ndash;5'], ['Evaluate', 'Steps 6&ndash;9'], ['Make the deal', 'Steps 10&ndash;16'], ['Run it', 'Steps 17&ndash;18']] },
    done: { h: 'That&rsquo;s the whole flow.', say: 'You now know every step from idea to owner.' },
    count: (n) => n + ' steps'
  },
  sc: {
    key: 'sc', store: 'scwalk', motion: 'down', steps: SCWALK,
    scene: (i) => (i < 0 ? SC_INTRO : i >= SCWALK.length ? SC_DONE : SCWALK[i].scene),
    title: { kicker: 'Course', h: 'The Industry', accent: 'Scorecard', say: 'Is this business, in this industry, worth a closer look?',
      more: () => 'What it is, why we use it, and all sixteen things it checks, one at a time. About eight minutes.',
      phases: [['The big picture', 'Steps 1&ndash;3'], ['The 16 checks', 'Steps 4&ndash;19'], ['Quiz', 'Any time']] },
    // Steps from `at` on are the 16 checks: a chapter of their own, with a break on the way in.
    chapter: { at: 3, parts: ['The big picture', 'The 16 checks'], kicker: 'Part 2', h: 'The 16 checks',
      say: 'Now the real thing. Score the business, one check at a time.', next: 'Start the 16 checks' },
    done: { h: 'That&rsquo;s the whole scorecard.', say: 'Sixteen checks, one percentage, one quick decision.', quiz: 'scorecard' },
    count: (n) => n + ' steps'
  },
  dd: {
    key: 'dd', store: 'ddwalk', motion: 'down', grid: true, steps: DDWALK, scale: ['10', '0'],
    scene: (i) => (i < 0 ? DD_INTRO : i >= DDWALK.length ? DD_DONE : DDWALK[i].scene),
    title: { kicker: 'Course', h: 'The Double', accent: 'Diamond', say: 'Where could this business break?',
      more: () => 'Four pillars, four questions each, one Go Forward answer. The deeper grade for a target you are serious about. About ten minutes.',
      phases: [['The big picture', 'Steps 1&ndash;7'], ['The 16 boxes', 'Steps 8&ndash;23'], ['Quiz', 'Any time']] },
    chapter: { at: 7, parts: ['The big picture', 'The 16 boxes'], kicker: 'Part 2', h: 'The 16 boxes',
      say: 'Now the real thing. Score each pillar, one box at a time.', next: 'Start the 16 boxes' },
    done: { h: 'That&rsquo;s the whole Double Diamond.', say: 'Sixteen boxes, four grades, one Go Forward answer.', quiz: 'diamond' },
    count: (n) => n + ' steps'
  }
};
const POOL = Math.max(FLOW_POOL, SC_GRID.length, SC_INTRO.length, SC_DONE.length, ...SCWALK.map((s) => s.scene.length),
  DD_INTRO.length, DD_DONE.length, ...DDWALK.map((s) => s.scene.length));

let nav = () => {}, quiz = () => {};
export function initFlow(opts = {}) {
  nav = opts.nav || nav; quiz = opts.quiz || quiz;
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
    t = setTimeout(() => { if (document.body.dataset.panel === 'flow' && $('#fxstage')) still(() => { scene(pos()); corridor(pos()); }); }, 120);
  });
}

const GATE = 700;                       // distance between gates, in px of depth
const ROW = 58;                         // height of one checklist row, in px
const TILT = 'rotateX(-22deg) rotateY(-32deg)';
const deck = () => DECKS[state.prefs.deck] || DECKS.flow;
const count = () => deck().steps.length;
const mem = () => { const k = deck().store; return (state.prefs[k] = state.prefs[k] || { on: false, i: 0, max: -1 }); };
const started = () => !!mem().on;
/** -1 is the title page, 0..N-1 the steps, N the finish screen. */
const pos = () => (started() ? Math.max(0, Math.min(count(), mem().i | 0)) : -1);
const calm = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const GATE_COLORS = ['green', 'purple', 'pink', 'blue', 'yellow', 'orange'];

export function renderFlow() {
  const root = $('#flowroot'); if (!root) return;
  const d = deck(), N = count();
  const back = d.motion === 'forward'
    ? '<div class="fx-floor" id="fxfloor"></div><div class="fx-gates" id="fxgates">' +
        Array.from({ length: N + 1 }, (_, k) => '<div class="fx-gate" data-k="' + k + '" style="--gc:' + PALETTE[GATE_COLORS[k % GATE_COLORS.length]][1] +
          ';transform:translateZ(' + (-k * GATE + 500) + 'px)"><span>' + (k < N ? k + 1 : '&#10003;') + '</span></div>').join('') + '</div>'
    : d.grid ? '<div class="fx-floor" id="fxfloor"></div>' + gridHtml()
    : '<div class="fx-floor" id="fxfloor"></div><div class="fx-board"><ol class="fx-rows" id="fxrows">' +
        d.steps.map((s, k) => '<li data-k="' + k + '"' + (d.chapter && k >= d.chapter.at ? ' class="ck"' : '') + '><i>' +
          (d.chapter && k >= d.chapter.at ? '<b>' + (k - d.chapter.at + 1) + '</b>' : '') + '</i><span>' + esc(s.short || s.t) + '</span></li>').join('') + '</ol></div>';
  root.innerHTML =
    '<div class="fl fx fx-' + d.motion + (d.grid ? ' fx-grid' : '') + '">' +
      '<div class="fl-main">' +
        '<div class="fl-top"><div class="fl-hbar" role="progressbar" aria-valuemin="0" aria-valuemax="' + N + '"><i id="flh"></i></div></div>' +
        '<div class="fx-card">' +
          '<div class="fx-stage" id="fxstage" aria-hidden="true">' + back +
            '<div class="fx-dolly" id="fxdolly"><div class="fx-bob"><div class="fx-hold" id="fxhold"><b class="fx-disc" id="fxdisc"></b>' +
              Array.from({ length: POOL }, () => '<div class="vx"><i></i><i></i><i></i><i></i><i></i><i></i></div>').join('') +
            '</div></div></div>' +
            '<div class="fx-fog"></div>' +
            (d.chapter ? '<div class="fx-chapter" id="fxchap"><div><span>' + d.chapter.kicker + '</span><b>' + d.chapter.h + '</b><em>' + d.chapter.say + '</em></div></div>' : '') +
          '</div>' +
          '<div class="fx-cap" id="fxcap" aria-live="polite"></div>' +
        '</div>' +
        '<button class="lnk fl-exit" id="flexit"><span aria-hidden="true">&lsaquo;</span> Exit to Learn</button>' +
        // Back, the step count and Next ride in one pill pinned to the bottom of the screen,
        // so Next is in the same spot on every step however long the lesson runs.
        '<div class="fl-ctl" id="flctl">' +
          '<button class="fl-back" id="flback">Back</button>' +
          '<span class="fl-pos" id="flpos"></span>' +
          '<button class="btn fl-next" id="flnext">Next</button>' +
        '</div>' +
      '</div>' +
      '<aside class="fl-side" aria-label="All steps">' +
        '<div class="fl-count"><b id="flnow"></b><span id="flpct"></span></div>' +
        '<div class="fl-list"><div class="fl-track"><i id="flfill"></i></div><ol id="fllist"></ol></div>' +
        (d.done.quiz ? '<button class="btn fl-quiz" id="flquiz">Quiz me on this course</button>' : '') +
      '</aside>' +
    '</div>';
  // The bar lives on <body>: the panel's entrance animation would otherwise pin it to the
  // panel instead of the screen. Only one bar ever exists.
  document.querySelectorAll('body > .fl-ctl').forEach((x) => x.remove());
  document.body.appendChild($('#flctl'));
  $('#flback').onclick = () => step(pos() - 1);
  $('#flnext').onclick = () => step(pos() + 1);
  $('#flexit').onclick = () => { mem().on = false; saveLocal(); nav('learn'); };
  if ($('#flquiz')) $('#flquiz').onclick = () => { mem().on = false; saveLocal(); quiz(d.done.quiz); };
  still(() => paint(0));
}

/** Leave the title page and go to step i. */
function begin(i) {
  const m = mem(); m.on = true; m.i = i; m.max = Math.max(m.max, Math.min(i, count() - 1)); saveLocal();
  paint(1, i + 1, -1);
}

function step(to) {
  const N = count();
  // Back on step 1 returns to the course's title page (position -1).
  to = Math.max(-1, Math.min(N, to));
  const from = pos(); if (to === from) return;
  if (to < 0) { const m = mem(); m.on = false; m.i = 0; saveLocal(); paint(-1, 1, from); return; }
  const m = mem(); m.i = to; m.max = Math.max(m.max, Math.min(to, N - 1)); saveLocal();
  paint(to > from ? 1 : -1, Math.abs(to - from), from);
}

function capHtml(i) {
  const d = deck(), N = count();
  if (i < 0) {
    const m = mem(), resume = m.max >= 0 && m.i > 0 && m.i < N, t = d.title;
    return '<div class="kicker" style="justify-content:center"><span class="dotb"></span>' + t.kicker + '</div>' +
      '<h2 class="fx-title">' + t.h + ' <span>' + t.accent + '</span></h2>' +
      '<p class="fl-say">' + t.say + '</p>' +
      '<p class="fl-more">' + t.more(N) + '</p>' +
      '<div class="fx-phases">' + t.phases.map((ph) => '<span><b>' + ph[0] + '</b>' + ph[1] + '</span>').join('<i>&rarr;</i>') + '</div>' +
      '<div class="btnrow" style="justify-content:center;margin-top:18px">' +
        '<button class="btn fl-go" data-fbegin="' + (resume ? m.i : 0) + '">' + (resume ? 'Continue from step ' + (m.i + 1) : 'Walk me through it') + '</button>' +
        (resume ? '<button class="btn ghost fl-go" data-fbegin="0">Start over</button>' : '') +
        (d.done.quiz ? '<button class="btn ghost fl-go" data-fquiz="' + d.done.quiz + '">Quiz me</button>' : '') +
        '<button class="btn ghost fl-go" data-fgo="learn">Back to Learn</button></div>';
  }
  if (i >= N) {
    return '<div class="fl-num">&#10003;</div>' +
      '<h2>' + d.done.h + '</h2>' +
      '<p class="fl-say">' + d.done.say + '</p>' +
      '<div class="btnrow" style="justify-content:center;margin-top:16px">' +
        (d.done.quiz ? '<button class="btn" data-fquiz="' + d.done.quiz + '">Quiz me on this</button>' : '') +
        '<button class="btn' + (d.done.quiz ? ' ghost' : '') + '" data-fgo="learn">Back to Learn</button>' +
        '<button class="btn ghost" data-fre="1">Start over</button></div>';
  }
  const s = d.steps[i], ch = d.chapter;
  const num = !ch ? '<div class="fl-num">' + (i + 1) + '<small>of ' + N + '</small></div>'
    : i < ch.at ? '<div class="fx-part">Part 1 &middot; ' + ch.parts[0] + '</div><div class="fl-num">' + (i + 1) + '<small>of ' + ch.at + '</small></div>'
    : '<div class="fx-part ck">Part 2 &middot; ' + ch.parts[1] + '</div><div class="fl-num">' + (i - ch.at + 1) + '<small>of ' + (N - ch.at) + '</small></div>';
  return num +
    '<h2>' + esc(s.t) + '</h2>' +
    '<p class="fl-say">' + esc(s.say) + '</p>' +
    '<p class="fl-more">' + esc(s.more) + '</p>' +
    (s.hi ? '<div class="fx-scale"><span class="hi"><b>' + (d.scale || ['5', '1'])[0] + '</b>' + esc(s.hi) + '</span><span class="lo"><b>' + (d.scale || ['5', '1'])[1] + '</b>' + esc(s.lo) + '</span></div>' : '') +
    (s.q ? '<p class="fl-term"><b>' + esc(s.q[0]) + '</b> ' + esc(s.q[1]) + '</p>' : '') +
    (s.term ? '<p class="fl-term"><b>' + esc(s.term[0]) + '</b> ' + esc(s.term[1]) + '</p>' : '') +
    (s.loop ? '<p class="fl-loop">&#8635; Steps 7 to 9 repeat. You go around until the numbers make sense, or you walk away.</p>' : '') +
    (s.go ? '<button class="btn ghost sm fl-tool" data-fgo="' + s.go[0] + '">' + esc(s.go[1]) + ' in Deckard</button>' : '');
}

/** Pixels per scene unit, from the stage's size. */
function unit() {
  const st = $('#fxstage'); if (!st || !st.clientWidth) return 24;
  return Math.max(12, Math.min(34, st.clientWidth / 17, st.clientHeight / 10.5)) * (deck().motion === 'down' ? 0.86 : 1);
}

/** Put every block where step i's picture needs it. CSS transitions do the morph. */
function scene(i, override) {
  const hold = $('#fxhold'); if (!hold) return;
  const sc = override || deck().scene(i), U = unit();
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

/** What is behind the scene: the gates and floor (forward), or the checklist (down). */
function corridor(i) {
  if (deck().motion === 'forward') {
    $('#fxgates').style.transform = 'translateZ(' + (i * GATE) + 'px)';
    Array.prototype.forEach.call($('#fxgates').children, (g) => {
      const d = +g.dataset.k - i;
      g.style.opacity = d <= 0 ? 0 : d === 1 ? 1 : d === 2 ? 0.5 : d === 3 ? 0.26 : d === 4 ? 0.12 : 0;
    });
    $('#fxfloor').style.backgroundPosition = '0 ' + (i * GATE) + 'px';
    return;
  }
  if (deck().grid) { paintGrid(i, count()); return; }
  const rows = $('#fxrows');
  rows.style.transform = 'translateY(' + (-Math.min(i, count()) * ROW) + 'px)';
  Array.prototype.forEach.call(rows.children, (li) => {
    const d = +li.dataset.k - i;
    li.className = d < 0 ? 'done' : d === 0 ? 'cur' : '';
    li.style.opacity = d < -1 ? 0 : d === -1 ? 0.5 : d === 0 ? 1 : d === 1 ? 0.5 : d === 2 ? 0.3 : d === 3 ? 0.17 : 0.08;
  });
}

/** Run fn with every transition switched off (first paint, resize). */
function still(fn) {
  const root = $('#flowroot'); root.classList.add('fx-now'); fn(); void root.offsetWidth; root.classList.remove('fx-now');
}

let spin = null, push = null, chapT = 0, chapA = null;
/** dir: 1 forward, -1 back, 0 no motion (first paint, or a re-render). from: the position we left. */
function paint(dir, hops, from) {
  const d = deck(), N = count(), i = pos(); if (!$('#fxstage')) return;
  clearTimeout(chapT); if (chapA) { chapA.cancel(); chapA = null; } $('#fxstage').classList.remove('chap');
  // Crossing into the checks: stop on a chapter card first. The blocks gather into
  // a 4 by 4 grid, one per check, under a "Part 2" title, then become the first check.
  const ch = d.chapter;
  const chapter = ch && dir > 0 && from < ch.at && i >= ch.at && i < N && !calm();
  if (chapter) {
    scene(i, SC_GRID);
    chapA = $('#fxchap').animate([
      { opacity: 0, transform: 'scale(1.5)', filter: 'blur(10px)' },
      { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)', offset: 0.18 },
      { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)', offset: 0.74 },
      { opacity: 0, transform: 'translateY(-36px) scale(.94)', filter: 'blur(4px)' }],
      { duration: 2100, easing: 'ease-in-out' });
    const st = $('#fxstage'); st.classList.add('chap');
    chapT = setTimeout(() => { scene(pos()); chapT = setTimeout(() => st.classList.remove('chap'), 500); }, 1500);
  } else scene(i);
  corridor(i);

  if (dir && !calm()) {
    const ms = hops > 1 ? 1150 : 1000;
    if (spin) spin.cancel(); if (push) push.cancel();
    if (d.motion === 'forward') {
      // The scene turns once and is pulled ahead, then you catch up to it.
      spin = $('#fxhold').animate(
        [{ transform: 'rotateX(-22deg) rotateY(' + (-32 - 360 * dir) + 'deg)' }, { transform: TILT }],
        { duration: ms, easing: 'cubic-bezier(.55,0,.15,1)' });
      push = $('#fxdolly').animate(
        [{ transform: 'translateZ(0px)' }, { transform: 'translateZ(' + (dir > 0 ? -620 : 320) + 'px)', offset: 0.32 }, { transform: 'translateZ(0px)' }],
        { duration: ms, easing: 'ease-in-out' });
    } else {
      // The scene tumbles over like a card being flipped to the next line, and drops into place.
      spin = $('#fxhold').animate(
        [{ transform: 'rotateX(' + (-22 + 360 * dir) + 'deg) rotateY(-32deg)' }, { transform: TILT }],
        { duration: ms, easing: 'cubic-bezier(.55,0,.15,1)' });
      push = $('#fxdolly').animate(
        [{ transform: 'translateY(0px) scale(1)' }, { transform: 'translateY(' + (-70 * dir) + 'px) scale(.8)', offset: 0.35 }, { transform: 'translateY(0px) scale(1)' }],
        { duration: ms, easing: 'ease-in-out' });
    }
  }

  // A step you have seen counts as that lesson read, for the course's progress in Learn.
  const les = i >= 0 && i < N && d.steps[i].lesson;
  if (les) { const r = (state.prefs.read = state.prefs.read || {}); if (!r[les]) { r[les] = Date.now(); saveLocal(); queueProfilePush(); } }

  // The words.
  const cap = $('#fxcap');
  cap.innerHTML = capHtml(i);
  Array.prototype.forEach.call(cap.querySelectorAll('[data-fgo]'), (b) => { b.onclick = () => nav(b.dataset.fgo); });
  const re = cap.querySelector('[data-fre]'); if (re) re.onclick = () => step(0);
  const qz = cap.querySelector('[data-fquiz]'); if (qz) qz.onclick = () => { mem().on = false; saveLocal(); quiz(qz.dataset.fquiz); };
  Array.prototype.forEach.call(cap.querySelectorAll('[data-fbegin]'), (b) => { b.onclick = () => begin(+b.dataset.fbegin); });
  if (dir && !calm() && cap.animate) {
    cap.animate([{ opacity: 0, transform: 'translateY(' + (14 * dir) + 'px)' }, { opacity: 1, transform: 'none' }],
      { duration: 420, delay: chapter ? 1650 : 260, easing: 'ease-out', fill: 'backwards' });
  }

  // The list, its fill, and the counters.
  const done = Math.min(i, N);
  $('#fllist').innerHTML = d.steps.map((s, k) =>
    (ch && (k === 0 || k === ch.at) ? '<li class="fl-head">' + ch.parts[k ? 1 : 0] + '</li>' : '') +
    '<li><button class="' + (k === i ? 'cur' : k < i ? 'past' : '') + '" data-k="' + k + '"' + (k === i ? ' aria-current="step"' : '') + '>' +
    '<i></i><span>' + esc(s.short || s.t) + '</span></button></li>').join('');
  Array.prototype.forEach.call($('#fllist').querySelectorAll('button'), (b) => { b.onclick = () => (started() ? step(+b.dataset.k) : begin(+b.dataset.k)); });
  const frac = i >= N ? 1 : i < 0 ? 0 : (N > 1 ? i / (N - 1) : 1);
  $('#flfill').style.height = Math.round(frac * 100) + '%';
  $('#flh').style.width = Math.round(Math.max(0, done + (i < N ? 1 : 0)) / N * 100) + '%';
  $('#flnow').textContent = i >= N ? 'Finished' : i < 0 ? d.count(N) : 'Step ' + (i + 1) + ' of ' + N;
  $('#flpct').textContent = i < 0 ? '' : Math.round((i >= N ? 1 : (i + 1) / N) * 100) + '%';
  $('#flback').disabled = i < 0;   // on step 1 Back goes to the title page, so it looks and works like Next
  $('#flpos').textContent = i >= 0 && i < N ? 'Step ' + (i + 1) + ' of ' + N : '';
  $('#flctl').style.visibility = (i < 0 || i >= N) ? 'hidden' : '';
  $('#flexit').style.visibility = (i < 0 || i >= N) ? 'hidden' : '';
  $('#flnext').textContent = i === N - 1 ? 'Finish' : ch && i === ch.at - 1 ? ch.next : 'Next';
  $('#flnext').style.visibility = i >= N ? 'hidden' : '';
  const cur = $('#fllist').querySelector('.cur');
  const list = $('.fl-list');
  if (cur && list && list.scrollHeight > list.clientHeight) list.scrollTop = cur.offsetTop - list.clientHeight / 2;
}
