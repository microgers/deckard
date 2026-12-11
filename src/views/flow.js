/**
 * Flow — the whole ETA process as one walk down a corridor.
 *
 * One step fills the stage at a time. Going forward, the current card flies
 * past the viewer and the next one arrives from the far end, while the corridor
 * frames behind it move one frame closer; going back runs the same thing in
 * reverse. The list beside it shows every step, fills as you advance, and jumps
 * straight to whichever step is pressed.
 */
import { $, esc } from '../ui.js';
import { state, saveLocal } from '../store.js';
import { FLOW } from '../data/flow.js';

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
}

const N = FLOW.length;
const mem = () => (state.prefs.flow = state.prefs.flow || { on: false, i: 0, max: -1 });
const started = () => !!mem().on;
const pos = () => Math.max(0, Math.min(N, mem().i | 0));   // N itself is the finish screen
const RINGS = 7;

export function renderFlow() {
  const root = $('#flowroot'); if (!root) return;
  if (!started()) return renderIntro(root);
  root.innerHTML =
    '<div class="fl">' +
      '<aside class="fl-side" aria-label="All steps">' +
        '<div class="fl-count"><b id="flnow"></b><span id="flpct"></span></div>' +
        '<div class="fl-list"><div class="fl-track"><i id="flfill"></i></div><ol id="fllist"></ol></div>' +
      '</aside>' +
      '<div class="fl-main">' +
        '<div class="fl-top"><div class="fl-hbar" role="progressbar" aria-valuemin="0" aria-valuemax="' + N + '"><i id="flh"></i></div></div>' +
        '<div class="fl-stage" id="flstage">' +
          '<div class="fl-hall" id="flhall" aria-hidden="true">' +
            Array.from({ length: RINGS }, (_, k) => '<i style="--k:' + k + '"></i>').join('') + '</div>' +
          '<div class="fl-slot" id="flslot"></div>' +
        '</div>' +
        '<div class="fl-ctl">' +
          '<button class="btn ghost" id="flback">Back</button>' +
          '<button class="lnk fl-exit" id="flexit">Exit</button>' +
          '<button class="btn fl-next" id="flnext">Next</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  $('#flback').onclick = () => step(pos() - 1);
  $('#flnext').onclick = () => step(pos() + 1);
  $('#flexit').onclick = () => { mem().on = false; saveLocal(); renderFlow(); };
  paint(0);
}

function renderIntro(root) {
  const m = mem(), resume = m.max >= 0 && m.i > 0 && m.i < N;
  root.innerHTML =
    '<section class="fl-intro">' +
      '<div class="fl-hall still" aria-hidden="true">' +
        Array.from({ length: RINGS }, (_, k) => '<i style="--k:' + k + '"></i>').join('') + '</div>' +
      '<div class="fl-introin">' +
        '<div class="kicker"><span class="dotb"></span>Learn the model</div>' +
        '<h1 class="fl-h1">The ETA <span>flow</span></h1>' +
        '<p class="fl-lede">How buying a business works, start to finish. ' + N + ' steps. About five minutes.</p>' +
        '<div class="btnrow" style="justify-content:center">' +
          '<button class="btn fl-go" id="flstart">' + (resume ? 'Continue from step ' + (m.i + 1) : 'Walk me through it') + '</button>' +
          (resume ? '<button class="btn ghost fl-go" id="flrestart">Start over</button>' : '') +
        '</div>' +
      '</div>' +
    '</section>';
  const begin = (i) => { const s = mem(); s.on = true; s.i = i; saveLocal(); renderFlow(); enter(1); };
  $('#flstart').onclick = () => begin(resume ? m.i : 0);
  if ($('#flrestart')) $('#flrestart').onclick = () => begin(0);
}

function step(to) {
  to = Math.max(0, Math.min(N, to));
  const from = pos(); if (to === from) return;
  const m = mem(); m.i = to; m.max = Math.max(m.max, Math.min(to, N - 1)); saveLocal();
  paint(to > from ? 1 : -1);
}

