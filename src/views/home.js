/**
 * Home says what Deckard is and shows every part of it at a glance: a headline,
 * a rotating stack of cards (one per part of the site) and five numbered tiles
 * (Find, Screen, Price, Track, Learn) that each play a short demo on a loop.
 * The demo companies are jokes; the industries in the search demo are real rows.
 * It carries no account state except the Operator Assessment button.
 */
import { QS } from '../data/questions.js';
import { art } from '../art.js';
import { $ } from '../ui.js';
import { state } from '../store.js';

let nav = () => {};
export function initHome(opts = {}) { nav = opts.nav || nav; }

const SEARCH_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>';
const DD = [9, 7, 9.5, 9, 7, 9.5, 7, 8, 6.5, 9, 8, 9, 9.5, 9, 10, 9];
const SEARCHES = [
  ['hvac', [['Plumbing, Heating, and Air-Conditioning Contractors', 'Commonly bought']]],
  ['bakeries', [['Retail Bakeries', 'Commonly bought'], ['Commercial Bakeries', 'Commonly bought']]],
  ['flooring', [['Flooring Contractors', 'Commonly bought']]],
];
const COMPANIES = [
  ['Cougar Tail Carpet Cleaning', 'Carpet cleaning · Passed screening', 100, '82.8%', ''],
  ['Dirty Soda Drive-Thru LLC', 'Soda shops · Pricing the deal', 66, '28.4%', ''],
  ['Reid&rsquo;s Discount Due Diligence', 'Consulting · Screening', 33, '6 of 16', ''],
  ['Mic Rogers Vibe Consulting LLC', '&ldquo;Vibes&rdquo; · Failed screening', 100, '31%', 'no'],
  ['Pyramid Scheme Essential Oils', '&ldquo;Wellness&rdquo; · Passed on', 100, 'NO', 'no'],
];

const card = (h) => '<div class="hb-card" aria-hidden="true">' + h + '</div>';
const CARDS = [
  card('<h4>Discover</h4><div class="big">1,057</div><div class="m">industries to search</div>' +
    '<div class="csr">' + SEARCH_ICON + 'bakeries</div><div class="crow"><span>Retail Bakeries</span><span class="star">&#9733;</span></div><div class="crow"><span>Commercial Bakeries</span></div>'),
  card('<h4>Quick rate</h4><div class="big">30 sec</div><div class="m">Score a business on the fly. Nothing saved.</div><div class="dots5"><i class="h"></i><i class="h"></i><i class="h"></i><i class="h"></i><i></i></div>'),
  card('<h4>Industry Scorecard</h4><div class="big">79%</div><div class="m">16 quick checks</div>' +
    '<div class="lines">' + [90, 70, 80, 60, 85].map((w) => '<i><b style="width:' + w + '%"></b></i>').join('') + '</div>'),
  card('<h4>Double Diamond</h4><div class="big">82.8%</div><div class="m">Go Forward: <span class="yes">YES</span></div>' +
    '<div class="mini">' + [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1].map((h) => '<i' + (h ? ' class="h"' : '') + '></i>').join('') + '</div>'),
  card('<h4>Company page</h4><div class="big2">Cougar Tail Carpet</div><div class="m">Carpet cleaning · Provo, UT</div>' +
    '<div class="ph"><span>Phase 1 · Screen</span><b class="yes">Passed</b></div><div class="pbar"><i style="width:100%"></i></div>' +
    '<div class="ph"><span>Phase 2 · Value</span><b>In progress</b></div><div class="pbar"><i style="width:45%"></i></div>'),
  card('<h4>Price the deal</h4><div class="big">28%</div><div class="m">Return on your cash</div>' +
    '<div class="bars">' + [30, 45, 60, 78, 100].map((h) => '<i style="height:' + h + '%"></i>').join('') + '</div>'),
  card('<h4>My companies</h4><div class="big">47</div><div class="m">looked at · 0 bought</div>' +
    '<div class="crow"><span>Cougar Tail Carpet</span><b>82.8%</b></div><div class="crow"><span>Mic Rogers Vibe Consulting</span><b class="no">31%</b></div><div class="crow"><span>Pyramid Scheme Oils</span><b class="no">NO</b></div>'),
  card('<h4>The ETA flow</h4><div class="big">18</div><div class="m">steps, from idea to owner, in 3D</div><div class="steps6"><i></i><i></i><i></i><i></i><i class="d"></i><i class="d"></i></div>'),
  card('<h4>Learn</h4><div class="big">3</div><div class="m">courses · quizzes that stick</div><div class="cq">That&rsquo;s called&hellip;</div><div class="cqa">An earnout</div><div class="cqa ok">Seller financing</div>'),
  card('<h4>Reviews due</h4><div class="big">12</div><div class="m">questions back today</div>' +
    '<div class="crow"><span>Missed it</span><b>Tomorrow</b></div><div class="crow"><span>Got it</span><b>6 days</b></div><div class="crow"><span>Got it again</span><b>Weeks later</b></div>'),
  card('<h4>Operator Assessment</h4><div class="big">74%</div><div class="m">ready to run one · 12 questions</div><div class="opm"><i></i></div>'),
  card('<h4>Every device</h4><div class="big2">Sign in once.</div><div class="m">Google or email. Your work follows you.</div>' +
    '<div class="devs"><span class="d1"></span><span class="hb-dots"><i></i><i></i><i></i></span><span class="d2"></span></div>' +
    '<div class="who2">Signed in as Reid Tileston · 47 companies · 0 bought</div>'),
];

