/**
 * The Deal Road: a useless, fun little 3D walk through the ETA deal flow.
 * Tap the scene and your buyer hops to the next step; the camera follows,
 * each step's object pops in, and closing day throws confetti.
 * Drawn with the same isometric block style as the rest of Deckard's art.
 */
import { PALETTE } from '../art.js';
import { FLOW } from '../data/flow.js';

const C = PALETTE;
const S = 24;                       // pixels per world unit
const W = 720, H = 400;             // scene size (viewBox)

// One joke per step. Same order as FLOW.
const JOKES = [
  'Self-funded, search fund, or “my uncle knows a guy.”',
  'Not crypto. Never crypto. Fine, HVAC.',
  'Profitable, cheap, and five minutes from your house. Good luck with that.',
  'Email #347: “Not interested.” Email #348: “Who is this?”',
  'The owner says it “basically runs itself.” It does not.',
  'You signed it. You still can’t tell your mom anything.',
  'The books are in a shoebox. A damp shoebox.',
  'Your spreadsheet has 14 tabs. One is called FINAL_final_v3.',
  'You: 3×. The seller: 11× “because of the vibes.”',
  'Hit send. Refresh your inbox 400 times.',
  'THEY SAID YES. Don’t celebrate yet. Seriously, don’t.',
  'Turns out the “top customer” is the owner’s brother-in-law.',
  'The bank wants your house, your car and your childhood Pokémon cards.',
  '87 pages. Your lawyer bills by the comma.',
  'Learning everyone’s name. Pretending you know what a P-trap is.',
  'Keys in hand! Also the debt. Mostly the debt.',
  'Day 3: your best tech quits. Day 4: you are the tech.',
  'You’re the boss now. The printer is also your problem.'
];
const RUSH = [
  'Bro. Due diligence takes 90 days.',
  'Slow down, the seller hasn’t even called back.',
  'Speedrunning an acquisition? Bold.',
  'Your lawyer just billed you for that click.',
  'Easy. The bank is still “reviewing.”'
];
const TILE = ['blue', 'purple', 'pink', 'orange', 'yellow', 'green'];

// World path: pairs of steps along +x then -y, so the road zigzags up and to the right.
const PATH = [];
{
  let x = 0, y = 0;
  for (let i = 0; i < FLOW.length; i++) {
    PATH.push({ x, y, z: 0.6 + i * 0.32 });
    if (Math.floor(i / 2) % 2 === 0) x += 3; else y -= 3;
  }
}

const P = (x, y, z) => [(x - y) * 0.866 * S, (x + y) * 0.5 * S - z * S];
const pts = (a) => a.map((p) => P(p[0], p[1], p[2]).map((n) => n.toFixed(1)).join(',')).join(' ');
const poly = (a, fill) => '<polygon points="' + pts(a) + '" fill="' + fill + '"/>';
function box(x, y, z, w, d, h, c) {
  const k = C[c];
  return poly([[x, y + d, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z]], k[1]) +
    poly([[x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x + w, y, z]], k[2]) +
    poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], k[0]);
}
const coin = (x, y, z, c) => box(x, y, z, 0.5, 0.5, 0.14, c);