function cardHtml(i) {
  if (i >= N) {
    return '<div class="fl-card fl-done"><div class="fl-num">&#10003;</div>' +
      '<h2>That&rsquo;s the whole flow.</h2>' +
      '<p class="fl-say">You now know every step from idea to owner.</p>' +
      '<div class="btnrow" style="justify-content:center">' +
        '<button class="btn" data-fgo="companies">Rate a company</button>' +
        '<button class="btn ghost" data-fgo="learn">Go deeper in Learn</button>' +
        '<button class="btn ghost" data-fre="1">Start over</button></div></div>';
  }
  const s = FLOW[i];
  return '<div class="fl-card">' +
    '<div class="fl-num">' + (i + 1) + '<small>of ' + N + '</small></div>' +
    '<h2>' + esc(s.t) + '</h2>' +
    '<p class="fl-say">' + esc(s.say) + '</p>' +
    '<p class="fl-more">' + esc(s.more) + '</p>' +
    (s.term ? '<p class="fl-term"><b>' + esc(s.term[0]) + '</b> ' + esc(s.term[1]) + '</p>' : '') +
    (s.loop ? '<p class="fl-loop">&#8635; Steps 7 to 9 repeat. You go around until the numbers make sense, or you walk away.</p>' : '') +
    (s.go ? '<button class="btn ghost sm fl-tool" data-fgo="' + s.go[0] + '">' + esc(s.go[1]) + ' in Deckard</button>' : '') +
    '</div>';
}

/** dir: 1 forward, -1 back, 0 no motion (first paint, or a re-render). */
function paint(dir) {
  const i = pos(), slot = $('#flslot'); if (!slot) return;
  // Pressing Next quickly must not stack cards: anything still flying out is
  // dropped, and only the card that is actually current becomes the next ghost.
  Array.prototype.forEach.call(slot.querySelectorAll('.ghost'), (g) => g.remove());
  const old = slot.lastElementChild;
  if (old && dir) {
    // The outgoing card keeps flying while the new one arrives.
    old.classList.remove('in-f', 'in-b');
    old.classList.add('ghost', dir > 0 ? 'out-f' : 'out-b');
    old.addEventListener('animationend', () => old.remove(), { once: true });
    setTimeout(() => old.remove(), 700);
  } else if (old) old.remove();
  slot.insertAdjacentHTML('beforeend', cardHtml(i));
  const card = slot.lastElementChild;
  if (dir) card.classList.add(dir > 0 ? 'in-f' : 'in-b');
  Array.prototype.forEach.call(card.querySelectorAll('[data-fgo]'), (b) => { b.onclick = () => nav(b.dataset.fgo); });
  const re = card.querySelector('[data-fre]'); if (re) re.onclick = () => step(0);
  if (dir) enter(dir);

  // The list, its fill, and the counters.
  const done = Math.min(i, N);
  $('#fllist').innerHTML = FLOW.map((s, k) =>
    '<li><button class="' + (k === i ? 'cur' : k < i ? 'past' : '') + '" data-k="' + k + '"' + (k === i ? ' aria-current="step"' : '') + '>' +
    '<i></i><span>' + esc(s.t) + '</span></button></li>').join('');
  Array.prototype.forEach.call($('#fllist').querySelectorAll('button'), (b) => { b.onclick = () => step(+b.dataset.k); });
  const frac = i >= N ? 1 : (N > 1 ? i / (N - 1) : 1);
  $('#flfill').style.height = Math.round(frac * 100) + '%';
  $('#flh').style.width = Math.round((done + (i < N ? 1 : 0)) / N * 100) + '%';
  $('#flnow').textContent = i >= N ? 'Finished' : 'Step ' + (i + 1) + ' of ' + N;
  $('#flpct').textContent = Math.round((i >= N ? 1 : (i + 1) / N) * 100) + '%';
  $('#flback').disabled = i === 0;
  $('#flnext').textContent = i === N - 1 ? 'Finish' : 'Next';
  $('#flnext').style.visibility = i >= N ? 'hidden' : '';
  const cur = $('#fllist').querySelector('.cur');
  const list = $('.fl-list');
  if (cur && list && list.scrollHeight > list.clientHeight) list.scrollTop = cur.offsetTop - list.clientHeight / 2;
}

/** Move the corridor one frame toward (or away from) the viewer. */
function enter(dir) {
  const hall = $('#flhall'); if (!hall) return;
  hall.classList.remove('fwd', 'back');
  void hall.offsetWidth;             // restart the animation
  hall.classList.add(dir > 0 ? 'fwd' : 'back');
}