function tiles() {
  return '<div class="hb-bento" id="hbbento">' +
    '<button class="hb-tile w2" data-go="ind">' +
      '<div class="tk">1 · Find</div><h3>Search 1,057 industries.</h3><p>Every U.S. industry, graded for whether a person can actually buy one. Star the ones you like.</p>' +
      '<div class="ui"><div class="sbar">' + SEARCH_ICON + '<span id="hbtype"></span><i class="caret"></i></div><div class="sres" id="hbres"></div></div>' +
    '</button>' +
    '<button class="hb-tile" data-go="rate">' +
      '<div class="tk">2 · Screen</div><h3>Is it worth a closer look?</h3><p>You score the Industry Scorecard and the Double Diamond. Deckard does the class math.</p>' +
      '<div class="ui"><div class="mlab"><span>Industry Scorecard</span><b><span id="hbsc">0</span>%</b></div><div class="scl" id="hbscl">' + '<i></i>'.repeat(16) + '</div></div>' +
      '<div class="ui"><div class="mlab"><span>Double Diamond</span></div><div class="ddg" id="hbddg">' + DD.map((v) => '<i>' + v + '</i>').join('') + '</div></div>' +
      '<div class="gof" id="hbgo">Go Forward: YES</div>' +
    '</button>' +
    '<button class="hb-tile" data-go="irr">' +
      '<div class="tk">3 · Price</div><h3>See what you&rsquo;d earn.</h3><p>Enter the numbers. Deckard works out your cash in, your cash out, and the return.</p>' +
      '<div class="bignum"><span id="hbirr">0.0</span>%<small>return on your cash</small></div>' +
      '<div class="ui prb" id="hbprb"><i></i><i></i><i></i><i></i><i></i></div>' +
    '</button>' +
    '<button class="hb-tile w2" data-go="companies">' +
      '<div class="tk">4 · Track</div><h3>Every business you&rsquo;ve ever looked at.</h3><p>Every one you add is saved with your scores, your numbers and how far you got, on every device you sign in to.</p>' +
      '<div class="ui cos" id="hbcos">' + COMPANIES.map((c) =>
        '<div class="cor"><div><b>' + c[0] + '</b><span>' + c[1] + '</span></div><div class="cob"><i style="--w:' + c[2] + '%"></i></div><em' + (c[4] ? ' class="no"' : '') + '>' + c[3] + '</em></div>').join('') + '</div>' +
      '<div class="ui pf"><div class="av"></div><div><b>Reid Tileston</b><span>47 companies · bought 0 · still &ldquo;in diligence&rdquo;</span></div><span class="hb-dots"><i></i><i></i><i></i></span></div>' +
    '</button>' +
    '<button class="hb-tile w3" data-go="learn">' +
      '<div class="tk">5 · Learn</div><h3>Learn ETA, and make it stick.</h3><p>Short 3D courses, and quizzes that bring each question back sooner if you miss it and later if you get it.</p>' +
      '<div class="lgrid">' +
        '<div class="ui"><div class="mlab"><span>Courses</span></div><div class="shelf">' +
          [['The ETA flow', '#0a84ff,#30d158', 100], ['Scorecard', '#ff375f,#0a84ff', 60], ['Double Diamond', '#bf5af2,#30d158', 20]].map((c) =>
            '<div class="cc"><i style="background:linear-gradient(135deg,' + c[1] + ')"></i><b>' + c[0] + '</b><u><s style="width:' + c[2] + '%"></s></u></div>').join('') +
        '</div></div>' +
        '<div class="ui"><div class="mlab"><span>Quizzes</span></div><div class="qq">A seller will carry part of the price. That&rsquo;s called&hellip;</div>' +
          '<div class="qa">An earnout</div><div class="qa" data-r="1">Seller financing</div><div class="qa">An SBA loan</div>' +
          '<div class="qn" id="hbqn">Correct. Back in 6 days.</div></div>' +
      '</div>' +
    '</button>' +
  '</div>';
}