/** A tiny landmark per step, sitting at the back of its tile. (x, y, z) = tile's top back corner. */
function landmark(i, x, y, z) {
  const b = (dx, dy, dz, w, d, h, c) => box(x + dx, y + dy, z + dz, w, d, h, c);
  switch (i) {
    case 0: return b(0.1, 0.1, 0, 0.4, 0.4, 0.9, 'blue') + b(0.7, 0.1, 0, 0.4, 0.4, 1.3, 'green') + b(1.3, 0.1, 0, 0.4, 0.4, 0.7, 'purple');
    case 1: return b(0.3, 0.1, 0, 1.2, 0.8, 0.8, 'white') + b(0.2, 0.05, 0.8, 1.4, 0.9, 0.25, 'pink');
    case 2: return b(0.2, 0.1, 0, 1.4, 0.9, 0.15, 'orange') + b(0.2, 0.1, 0.15, 0.15, 0.9, 0.6, 'orange') + b(1.45, 0.1, 0.15, 0.15, 0.9, 0.6, 'orange') + b(0.6, 0.35, 0.15, 0.5, 0.4, 0.5, 'green');
    case 3: return b(0.2, 0.1, 0, 0.5, 0.5, 0.6, 'white') + b(0.9, 0.1, 0, 0.5, 0.5, 0.9, 'white') + b(0.55, 0.2, 1.1, 0.4, 0.4, 0.4, 'green');
    case 4: return b(0.2, 0.2, 0, 0.45, 0.4, 0.9, 'orange') + b(0.25, 0.22, 0.9, 0.35, 0.35, 0.35, 'yellow') + b(1.1, 0.2, 0, 0.45, 0.4, 0.9, 'blue') + b(1.15, 0.22, 0.9, 0.35, 0.35, 0.35, 'yellow');
    case 5: return b(0.4, 0.2, 0, 1.0, 0.15, 1.3, 'white') + b(0.7, 0.1, 0.4, 0.45, 0.35, 0.45, 'yellow');
    case 6: return b(0.3, 0.2, 0, 1.2, 0.8, 0.12, 'white') + b(0.3, 0.2, 0.12, 1.2, 0.8, 0.12, 'white') + b(0.3, 0.2, 0.24, 1.2, 0.8, 0.12, 'white') + b(0.4, 0.3, 0.36, 0.9, 0.6, 0.4, 'orange');
    case 7: return b(0.2, 0.3, 0, 0.35, 0.35, 0.4, 'green') + b(0.65, 0.3, 0, 0.35, 0.35, 0.8, 'green') + b(1.1, 0.3, 0, 0.35, 0.35, 1.2, 'green');
    case 8: return coin(0.4, 0.3, 0, 'yellow') + coin(0.4, 0.3, 0.16, 'yellow') + coin(0.4, 0.3, 0.32, 'yellow') + coin(1.0, 0.3, 0, 'yellow') + coin(1.0, 0.3, 0.16, 'yellow');
    case 9: return b(0.3, 0.2, 0, 1.2, 0.8, 0.5, 'white') + b(0.75, 0.15, 0.5, 0.3, 0.9, 0.06, 'pink');
    case 10: return b(0.5, 0.3, 0, 0.8, 0.8, 0.25, 'green') + b(0.7, 0.5, 0.25, 0.4, 0.4, 0.9, 'green');
    case 11: return b(0.3, 0.2, 0, 0.9, 0.6, 0.6, 'slate') + b(1.0, 0.15, 0.4, 0.5, 0.5, 0.5, 'blue');
    case 12: return b(0.2, 0.1, 0, 1.5, 1.0, 0.2, 'white') + [0.3, 0.75, 1.2].map((dx) => b(dx, 0.2, 0.2, 0.25, 0.25, 0.8, 'white')).join('') + b(0.15, 0.05, 1.0, 1.6, 1.1, 0.25, 'blue');
    case 13: return b(0.3, 0.2, 0, 1.2, 0.8, 0.35, 'white') + b(0.4, 0.3, 0.35, 1.0, 0.6, 0.12, 'white') + b(1.1, 0.4, 0.47, 0.12, 0.12, 0.7, 'purple');
    case 14: return b(0.2, 0.2, 0, 0.7, 0.7, 0.6, 'orange') + b(1.0, 0.2, 0, 0.6, 0.6, 0.45, 'orange') + b(0.4, 0.3, 0.6, 0.5, 0.5, 0.4, 'orange');
    case 15: return b(0.2, 0.1, 0, 1.4, 1.0, 1.0, 'white') + b(0.1, 0.0, 1.0, 1.6, 1.2, 0.3, 'green') + b(0.6, 1.05, 0.1, 0.45, 0.06, 0.6, 'slate') + b(1.2, 0.4, 1.3, 0.25, 0.25, 0.6, 'yellow');
    case 16: return b(0.2, 0.1, 0, 1.4, 1.0, 1.0, 'white') + b(0.1, 0.0, 1.0, 1.6, 1.2, 0.3, 'blue') + b(0.6, 1.05, 0.1, 0.45, 0.06, 0.6, 'slate');
    default: return b(0.5, 0.3, 0, 0.8, 0.8, 2.2, 'purple') + b(0.85, 0.65, 2.2, 0.08, 0.08, 1.4, 'white') +
      poly([[0.93 + x, 0.7 + y, z + 3.6], [0.93 + x, 0.7 + y, z + 3.1], [0.93 + x, -0.3 + y, z + 3.35]], C.pink[1]);
  }
}

