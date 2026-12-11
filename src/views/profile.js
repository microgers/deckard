/**
 * The profile panel. A placeholder for now: who is signed in, a way to sign out,
 * and the door to My Companies (which left the top bar). The full profile page
 * is built on top of this later.
 */
import { $, esc } from '../ui.js';
import { state } from '../store.js';

let signIn = () => {};
let signOut = () => {};
export function initProfile(opts = {}) { signIn = opts.signIn || signIn; signOut = opts.signOut || signOut; }

export function renderProfile() {
  const root = $('#pfroot'); if (!root) return;
  const u = state.user;
  if (!u) {
    root.innerHTML =
      '<div class="pf-card">' +
        '<h1 class="big">Your profile</h1>' +
        '<p class="lede">Sign in to keep your companies, scores and learning in one place on every device.</p>' +
        '<div class="btnrow"><button class="btn" id="pfsignin">Sign in</button>' +
        '<button class="btn ghost" data-pfgo="companies">My Companies</button></div>' +
      '</div>';
    $('#pfsignin').onclick = (e) => signIn(e);
  } else {
    const who = (u.name || u.email || 'Account').trim();
    const initial = esc(who[0].toUpperCase());
    root.innerHTML =
      '<div class="pf-card">' +
        '<div class="pf-av">' + (u.photo ? '<img src="' + esc(u.photo) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + initial + '</div>' +
        '<h1 class="big">' + esc(who) + '</h1>' +
        (u.email && u.email !== who ? '<p class="lede">' + esc(u.email) + '</p>' : '') +
        '<div class="btnrow"><button class="btn" data-pfgo="companies">My Companies</button>' +
        '<button class="btn ghost" id="pfsignout">Sign out</button></div>' +
      '</div>';
    $('#pfsignout').onclick = () => signOut();
  }
  root.querySelectorAll('[data-pfgo]').forEach((b) => {
    b.onclick = () => document.dispatchEvent(new CustomEvent('deckard:go', { detail: b.dataset.pfgo }));
  });
}
