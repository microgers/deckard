/**
 * Home says what Deckard is and how to use it, in as few words as possible, for
 * someone who has never bought a business. It carries no account state: the
 * user's companies live on the Companies page and in the rail.
 */
import { $ } from '../ui.js';
import { state, SEED_ID } from '../store.js';

let nav = () => {};
let open = () => {};
export function initHome(opts = {}) { nav = opts.nav || nav; open = opts.open || open; }

const DOTS = ['A', 'B', 'C', 'C'].map((g, n) => '<i' + (n === 0 ? ' class="on"' : '') + '>' + g + '</i>').join('');
const CHART = '<svg viewBox="0 0 220 70" preserveAspectRatio="none" aria-hidden="true">' +
  '<path d="M4 60 L48 52 L92 44 L136 34 L180 22 L216 8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<circle cx="216" cy="8" r="6" fill="currentColor"/></svg>';

export function renderHome() {
  const box = $('#homeintro'); if (!box) return;
  const hasExample = !!state.companies[SEED_ID];
  box.innerHTML =
    '<section class="hm-hero">' +
      '<div class="kicker"><span class="dotb"></span>Buying a small business</div>' +
      '<h1 class="hm-h1">Should you <span>buy it?</span></h1>' +
      '<p class="hm-sub">Deckard tells you if a business is worth buying, and what to pay.</p>' +
      '<div class="btnrow">' +
        '<button class="btn hm-cta" id="hmadd">Rate a company</button>' +
        (hasExample ? '<button class="btn ghost hm-cta" id="hmex">See an example</button>' : '') +
      '</div>' +
    '</section>' +

    '<div class="sectitle">How it works</div>' +
    '<div class="hm-steps">' +
      '<button class="hm-step" data-go="companies">' +
        '<div class="hm-vis"><span class="hm-input">Cascade Septic &amp; Drain<b>+</b></span></div>' +
        '<h3>Add a company</h3><p>Name the business you&rsquo;re looking at.</p></button>' +
      '<button class="hm-step" data-go="dd">' +
        '<div class="hm-vis"><span class="hm-dots">' + DOTS + '</span></div>' +
        '<h3>Score it</h3><p>Customers, competitors, team, suppliers.</p></button>' +
      '<button class="hm-step" data-go="irr">' +
        '<div class="hm-vis hm-chart">' + CHART + '<b>28%<small>a year</small></b></div>' +
        '<h3>Price it</h3><p>Enter the numbers. See your return.</p></button>' +
    '</div>' +

    '<section class="hm-answer">' +
      '<div><h2>Get a clear answer.</h2><p>Buy it, or walk away. And the most you should pay.</p></div>' +
      '<div class="hm-verdict" aria-label="Example result">' +
        '<span class="hm-tag">Example</span>' +
        '<b class="hm-go">Go forward</b>' +
        '<div class="hm-nums"><span><b>83%</b>Diamond</span><span><b>79%</b>Scorecard</span><span><b>28%</b>Return</span></div>' +
      '</div>' +
    '</section>' +

    '<div class="sectitle">Also here</div>' +
    '<div class="hm-more">' +
      '<button class="hm-tile" data-go="companies"><h3>My Companies</h3><p>Every business you&rsquo;ve rated, saved.</p></button>' +
      '<button class="hm-tile" data-go="sc"><h3>Industry Scorecard</h3><p>Sixteen quick checks, 1 to 5.</p></button>' +
      '<button class="hm-tile" data-go="flow"><h3>The ETA flow</h3><p>Every step of buying a business, walked through.</p></button>' +
      '<button class="hm-tile" data-go="learn"><h3>Learn</h3><p>Short lessons. Quick quizzes.</p></button>' +
      '<button class="hm-tile" data-go="assess"><h3>Rate yourself</h3><p>Optional. Are you built to own one?</p></button>' +
    '</div>' +
    (state.user ? '' :
      '<div class="hm-sign"><span>Sign in to keep your companies on every device.</span>' +
      '<button class="btn ghost sm" id="hmsign">Sign in with Google</button></div>') +
    '<p class="tiny hm-eta"><button class="lnk" id="hmabout">About, sources and your account</button></p>' +
    '<p class="tiny hm-eta" style="margin-top:8px"><b>New to this?</b> Buying an existing business instead of starting one is called ETA, ' +
    'entrepreneurship through acquisition. <button class="lnk" id="hmlearn">Walk the flow</button>.</p>';

  Array.prototype.forEach.call(box.querySelectorAll('[data-go]'), (b) => { b.onclick = () => nav(b.dataset.go); });
  $('#hmadd').onclick = () => $('#newproj').click();
  if ($('#hmex')) $('#hmex').onclick = () => open(SEED_ID);
  if ($('#hmsign')) $('#hmsign').onclick = () => $('#acct').click();
  $('#hmabout').onclick = () => nav('notes');
  $('#hmlearn').onclick = () => nav('flow');
}