/** The Operator Assessment lives at the bottom of Home: a test about you, not a company. */
function operatorSection() {
  const n = Object.keys(state.assessment || {}).length, done = n >= QS.length;
  const label = done ? 'See your result' : n ? 'Resume (' + n + ' of ' + QS.length + ')' : 'Start the test';
  return '<div class="hm-op-t">' +
      '<div class="kicker">About you &middot; ' + QS.length + ' questions &middot; 3 minutes</div>' +
      '<h2>The Operator Assessment</h2>' +
      '<p>Are you ready to own and run a business? Answer ' + QS.length + ' quick statements and see where you stand.</p>' +
      '<p class="hm-op-why">Why it matters: when you buy a small business, you become the operator. Banks expect it, and you personally guarantee the loan. Know your weak spots before you buy.</p>' +
      '<button class="btn hm-cta" data-go="assess">' + label + '</button>' +
    '</div>' +
    '<div class="hm-op-art">' + art('operator') + '</div>';
}

/* ── demo loops: each stops on its own once Home is rebuilt or removed ── */
let gen = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const still = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function loop(g, el, body) {
  (async () => { try { while (g === gen && el.isConnected) await body(() => g === gen && el.isConnected); } catch (e) { /* Home went away mid-step */ } })();
}

function countUp(el, to, dec, ms, live) {
  const t0 = performance.now();
  return new Promise((res) => {
    const f = (t) => { if (!live()) return res(); const k = Math.min(1, (t - t0) / ms); el.textContent = (to * k).toFixed(dec); k < 1 ? requestAnimationFrame(f) : res(); };
    requestAnimationFrame(f);
  });
}

