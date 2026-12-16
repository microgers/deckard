/**
 * The profile page. Laid out like a brokerage profile: a large centred picture
 * and name, a line of big figures, then plain full-width sections with simple
 * rows — the companies you have looked into, the industries you starred in
 * Discover, and how far you are through each course.
 *
 * Nothing here is new data. The company cards are My Companies' own renderer,
 * the starred industries are Discover's shortlist, and the course progress is
 * Learn's own count.
 */
import { $, esc } from '../ui.js';
import { state, SEED_ID } from '../store.js';
import { art } from '../art.js';
import { renderCompanyList } from './companies.js';
import { starredIndustries, starredCount, openIndustry } from './discover.js';
import { learnSummary, openCourseFrom } from './learn.js';
import { resendVerification, refreshUser } from '../firebase.js';

let signIn = () => {};
let signOut = () => {};
export function initProfile(opts = {}) { signIn = opts.signIn || signIn; signOut = opts.signOut || signOut; }

const go = (id) => document.dispatchEvent(new CustomEvent('deckard:go', { detail: id }));
const CHEV = '<svg class="pf-chev" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>';

function memberSince(u) {
  const t = u && u.since ? new Date(u.since) : null;
  if (!t || isNaN(t)) return '';
  return 'Member since ' + t.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function signedOut(root) {
  root.innerHTML =
    '<div class="pf pf-out">' +
      '<div class="pf-outart">' + art('companies') + '</div>' +
      '<h1 class="big">Your profile</h1>' +
      '<p class="pf-outtx">Sign in to keep your companies, starred industries and learning progress in your account, on every device you sign in on.</p>' +
      // Same order and emphasis as the header: Sign in dark, Sign up blue.
      '<div class="pf-outbtns"><button class="btn ghost" id="pfsignin">Sign in</button>' +
      '<button class="btn" id="pfsignup">Sign up</button></div>' +
      '<p class="pf-outnote">Anything you did on this device while signed out joins your account when you sign in. When you sign out, your work leaves this device and stays in your account.</p>' +
    '</div>';
  $('#pfsignin').onclick = (e) => signIn(e);
  $('#pfsignup').onclick = (e) => signIn(e);
}

function industriesHTML(list) {
  if (!list.length) {
    return '<div class="pf-empty"><div class="pf-emptyart">' + art('industries') + '</div>' +
      '<p>No starred industries yet. Tap the &#9734; on any industry in Discover to keep it here.</p>' +
      '<button class="btn" data-pfgo="ind">Go to Discover</button></div>';
  }
  return '<div class="pf-rows">' + list.map((r) =>
    '<button class="pf-row" data-ind="' + esc(r.c) + '">' +
      '<span class="pf-rmain"><b>' + esc(r.t) + '</b><small>' + esc(r.sec) + '</small></span>' +
      '<span class="pf-grade g-' + esc(r.g) + '"><span class="dot"></span>' + esc(r.grade) + '</span>' + CHEV +
    '</button>').join('') + '</div>';
}

function signedIn(root, u) {
  const who = (u.name || u.email || '').trim() || 'Account';
  const initial = esc(who[0].toUpperCase());
  const since = memberSince(u);
  const ls = learnSummary();
  // The built-in worked example is not one of yours, so it is not counted.
  const nCo = Object.keys(state.companies).filter((id) => id !== SEED_ID).length;
  const nInd = starredCount();
  const stat = (v, l) => '<div class="pf-stat"><b>' + v + '</b><span>' + l + '</span></div>';

  root.innerHTML =
    '<div class="pf">' +
      '<header class="pf-top">' +
        '<div class="pf-av">' + (u.photo ? '<img src="' + esc(u.photo) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + initial + '</div>' +
        '<h1 class="pf-name">' + esc(who) + '</h1>' +
        (u.email && u.email !== who ? '<p class="pf-email">' + esc(u.email) + '</p>' : '') +
        (since ? '<p class="pf-since">' + since + '</p>' : '') +
        (u.unverified ? '<div class="pf-verify" id="pfverify"><span>Confirm your email: we sent a link to ' + esc(u.email) + '.</span>' +
          '<button class="au-link" id="pfresend">Resend</button><button class="au-link" id="pfdone">I confirmed it</button></div>' : '') +
        '<button class="btn ghost sm" id="pfsignout">Sign out</button>' +
      '</header>' +
      '<div class="pf-stats">' +
        stat(nCo, nCo === 1 ? 'Company' : 'Companies') +
        stat(nInd, nInd === 1 ? 'Industry starred' : 'Industries starred') +
        stat(Math.round(ls.overall * 100) + '%', 'Learned') +
        stat(ls.finished + '<i> / ' + ls.courses.length + '</i>', 'Courses finished') +
      '</div>' +
      '<section class="pf-sec">' +
        '<div class="pf-sh"><h2>My companies</h2><button class="pf-more" data-pfgo="companies">See all' + CHEV + '</button></div>' +
        '<div id="pfco"></div>' +
      '</section>' +
      '<section class="pf-sec">' +
        '<div class="pf-sh"><h2>Starred industries</h2>' + (nInd ? '<button class="pf-more" data-pfgo="ind">Discover' + CHEV + '</button>' : '') + '</div>' +
        '<div id="pfind">' + (nInd ? '<p class="pf-load">Loading your industries&hellip;</p>' : industriesHTML([])) + '</div>' +
      '</section>' +
      '<section class="pf-sec">' +
        '<div class="pf-sh"><h2>Learning</h2><button class="pf-more" data-pfgo="learn">All courses' + CHEV + '</button></div>' +
        '<div class="pf-rows">' + ls.courses.map((c) => {
          const p = Math.round(c.pct * 100);
          return '<button class="pf-row pf-course" data-course="' + esc(c.id) + '">' +
            '<span class="pf-rmain"><b>' + esc(c.name) + '</b><small>' + esc(c.topic) + '</small></span>' +
            '<span class="pf-cbar" aria-hidden="true"><i style="width:' + p + '%"></i></span>' +
            '<span class="pf-pct">' + (c.pct >= 1 ? 'Done' : p + '%') + '</span>' + CHEV +
          '</button>';
        }).join('') + '</div>' +
        '<div class="pf-foot"><button class="btn" data-pfgo="learn">Go to Learn</button></div>' +
      '</section>' +
    '</div>';

  $('#pfsignout').onclick = () => signOut();
  if ($('#pfresend')) $('#pfresend').onclick = async (e) => {
    try { await resendVerification(); e.target.textContent = 'Sent'; } catch (x) { e.target.textContent = 'Try again later'; }
    e.target.disabled = true;
  };
  if ($('#pfdone')) $('#pfdone').onclick = async (e) => {
    const fresh = await refreshUser().catch(() => null);
    if (fresh && fresh.emailVerified) { u.unverified = false; $('#pfverify').remove(); }
    else e.target.textContent = 'Not confirmed yet';
  };
  renderCompanyList($('#pfco'), { compact: true });
  if (nInd) {
    starredIndustries().then((list) => {
      const box = $('#pfind'); if (box) box.innerHTML = industriesHTML(list);
    }).catch(() => {
      const box = $('#pfind'); if (box) box.innerHTML = '<p class="pf-load">Could not load your industries. Check your connection and try again.</p>';
    });
  }
}

export function renderProfile() {
  const root = $('#pfroot'); if (!root) return;
  if (state.user) signedIn(root, state.user); else signedOut(root);
  if (root.dataset.wired) return;
  root.dataset.wired = '1';
  // One listener for every row and link, so re-rendering never stacks handlers.
  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-pfgo],[data-ind],[data-course]'); if (!t) return;
    if (t.dataset.pfgo) go(t.dataset.pfgo);
    else if (t.dataset.ind) openIndustry(t.dataset.ind);
    else if (t.dataset.course) openCourseFrom(t.dataset.course);
  });
}