/** The buyer, drawn at the origin (feet at 0,0,0). */
function buyer() {
  return box(-0.45, -0.25, 0, 0.38, 0.45, 0.7, 'slate') + box(0.07, -0.25, 0, 0.38, 0.45, 0.7, 'slate') +
    box(-0.5, -0.3, 0.7, 1.0, 0.55, 0.95, 'pink') + box(-0.3, -0.25, 1.65, 0.6, 0.5, 0.6, 'yellow') +
    box(-0.32, -0.27, 2.2, 0.64, 0.54, 0.14, 'slate');
}

let st = null;

export function initDealRoad() {
  const root = document.getElementById('dealroad');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = '1';

  // Painter's order: far tiles (small x + y) first.
  const order = PATH.map((p, i) => i).sort((a, b) => (PATH[a].x + PATH[a].y) - (PATH[b].x + PATH[b].y) || a - b);
  let tiles = '', lms = '';
  order.forEach((i) => {
    const p = PATH[i];
    tiles += '<g class="dr-tile" data-i="' + i + '">' + box(p.x - 1, p.y - 1, 0, 2, 2, p.z, TILE[i % TILE.length]) + '</g>';
    const top = P(p.x, p.y, p.z);
    lms += '<g class="dr-lm" data-i="' + i + '" style="transform-origin:' + top[0].toFixed(1) + 'px ' + top[1].toFixed(1) + 'px">' + landmark(i, p.x - 1, p.y - 1, p.z) + '</g>';
  });

  root.innerHTML =
    '<div class="dr-stage" id="drstage" tabindex="0" role="button" aria-label="Walk to the next step of the deal">' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" class="dr-svg" aria-hidden="true">' +
        '<g id="drcam" class="dr-cam">' + tiles + lms +
          '<g id="drbuyer"><g class="dr-bob">' + buyer() + '</g></g>' +
        '</g>' +
      '</svg>' +
      '<div class="dr-bubble" id="drbubble" hidden></div>' +
      '<div class="dr-confetti" id="drconf"></div>' +
      '<div class="dr-hint" id="drhint">Tap to walk the deal</div>' +
    '</div>' +
    '<div class="dr-cap" aria-live="polite">' +
      '<div class="dr-step" id="drstep"></div>' +
      '<div class="dr-title" id="drtitle"></div>' +
      '<div class="dr-joke" id="drjoke"></div>' +
      '<div class="dr-stats" id="drstats"></div>' +
    '</div>';

  st = { i: -1, pos: [0, 0], moving: false, lastTap: 0, coffee: 0 };
  const stage = document.getElementById('drstage');
  // Taps go straight to the walk: no double-tap zoom, no 300ms wait, no text selection.
  let touched = 0;
  let sx = 0, sy = 0, moved = false;
  stage.addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; moved = false; }, { passive: true });
  stage.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (Math.abs(t.clientX - sx) > 10 || Math.abs(t.clientY - sy) > 10) moved = true; }, { passive: true });
  stage.addEventListener('touchend', (e) => { if (moved) return; e.preventDefault(); touched = Date.now(); step(); }, { passive: false });
  stage.addEventListener('dblclick', (e) => e.preventDefault());
  stage.addEventListener('click', () => { if (Date.now() - touched > 600) step(); });
  stage.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); step(); } });
  place(PATH[0], true);
  st.i = 0;
  show();
}

function place(p, instant) {
  const [sx, sy] = P(p.x, p.y, p.z);
  st.pos = [sx, sy];
  document.getElementById('drbuyer').setAttribute('transform', 'translate(' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ')');
  const cam = document.getElementById('drcam');
  if (instant) cam.style.transition = 'none';
  cam.style.transform = 'translate(' + (W * 0.42 - sx).toFixed(1) + 'px,' + (H * 0.62 - sy).toFixed(1) + 'px)';
  if (instant) { cam.getBoundingClientRect(); cam.style.transition = ''; }
}