function animate(box) {
  const g = ++gen;
  const stage = box.querySelector('#hbstage'), cs = [...stage.children], n = cs.length;
  // Every card sits at a (fractional) distance d from the front, so the stack
  // can follow a finger and coast smoothly instead of jumping card to card.
  const render = (p) => {
    const X = innerWidth >= 900 ? 230 : 74;
    cs.forEach((c, i) => {
      let d = ((i - p) % n + n) % n; if (d > n / 2) d -= n;
      const a = Math.abs(d), s = Math.sign(d);
      let tf, op = 1, br;
      if (a <= 1) {
        tf = 'translateX(' + d * X + 'px) translateY(' + (-6 * (1 - a)) + 'px) translateZ(' + (40 - 130 * a) + 'px) rotateY(' + (-28 * d) + 'deg) rotateZ(' + (6 * d) + 'deg)';
        br = 1 - .58 * a;
      } else {
        const k = Math.min(1, a - 1);
        tf = 'translateX(' + s * (X + k * X * .5) + 'px) translateZ(' + (-90 - 170 * k) + 'px) rotateY(' + (-28 * s) + 'deg) rotateZ(' + (6 * s) + 'deg) scale(' + (1 - .2 * k) + ')';
        op = 1 - k; br = .42 - .12 * k;
      }
      c.style.transform = tf; c.style.opacity = op; c.style.zIndex = Math.round(10 - a * 3);
      c.style.filter = 'brightness(' + br.toFixed(3) + ')';
    });
  };
  const $b = (id) => box.querySelector('#' + id);
  // Reduced motion: show every demo in its finished state, and only the cards' first fan.
  if (still()) {
    render(0);
    $b('hbtype').textContent = SEARCHES[1][0];
    $b('hbres').innerHTML = SEARCHES[1][1].map((r) => '<div class="sr in"><span>' + r[0] + '</span><em class="g">' + r[1] + '</em></div>').join('');
    box.querySelectorAll('#hbscl i,#hbddg i').forEach((i) => i.classList.add('on'));
    $b('hbsc').textContent = '79'; $b('hbgo').classList.add('on'); $b('hbirr').textContent = '28.4';
    [28, 42, 58, 76, 100].forEach((h, i) => { $b('hbprb').children[i].style.height = h + '%'; });
    $b('hbcos').classList.add('in'); box.querySelector('.qa[data-r]').classList.add('ok'); $b('hbqn').classList.add('on');
    return;
  }
  // The stack runs on one animation loop. On its own it glides to the next card
  // every 2.4s. Touch a card and it follows your finger; hold to keep it still.
  // Let go and it settles on the nearest card; a really hard flick sends it
  // spinning, slowing down for about 2 seconds. Then it waits 5s before going
  // on its own again.
  const S = () => (innerWidth >= 900 ? 300 : 170);         // px of drag per card
  let p = 0, v = 0, mode = 'idle', target = 0, tau = 380, resumeAt = 0, nextAt = performance.now() + 2400;
  let pid = null, x0 = 0, y0 = 0, axis = '', p0 = 0, trail = [], last = performance.now();
  const settle = (t, slow) => { target = t; tau = slow ? 380 : 140; mode = 'snap'; };
  const frame = (now) => {
    if (g !== gen || !stage.isConnected) return;
    const dt = Math.min(64, now - last); last = now;
    if (mode === 'coast') {
      p += v * dt; v *= Math.exp(-dt / 800);
      if (Math.abs(v) < 0.004) settle(Math.round(p + v * 140), false);
    } else if (mode === 'snap') {
      p += (target - p) * (1 - Math.exp(-dt / tau));
      if (Math.abs(target - p) < 0.002) { p = target; mode = 'idle'; }
    } else if (mode === 'idle' && now >= resumeAt && now >= nextAt) {
      settle(Math.round(p) + 1, true); nextAt = now + 2400;
    }
    render(p);
    requestAnimationFrame(frame);
  };
  render(0); requestAnimationFrame(frame);
  stage.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.hb-card')) return;   // only a touch right on a card
    mode = 'drag'; pid = e.pointerId; x0 = e.clientX; y0 = e.clientY; axis = ''; p0 = p; v = 0; trail = [[e.clientX, e.timeStamp]];
    try { stage.setPointerCapture(pid); } catch {}
  });
  stage.addEventListener('pointermove', (e) => {
    if (mode !== 'drag' || e.pointerId !== pid) return;
    // Decide once whether this touch is sideways (cards) or up/down (page scroll).
    if (!axis) {
      const ax = Math.abs(e.clientX - x0), ay = Math.abs(e.clientY - y0);
      if (ax < 8 && ay < 8) return;
      axis = ax > ay ? 'x' : 'y';
    }
    if (axis === 'y') return;
    trail.push([e.clientX, e.timeStamp]); while (trail.length > 2 && e.timeStamp - trail[0][1] > 90) trail.shift();
    p = p0 - (e.clientX - x0) / S();
  });
  const letGo = (e) => {
    if (mode !== 'drag' || e.pointerId !== pid) return;
    pid = null;
    // Scrolling the page, or the browser taking the touch over, never flings the
    // cards (a cancelled touch can report a bogus position): settle where it was.
    if (axis !== 'x' || e.type === 'pointercancel') {
      resumeAt = performance.now() + 5000; nextAt = resumeAt + 2400;
      return settle(Math.round(axis === 'x' ? p : p0), false);
    }
    const a = trail[0], dt = e.timeStamp - a[1], vpx = dt > 0 ? (e.clientX - a[0]) / dt : 0;   // px per ms
    resumeAt = performance.now() + 5000; nextAt = resumeAt + 2400;
    // Only a really hard flick spins. Any other swipe moves exactly one card
    // (or snaps back if it barely moved); a long slow drag lands where it is.
    if (Math.abs(vpx) > 3.6) { v = -vpx / S() * 1.6; mode = 'coast'; resumeAt += 2200; nextAt += 2200; return; }
    const moved = p - p0;
    if (Math.abs(moved) > 1.3) return settle(Math.round(p), false);
    const dir = Math.abs(moved) > 0.12 || Math.abs(vpx) > 0.4 ? Math.sign(moved || -vpx) : 0;
    settle(Math.round(p0) + dir, false);
  };
  stage.addEventListener('pointerup', letGo);
  stage.addEventListener('pointercancel', letGo);
  loop(g, $b('hbres'), async (live) => {
    for (const [q, rows] of SEARCHES) {
      if (!live()) return;
      $b('hbtype').textContent = ''; $b('hbres').innerHTML = '';
      for (const ch of q) { $b('hbtype').textContent += ch; await wait(90); }
      $b('hbres').innerHTML = rows.map((r) => '<div class="sr"><span>' + r[0] + '<span class="star">&#9733;</span></span><em class="g">' + r[1] + '</em></div>').join('');
      for (const r of $b('hbres').children) { void r.offsetWidth; r.classList.add('in'); await wait(140); }
      await wait(500); const s = $b('hbres').querySelector('.star'); if (s) s.classList.add('on');
      await wait(1800);
    }
  });
  loop(g, $b('hbscl'), async (live) => {
    const sc = [...$b('hbscl').children], dd = [...$b('hbddg').children];
    sc.concat(dd).forEach((x) => x.classList.remove('on')); $b('hbgo').classList.remove('on'); $b('hbsc').textContent = '0';
    await wait(500);
    for (let i = 0; i < 16 && live(); i++) { sc[i].classList.add('on'); $b('hbsc').textContent = Math.round(79 * (i + 1) / 16); await wait(90); }
    for (let i = 0; i < 16 && live(); i++) { dd[i].classList.add('on'); await wait(100); }
    $b('hbgo').classList.add('on'); await wait(2800);
  });
  loop(g, $b('hbprb'), async (live) => {
    const bs = [...$b('hbprb').children];
    bs.forEach((x) => { x.style.height = '6%'; }); $b('hbirr').textContent = '0.0'; await wait(600);
    [28, 42, 58, 76, 100].forEach((h, i) => setTimeout(() => { bs[i].style.height = h + '%'; }, i * 120));
    await countUp($b('hbirr'), 28.4, 1, 1300, live); await wait(2600);
  });
  loop(g, $b('hbcos'), async () => { $b('hbcos').classList.remove('in'); await wait(400); $b('hbcos').classList.add('in'); await wait(4200); });
  loop(g, $b('hbqn'), async () => {
    const ok = box.querySelector('.qa[data-r]');
    ok.classList.remove('ok'); $b('hbqn').classList.remove('on'); await wait(1600);
    ok.classList.add('ok'); $b('hbqn').classList.add('on'); await wait(2600);
  });
}

