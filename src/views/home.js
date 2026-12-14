/**
 * Home says what Deckard is and how to use it, in as few words as possible, for
 * someone who has never bought a business. It carries no account state: the
 * user's companies live on the Companies page and in the rail.
 */
import { QS } from '../data/questions.js';
import { art, journey } from '../art.js';
import { $ } from '../ui.js';
import { state, SEED_ID } from '../store.js';

let nav = () => {};
let open = () => {};
export function initHome(opts = {}) { nav = opts.nav || nav; open = opts.open || open; }

const DOTS = ['A', 'B', 'C', 'C'].map((g, n) => '<i' + (n === 0 ? ' class="on"' : '') + '>' + g + '</i>').join('');
const CHART = '<svg viewBox="0 0 220 70" preserveAspectRatio="none" aria-hidden="true">' +
  '<path d="M4 60 L48 52 L92 44 L136 34 L180 22 L216 8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<circle cx="216" cy="8" r="6" fill="currentColor"/></svg>';

/** The Operator Assessment lives at the bottom of Home: a test about you, not a company. */
function operatorSection() {
  const n = Object.keys(state.assessment || {}).length, done = n >= QS.length;
  const label = done ? 'See your result' : n ? 'Resume (' + n + ' of ' + QS.length + ')' : 'Start the test';
  return '<section class="hm-op">' +
    '<div class="hm-op-t">' +
      '<div class="kicker">About you &middot; ' + QS.length + ' questions &middot; 3 minutes</div>' +
      '<h2>The Operator Assessment</h2>' +
      '<p>Are you ready to own and run a business? Answer ' + QS.length + ' quick statements and see where you stand.</p>' +
      '<p class="hm-op-why">Why it matters: when you buy a small business, you become the operator. Banks expect it, and you personally guarantee the loan. Know your weak spots before you buy.</p>' +
      '<button class="btn hm-cta" data-go="assess">' + label + '</button>' +
    '</div>' +
    '<div class="hm-op-art">' + art('operator') + '</div>' +
  '</section>';
}

export function renderHome() {
  const box = $('#homeintro'); if (!box) return;
  const hasExample = !!state.companies[SEED_ID];
  box.innerHTML =
    '<section class="hm-hero"><div>' +
      '<div class="kicker"><span class="dotb"></span>Buying a small business</div>' +
      '<h1 class="hm-h1">Should you <span>buy it?</span></h1>' +
      '<p class="hm-sub">Deckard tells you if a business is worth buying, and what to pay.</p>' +
      '<div class="btnrow">' +
        '<button class="btn hm-cta" id="hmadd">Rate a company</button>' +
        (hasExample ? '<button class="btn ghost hm-cta" id="hmex">See an example</button>' : '') +
      '</div>' +
    '</div><div class="hm-heroart">' + art('shop') + '</div></section>' +

    '<div class="hm-jr">' + journey() + '</div>' +

    '<div class="sectitle">How it works</div>' +
    '<div class="hm-steps">' +
      '<button class="hm-step" data-go="companies">' +
        '<div class="hm-vis hm-art">' + art('companies') + '</div>' +
        '<h3>Add a company</h3><p>Name the business you&rsquo;re looking at.</p></button>' +
      '<button class="hm-step" data-go="dd">' +
        '<div class="hm-vis hm-art">' + art('diamond') + '</div>' +
        '<h3>Score it</h3><p>Customers, competitors, team, suppliers.</p></button>' +
      '<button class="hm-step" data-go="irr">' +
        '<div class="hm-vis hm-art">' + art('model') + '</div>' +
        '<h3>Price it</h3><p>Enter the numbers. See your return.</p></button>' +
    '</div>' +

    '<section class="hm-answer">' +
      '<div><h2>Get a clear answer.</h2><p>Buy it, or walk away. And the most you should pay.</p></div>' +
      '<div class="hm-verdict" aria-label="Example result">' +
        '<b class="hm-go">Go forward</b>' +
        '<div class="hm-nums"><span><b>83%</b>Diamond</span><span><b>79%</b>Scorecard</span><span><b>28%</b>Return</span></div>' +
      '</div>' +
    '</section>' +

    operatorSection() +

    '<p class="tiny hm-foot">Built by Mic Rogers &middot; Course material from Professor Reid Tileston &middot; For education only, not financial advice &middot; <button class="lnk" id="hmabout">About, sources &amp; terms</button> &middot; Support: <a class="lnk" href="tel:+14699936703">469-993-6703</a></p>';

  Array.prototype.forEach.call(box.querySelectorAll('[data-go]'), (b) => { b.onclick = () => nav(b.dataset.go); });
  $('#hmadd').onclick = () => $('#newproj').click();
  if ($('#hmex')) $('#hmex').onclick = () => open(SEED_ID);
  $('#hmabout').onclick = () => nav('notes');
}