function hop(from, to, done) {
  const a = P(from.x, from.y, from.z), b = P(to.x, to.y, to.z);
  const buyerEl = document.getElementById('drbuyer');
  const t0 = performance.now(), dur = 520;
  const cam = document.getElementById('drcam');
  cam.style.transform = 'translate(' + (W * 0.42 - b[0]).toFixed(1) + 'px,' + (H * 0.62 - b[1]).toFixed(1) + 'px)';
  const frame = (t) => {
    const k = Math.min(1, (t - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e - Math.sin(k * Math.PI) * 54;
    buyerEl.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
    if (k < 1) requestAnimationFrame(frame); else done();
  };
  requestAnimationFrame(frame);
}

function step() {
  const now = performance.now();
  if (st.moving) {
    if (now - st.lastTap < 700) bubble(RUSH[Math.floor(Math.random() * RUSH.length)]);
    st.lastTap = now;
    return;
  }
  st.lastTap = now;
  document.getElementById('drhint').hidden = true;
  if (st.i >= FLOW.length - 1) { restart(); return; }
  st.moving = true;
  const from = PATH[st.i], to = PATH[st.i + 1];
  hop(from, to, () => {
    st.i += 1; st.moving = false;
    show(true);
    if (st.i === 15) confetti(60);
    if (st.i === FLOW.length - 1) { confetti(120); bubble('I own a business. I have never been more tired.'); }
  });
}

function restart() {
  st.i = 0;
  place(PATH[0], false);
  document.querySelectorAll('.dr-lm').forEach((g) => g.classList.remove('on', 'pop'));
  document.querySelectorAll('.dr-tile').forEach((g) => g.classList.remove('on'));
  bubble('Again? You love pain.');
  show();
}

function show(pop) {
  const i = st.i, f = FLOW[i];
  document.querySelectorAll('.dr-tile').forEach((g) => g.classList.toggle('on', +g.dataset.i <= i));
  document.querySelectorAll('.dr-lm').forEach((g) => {
    const n = +g.dataset.i;
    g.classList.toggle('on', n <= i);
    if (pop && n === i) { g.classList.remove('pop'); g.getBoundingClientRect(); g.classList.add('pop'); }
  });
  const last = i === FLOW.length - 1;
  document.getElementById('drstep').textContent = 'Step ' + (i + 1) + ' of ' + FLOW.length;
  document.getElementById('drtitle').textContent = f.t;
  document.getElementById('drjoke').textContent = JOKES[i];
  const coffee = i * 3 + (i > 10 ? (i - 10) * 4 : 0);
  const sleep = Math.max(3, 8 - Math.floor(i / 3));
  const hair = Math.max(61, 100 - i * 2 - (i > 11 ? (i - 11) * 2 : 0));
  document.getElementById('drstats').textContent = 'Coffee: ' + coffee + ' cups · Sleep: ' + sleep + ' hrs a night · Hair: ' + hair + '%' +
    (last ? ' · Tap to do it all again' : '');
}

let bubbleTimer = 0;
function bubble(text) {
  const el = document.getElementById('drbubble');
  el.textContent = text;
  el.hidden = false;
  el.classList.remove('in'); el.getBoundingClientRect(); el.classList.add('in');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => { el.hidden = true; }, 2200);
}

function confetti(n) {
  const box = document.getElementById('drconf');
  const cols = Object.values(C).map((k) => k[1]);
  let h = '';
  for (let k = 0; k < n; k++) {
    h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + cols[k % cols.length] +
      ';animation-delay:' + (Math.random() * 0.6).toFixed(2) + 's;animation-duration:' + (1.6 + Math.random() * 1.2).toFixed(2) + 's;--r:' + Math.round(Math.random() * 720 - 360) + 'deg"></i>';
  }
  box.innerHTML = h;
  setTimeout(() => { box.innerHTML = ''; }, 3200);
}