export function renderHome() {
  const box = $('#homeintro'); if (!box) return;
  // Home is rebuilt on every save; keep the running demos and only refresh the one live part.
  if (box.querySelector('#hbstage')) {
    const op = box.querySelector('#hmop'); if (op) { op.innerHTML = operatorSection(); wire(op); }
    return;
  }
  box.innerHTML =
    '<section class="hb-hero">' +
      '<div class="hb-kick">Deckard</div>' +
      '<h1 class="hb-h1">The smarter way to buy a small business.</h1>' +
      '<p class="hb-sub">The tools and the know-how to screen it, price it and track it, all in one place.</p>' +
      '<div class="hb-ctas"><button class="btn hm-cta" id="hmadd">Get started</button><button class="btn ghost hm-cta" id="hmhow">See how it works</button></div>' +
      '<div class="hb-stage" id="hbstage" aria-hidden="true">' + CARDS.join('') + '</div>' +
    '</section>' +
    '<h2 class="hb-h2" id="hbhow">Everything you need to buy a business.</h2>' +
    '<p class="hb-h2s">Find it, screen it, price it, track it, and learn how it all works.</p>' +
    tiles() +
    '<section class="hm-op" id="hmop">' + operatorSection() + '</section>' +
    '<p class="tiny hm-foot">Built by Mic Rogers &middot; Course material from Professor Reid Tileston &middot; For education only, not financial advice<br>' +
      '<button class="lnk" id="hmabout">About, sources &amp; terms</button> &middot; Support: <a class="lnk" href="tel:+14699936703">469-993-6703</a></p>';
  wire(box);
  $('#hmadd').onclick = () => $('#newproj').click();
  $('#hmhow').onclick = () => $('#hbhow').scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });
  $('#hmabout').onclick = () => nav('notes');
  animate(box);
}

function wire(root) {
  Array.prototype.forEach.call(root.querySelectorAll('[data-go]'), (b) => { b.onclick = () => nav(b.dataset.go); });
}
