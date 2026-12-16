import { art } from './art.js';
import './styles.css';
import { $, $$, esc, markScrollers } from './ui.js';
import { state, loadLocal, saveLocal, connectCloud, disconnectCloud, activeCompany, ensureCompany, clearLearning, clearCompanies, queueProfilePush, flushNow } from './store.js';
import { isConfigured, signInWithGoogle, signOutUser, watchAuth, prepareSignIn, emailSignIn, emailSignUp, sendPasswordReset } from './firebase.js';
import { initModal, openModal, closeModal } from './modal.js';
import { initDealRoad } from './views/dealroad.js';
import { DG_CLASS } from './data/diamond.js';
import { SC_SAMPLE } from './data/scorecard.js';
import { SAMPLE } from './data/questions.js';
import { initAssess, renderQ, scoreA } from './views/assess.js';
import { renderAtlas } from './views/discover.js';
import { initDiamond, renderDD, scoreD, renderDdConfirm } from './views/diamond.js';
import { initScorecard, renderSC } from './views/scorecard.js';
import { initModel, renderInputs, runModel, syncPfromProject, syncEtype, resetModel, setEtype, renderIrrConfirm } from './views/model.js';
import { initHome, renderHome } from './views/home.js';
import { initRail, renderProjects } from './views/rail.js';
import { initReport, renderReport } from './views/report.js';
import { initHub, renderHub } from './views/hub.js';
import { initCompanies, renderCompanies } from './views/companies.js';
import { initFlow, renderFlow } from './views/flow.js';
import { initLogoMark } from './logomark.js';
import { initProfile, renderProfile } from './views/profile.js';
import { renderLearn, resetLearnView, restoreLearnView, finalizePending, openPrimer, startSession } from './views/learn.js';
import { itemsForTrack } from './data/curriculum.js';
import { renderStrips, renderRateTabs } from './views/strip.js';
import { initQuick, renderPicker, renderQSC, renderQDD, renderQPX } from './views/quick.js';
import { touchCompany } from './store.js';

const PANELS = ['home', 'ind', 'companies', 'profile', 'flow', 'sc', 'hub', 'report', 'assess', 'dd', 'irr', 'learn', 'notes', 'ratepick', 'qsc', 'qdd', 'qpx'];

/* Scorecard, Double Diamond and the deal model are three views of one job:
   rating the selected company. The top bar has a single "Rate" entry and the
   three (plus the report) are sub-tabs. 'rate' is not a panel: it opens the
   picker (ratepick), where the person chooses which tool to load. */
const RATE = ['sc', 'dd', 'irr'];
const RATE_GROUP = ['sc', 'dd', 'irr', 'report'];
/* Quick rate's own tools. Opened from the Rate tab, they work on the scratch sheet. */
const QUICK = ['ratepick', 'qsc', 'qdd', 'qpx'];
const QUICK_OF = { sc: 'qsc', dd: 'qdd', irr: 'qpx', report: 'ratepick' };

function go(id, opts) {
  opts = opts || {};
  const ctxBefore = state.prefs.ctx;
  // Which sheet the tool panels show: the Rate tab's own blank one, or a saved
  // company opened from Companies. The top bar's Rate always means quick use.
  if (id === 'rate' || id === 'ratepick') { state.prefs.ctx = 'rate'; id = 'ratepick'; }
  else if (opts.ctx) state.prefs.ctx = opts.ctx;
  else if (opts.fromHistory && history.state && history.state.ctx) state.prefs.ctx = history.state.ctx;
  else if (id === 'hub') state.prefs.ctx = 'company';
  else if (RATE_GROUP.includes(id) && !opts.keepCtx) state.prefs.ctx = 'rate';
  else if (QUICK.includes(id)) state.prefs.ctx = 'rate';
  // In quick rate the full tools are replaced by the quick ones.
  if (state.prefs.ctx === 'rate' && QUICK_OF[id]) id = QUICK_OF[id];
  if (!PANELS.includes(id)) id = 'home';
  // An answer given but not yet rated is still an answer: record it before the
  // quiz is torn down by leaving the panel.
  finalizePending();
  // Each section is a history entry, so the browser's Back button goes to the
  // previous section instead of leaving the site.
  if (!(opts && opts.fromHistory) && !(history.state && history.state.panel === id && !history.state.lv)) {
    try { history.pushState({ panel: id, ctx: state.prefs.ctx }, ''); } catch (e) { /* sandboxed frame */ }
  }
  if (state.prefs.ctx !== ctxBefore) renderAll();
  document.body.dataset.panel = id;
  document.body.dataset.ctx = state.prefs.ctx === 'rate' ? 'rate' : 'company';
  PANELS.forEach((p) => $('#p-' + p).classList.toggle('on', p === id));
  // The phone's Profile tab has no data-go (signed out it starts sign-in instead), so
  // it is matched by data-tab.
  $$('#mainnav button').forEach((b) => {
    const t = b.dataset.go || b.dataset.tab;
    // My Companies is part of the profile now, so the Profile tab stays lit there.
    b.setAttribute('aria-current', (t === id || (t === 'rate' && QUICK.includes(id)) || (t === 'learn' && id === 'flow') || (t === 'companies' && (id === 'hub' || (RATE_GROUP.includes(id) && state.prefs.ctx !== 'rate'))) || (t === 'profile' && (id === 'companies' || id === 'hub' || (RATE_GROUP.includes(id) && state.prefs.ctx !== 'rate')) && getComputedStyle(b).display !== 'none' && !document.querySelector('#mainnav [data-go="companies"]').offsetParent)) ? 'true' : 'false');
  });
  if (RATE.includes(id)) state.prefs.rateTab = id;
  state.prefs.panel = id; saveLocal();
  renderRateTabs();
  if (id === 'ratepick') renderPicker();
  if (id === 'qsc') renderQSC();
  if (id === 'qdd') renderQDD();
  if (id === 'qpx') renderQPX();
  if (id === 'learn') { if (opts && opts.fromHistory) restoreLearnView(opts.lv); else resetLearnView(); renderLearn(); }
  if (id === 'hub') renderHub();
  if (id === 'report') renderReport();
  if (id === 'flow') renderFlow();
  if (id === 'ind') renderAtlas();
  if (id === 'profile') renderProfile();
  // A hidden panel measures zero, so the views' own calls cannot tell whether their
  // tables overflow until the panel is on screen. Re-ask once it is.
  markScrollers();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function refreshDependents() {
  renderProjects(); renderHome(); renderCompanies(); renderStrips();
  if (state.prefs.panel === 'hub') renderHub();
  if (state.prefs.panel === 'report') renderReport();
  if (state.prefs.panel === 'profile') renderProfile();
}

function renderAll() {
  syncPfromProject();
  const p = activeCompany();
  $('#ddwho').textContent = p ? p.name : 'no company selected';
  $('#irrwho').textContent = p ? p.name : 'no company selected';
  renderQ(); scoreA();
  renderDD(); scoreD(); renderSC();
  syncEtype(); renderInputs(); runModel();
  // The two end-of-stage bars. runModel() already refreshes the model's via its
  // onChange, but renderDD/scoreD do not call one — and switching company has to
  // move both, so both are asked explicitly here.
  renderDdConfirm(); renderIrrConfirm();
  renderProjects(); renderHome(); renderCompanies(); renderStrips();
  if (state.prefs.panel === 'learn') renderLearn();
  if (state.prefs.panel === 'hub') renderHub();
  if (state.prefs.panel === 'report') renderReport();
  if (state.prefs.panel === 'profile') renderProfile();
}

function renderAccount() {
  const a = $('#acct'), av = $('#acctav'), lb = $('#acctlbl');
  const signedIn = !!state.user;
  // Signed out: "Sign in" and "Sign up" pills. Signed in: only the round picture.
  a.hidden = !signedIn;
  $('#signin').hidden = signedIn;
  $('#signup').hidden = signedIn;
  $('#navmelbl').textContent = signedIn ? 'Profile' : 'Sign in';
  // Only when on screen: a signed-in profile loads the atlas for its starred industries.
  if (state.prefs.panel === 'profile') renderProfile();
  a.classList.toggle('synced', signedIn && state.sync === 'cloud');
  a.classList.toggle('avonly', signedIn);
  a.classList.toggle('out', !signedIn);
  if (signedIn) {
    const who = (state.user.name || state.user.email || '').trim() || 'Account';
    const initial = who[0].toUpperCase();
    av.innerHTML = state.user.photo
      ? '<img src="' + state.user.photo + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' + initial
      : initial;
    lb.textContent = '';
    a.setAttribute('aria-label', who + ' — profile');
    a.title = who;
  } else {
    av.textContent = '';
    lb.textContent = isConfigured ? 'Sign in' : 'This device';
    a.setAttribute('aria-label', isConfigured ? 'Sign in with Google' : 'Storage');
    a.title = '';
  }
  const box = $('#syncinfo');
  if (box) {
    box.innerHTML = signedIn && state.sync === 'cloud'
      ? '<div class="note ok"><b>Synced to your account.</b> Your saved companies, their scores and models, your assessment, your starred industries and your learning progress are stored against ' + (state.user.email || 'your account') + '. Open this site on any device, sign in with the same account, and it is all there. Nobody else can read it — the security rules scope every document to your user id.</div>'
      : isConfigured
        ? '<div class="note"><b>Saved on this device only.</b> Sign in to sync across your devices. Until then everything lives in this browser: it survives closing the tab, but it will not follow you, and clearing site data erases it.</div>'
        : '<div class="note"><b>Saved on this device only.</b> This build has no Firebase configuration, so sign-in is switched off and everything is stored in this browser. See the README to connect a project and turn on Google sign-in.</div>';
  }
}

// Sign out asks first. Signing out clears this device (store.js disconnectCloud),
// so anything still waiting to upload is sent before the account is let go.
function confirmSignOut() {
  openModal('Sign out?',
    '<p style="color:var(--tx2)">' + esc(state.user && state.user.email || '') + '</p>' +
    '<p style="color:var(--tx2);margin-top:12px">Your work syncs to this account. Signing out removes it from this device, so the next person here sees none of it. Sign in again to get it all back.</p>',
    '<button class="btn ghost sm" data-close>Cancel</button><button class="btn danger sm" id="signout">Sign out</button>');
  $('#signout').onclick = async () => {
    try {
      // Offline, a write never resolves; it waits in the local cache instead.
      await Promise.race([flushNow().catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
      await signOutUser(); closeModal();
    }
    catch (e) {
      openModal('Could not sign out', '<p>Something went wrong while signing out. Check your connection and try again.</p>',
        '<button class="btn ghost sm" data-close>Close</button><button class="btn sm" id="signoutretry">Try again</button>');
      $('#signoutretry').onclick = () => { closeModal(); confirmSignOut(); };
    }
  };
}

// While a sign-in is in flight the button that started it reads "Signing in…"
// with a small spinner, and further clicks are ignored. Google's account chooser
// appears over the page; the page itself never goes away.
let signing = null;
function setSigning(btn) {
  const target = btn.querySelector('.nl') || btn;   // the phone tab bar keeps its icon
  signing = { btn, target, html: target.innerHTML };
  // The phone tab's column is too narrow for words: the spinner alone says it.
  target.innerHTML = target === btn
    ? '<span class="signspin" aria-hidden="true"></span>Signing in…'
    : '<span class="signspin" aria-hidden="true"></span><span class="sr">Signing in…</span>';
  btn.classList.add('signing');
  btn.disabled = true; btn.setAttribute('aria-busy', 'true');
}
function clearSigning() {
  if (!signing) return;
  const { btn, target, html } = signing; signing = null;
  target.innerHTML = html;
  btn.classList.remove('signing');
  btn.disabled = false; btn.removeAttribute('aria-busy');
}

// Google hands back a 96px thumbnail (the URL ends in "=s96-c"). Ask for a 512px
// version instead so the photo stays sharp on the big profile picture and retina screens.
function sharpPhoto(url) {
  if (!url) return url;
  return /googleusercontent\.com/.test(url) ? url.replace(/=s\d+(-c)?$/, '=s512-c') : url;
}

async function googleSignIn(e, opts = {}) {
  if (!isConfigured) {
    openModal('Sign-in is not configured',
      '<p style="color:var(--tx2)">This build has no Firebase project attached, so Google sign-in is switched off and your work is saved in this browser only.</p>' +
      '<p style="color:var(--tx2);margin-top:12px">To turn it on: create a Firebase project, enable the Google provider under Authentication, copy the web config into a <code>.env</code> file, and redeploy. The README walks through it in about ten minutes.</p>');
    return;
  }
  if (state.user) { go('profile'); return; }
  if (signing) return;   // one attempt at a time
  const src = e && e.currentTarget && e.currentTarget.nodeType === 1 ? e.currentTarget : null;
  const btn = src && (!src.closest('#modal') || src.id === 'auth-google') ? src : $('#signin');
  setSigning(btn);
  try {
    await signInWithGoogle({ popup: !!opts.popup });
    clearSigning();
  } catch (err) {
    clearSigning();
    const code = (err && err.code) || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
    if (code === 'gis/needs-click') {
      // Google's in-page chooser could not show (no Google account signed in to
      // this browser, or the browser is pausing it after it was closed), and the
      // original click is too old for the browser to allow Google's window.
      // One more click on this button opens it.
      openModal('Sign in with Google',
        '<p>Continue to choose your Google account. Your work on this device stays as it is.</p>',
        '<button class="btn ghost sm" data-close>Not now</button><button class="btn sm" id="signgo">Continue with Google</button>');
      $('#signgo').onclick = (ev) => { closeModal(); googleSignIn(ev, { popup: true }); };
      return;
    }
    if (code === 'auth/popup-blocked' || code === 'auth/web-storage-unsupported' || code === 'auth/operation-not-supported-in-this-environment') {
      // Some in-app browsers (inside other apps) never let Google's window open.
      // Give a way forward instead of a dead end: email, or a real browser.
      openModal('Google can\u2019t open here',
        '<p>This browser won\u2019t open Google\u2019s sign-in window. Open Deckard in Safari or Chrome to use Google, or sign in with email right here.</p>',
        '<button class="btn ghost sm" id="signmail">Use email</button><button class="btn sm" id="signretry">Try Google again</button>');
      $('#signmail').onclick = () => { closeModal(); openAuth('in'); };
      $('#signretry').onclick = (ev) => { closeModal(); googleSignIn(ev, { popup: true }); };
      return;
    }
    const why = code === 'auth/popup-blocked'
      ? 'Your browser blocked the Google sign-in window. Allow pop-ups for this site, then try again.'
      : code === 'auth/network-request-failed'
        ? 'The sign-in could not reach Google. Check your connection and try again.'
        : code === 'auth/unauthorized-domain'
          ? 'This address is not on the list of sites allowed to sign in. The site owner needs to add it under Authentication → Settings → Authorized domains.'
          : 'Something went wrong while signing in. Your work is still saved on this device.';
    // Known causes are explained in words; only an unknown one shows its code, for support.
    const known = ['auth/popup-blocked', 'auth/network-request-failed', 'auth/unauthorized-domain'].includes(code);
    openModal('Could not sign in',
      '<p style="color:var(--tx2)">' + why + '</p>' + (code && !known ? '<p class="tiny" style="margin-top:10px">' + esc(code) + '</p>' : ''),
      '<button class="btn ghost sm" data-close>Not now</button><button class="btn sm" id="signretry">Try again</button>');
    // The retry click is fresh, so it may open Google's window directly.
    $('#signretry').onclick = (ev) => { closeModal(); googleSignIn(ev, { popup: true }); };
  }
}

// ---------------------------------------------------------------------------
// The sign-in window: Google on top, email and password underneath.
// "Sign up" opens it on Create account, everything else on Sign in.
// ---------------------------------------------------------------------------
const EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17.7 17.7 0 0 1-3.2 4.1M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
const AUTH_ERR = {
  'auth/invalid-credential': 'That email and password do not match an account.',
  'auth/wrong-password': 'That email and password do not match an account.',
  'auth/user-not-found': 'That email and password do not match an account.',
  'auth/invalid-email': 'That email address does not look right.',
  'auth/email-already-in-use': 'An account with this email already exists. Sign in instead, or use "Forgot password?".',
  'auth/weak-password': 'Use at least 8 characters for the password.',
  'auth/too-many-requests': 'Too many tries. Wait a minute, then try again.',
  'auth/network-request-failed': 'Could not reach the server. Check your connection and try again.',
  'auth/missing-password': 'Enter your password.'
};
function handleAccountClick(e) {
  if (!isConfigured) { googleSignIn(e); return; }          // shows the "not configured" note
  if (state.user) { go('profile'); return; }
  const src = e && e.currentTarget;
  openAuth(src && /signup/.test(src.id || '') ? 'up' : 'in');
}
function openAuth(mode, prefill = '') {
  const up = mode === 'up';
  openModal(up ? 'Create your account' : 'Sign in to Deckard',
    '<div class="au">' +
      '<button class="au-google" id="auth-google" type="button">' +
        '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>' +
        '<span>Continue with Google</span></button>' +
      '<div class="au-or"><span>or</span></div>' +
      '<form class="au-form" id="auth-form" novalidate>' +
        (up ? '<label class="au-f"><span>Name</span><input id="au-name" type="text" autocomplete="name" placeholder="Your name"></label>' : '') +
        '<label class="au-f"><span>Email</span><input id="au-email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com" value="' + esc(prefill) + '"></label>' +
        '<label class="au-f"><span>Password</span><span class="au-pw"><input id="au-pass" type="password" autocomplete="' + (up ? 'new-password' : 'current-password') + '" placeholder="' + (up ? 'At least 8 characters' : 'Password') + '">' +
          '<button class="au-eye" id="au-eye" type="button" aria-label="Show password" aria-pressed="false">' + EYE + '</button></span></label>' +
        (up ? '' : '<button class="au-link au-forgot" id="au-forgot" type="button">Forgot password?</button>') +
        '<p class="au-err" id="au-err" role="alert"></p>' +
        '<button class="btn au-go" id="au-go" type="submit">' + (up ? 'Create account' : 'Sign in') + '</button>' +
      '</form>' +
      (up ? '<p class="au-legal">By creating an account you agree to the <button class="au-link" type="button" data-terms>Terms of service and Privacy policy</button>. Deckard is for education only, not financial advice.</p>' : '') +
      '<p class="au-switch">' + (up ? 'Already have an account? ' : 'New to Deckard? ') +
        '<button class="au-link" id="au-switch" type="button">' + (up ? 'Sign in' : 'Create an account') + '</button></p>' +
    '</div>',
    ' ');
  $('#modalfoot').innerHTML = '';
  const err = (t) => { $('#au-err').textContent = t || ''; };
  $('#auth-google').onclick = (ev) => { closeModal(); googleSignIn(ev); };
  $('#au-switch').onclick = () => openAuth(up ? 'in' : 'up', $('#au-email').value.trim());
  $('#au-eye').onclick = () => {
    const f = $('#au-pass'), show = f.type === 'password';
    f.type = show ? 'text' : 'password';
    $('#au-eye').innerHTML = show ? EYE_OFF : EYE;
    $('#au-eye').setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    $('#au-eye').setAttribute('aria-pressed', String(show));
    f.focus();
  };
  // Sends the reset email for whatever is in the Email box. Used by "Forgot password?"
  // and by the "Reset password" button under the already-have-an-account message.
  const sendReset = async () => {
    const email = $('#au-email').value.trim();
    if (!email) { err('Type your email above first.'); $('#au-email').focus(); return; }
    try {
      await sendPasswordReset(email);
      openModal('Check your email', '<p>We sent a link to <b>' + esc(email) + '</b> to set a new password. It can take a minute; check spam too.</p>',
        '<button class="btn sm" id="au-back">Back to sign in</button>');
      $('#au-back').onclick = () => openAuth('in', email);
    } catch (x) { err(AUTH_ERR[x && x.code] || 'Could not send the reset email. Try again.'); }
  };
  if ($('#au-forgot')) $('#au-forgot').onclick = sendReset;
  $('#auth-form').onsubmit = async (ev) => {
    ev.preventDefault(); err('');
    const name = up ? $('#au-name').value.trim() : '';
    const email = $('#au-email').value.trim(), pass = $('#au-pass').value;
    if (up && !name) { err('Enter your name.'); $('#au-name').focus(); return; }
    if (!email) { err('Enter your email.'); $('#au-email').focus(); return; }
    if (!pass) { err('Enter your password.'); $('#au-pass').focus(); return; }
    if (up && pass.length < 8) { err('Use at least 8 characters for the password.'); $('#au-pass').focus(); return; }
    const go2 = $('#au-go'); go2.disabled = true; go2.innerHTML = '<span class="signspin" aria-hidden="true"></span>' + (up ? 'Creating…' : 'Signing in…');
    try {
      if (up) {
        const u = await emailSignUp(name, email, pass);
        // The account was created before its name was set; show the name straight away.
        if (state.user && state.user.uid === u.uid) { state.user.name = name; renderAccount(); renderAll(); }
        openModal('Welcome to Deckard', '<p>Your account is ready. We sent a link to <b>' + esc(email) + '</b> to confirm your email address.</p>',
          '<button class="btn sm" data-close>Got it</button>');
      } else {
        await emailSignIn(email, pass);
        closeModal();
      }
    } catch (x) {
      go2.disabled = false; go2.textContent = up ? 'Create account' : 'Sign in';
      const code = x && x.code;
      if (code === 'auth/email-already-in-use') {
        $('#au-err').innerHTML = 'You already have an account with this email. ' +
          '<button class="au-link" id="au-toin" type="button">Sign in</button> or ' +
          '<button class="au-link" id="au-reset" type="button">reset your password</button>.';
        $('#au-toin').onclick = () => openAuth('in', email);
        $('#au-reset').onclick = sendReset;
      } else if (!up && (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found')) {
        $('#au-err').innerHTML = 'That email and password do not match. ' +
          '<button class="au-link" id="au-reset" type="button">Reset your password</button>';
        $('#au-reset').onclick = sendReset;
      } else err(AUTH_ERR[code] || 'Something went wrong. Try again.');
    }
  };
  setTimeout(() => { const f = $(up ? '#au-name' : '#au-email'); if (f) f.focus(); }, 60);
}

function boot() {
  initModal();
  loadLocal({ g: DG_CLASS, s: SC_SAMPLE });
  delete state.prefs.theme; // Deckard has one look now: always black.

  // Selecting a company re-renders everything that reads the active one.
  const selectCompany = (id) => { if (state.companies[id]) { state.active = id; saveLocal(); renderAll(); } };
  const openCompany = (id, panel) => { selectCompany(id); go(panel || 'hub', { ctx: 'company' }); };
  initHome({ nav: go, open: openCompany });
  initCompanies({ open: openCompany, select: selectCompany });
  initFlow({ nav: go, quiz: (track) => { go('learn'); startSession(itemsForTrack(track), { course: track }); } });
  document.addEventListener('deckard:go', (e) => go(e.detail));
  const goKeep = (id) => go(id, { keepCtx: true });
  initReport({ nav: goKeep });
  initHub({ nav: (id) => go(id, { ctx: 'company' }) });
  // A company opens at its hub, not at its report: the report is one stage of the
  // funnel now, reached from the hub, not the thing a company IS.
  // nav is for the rows' Resume buttons, which jump straight to a stage. They
  // cannot proxy a #mainnav click the way other views do: there is no [data-go]
  // button for the report.
  initRail({ onChange: renderAll, onOpen: () => go('hub', { ctx: 'company' }), nav: (id) => go(id, { ctx: 'company' }) });
  // Views refresh their DEPENDENTS (the rail and the home summary), never the
  // whole tree — re-entering renderAll from inside a view's own render recurses.
  initAssess({ onChange: refreshDependents, queueProfile: () => { saveLocal(); queueProfilePush(); } });
  initDiamond({ onChange: refreshDependents, nav: goKeep });
  initScorecard({ onChange: refreshDependents, nav: goKeep });
  initModel({ onChange: refreshDependents, nav: goKeep });
  initQuick({ onChange: refreshDependents, nav: (id, o) => go(id, o) });

  $$('[data-art]').forEach((e) => { e.innerHTML = art(e.dataset.art); });
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
  // The Rate sub-tabs are re-rendered whenever a score changes, so they are
  // handled by delegation instead of per-button listeners.
  document.addEventListener('click', (e) => { const x = e.target.closest && e.target.closest('[data-showex]'); if (x) { const t = $(x.dataset.showex); if (t) t.click(); } });
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-rtgo]'); if (b) go(b.dataset.rtgo, { keepCtx: true }); });
  $$('[data-modal]').forEach((b) => b.addEventListener('click', () => openPrimer(b.dataset.modal)));
  window.addEventListener('popstate', (e) => { go((e.state && e.state.panel) || 'home', { fromHistory: true, lv: e.state && e.state.lv }); });
  // Leaving the page mid-question must not lose the answer or the schedule.
  const leaving = () => { finalizePending(); saveLocal(); flushNow(); };
  window.addEventListener('pagehide', leaving);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leaving(); });
  document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('[data-ab]'); if (a) { const el = document.getElementById(a.dataset.ab); if (el) el.scrollIntoView({ behavior: 'smooth' }); } });
  document.addEventListener('click', (e) => { const t = e.target.closest && e.target.closest('[data-terms]'); if (t) { closeModal(); go('notes'); setTimeout(() => { const el = document.getElementById('ab-terms'); if (el) el.scrollIntoView(); }, 50); } });
  $('#acct').addEventListener('click', handleAccountClick);
  $('#signin').addEventListener('click', handleAccountClick);
  $('#signup').addEventListener('click', handleAccountClick);
  $('#navme').addEventListener('click', handleAccountClick);
  // Reaching for a sign-in button warms Firebase and Google's sign-in script.
  ['#signin', '#signup', '#navme', '#acct'].forEach((s) => {
    const b = $(s); if (!b) return;
    const warm = () => { if (!state.user) prepareSignIn(); };
    b.addEventListener('pointerenter', warm, { once: true });
    b.addEventListener('focus', warm, { once: true });
  });
  initProfile({ signIn: handleAccountClick, signOut: confirmSignOut });
  $('#homelink').addEventListener('click', () => { go('home'); window.scrollTo(0, 0); });
  initLogoMark();

  // Anything that overwrites work asks first — but only when there is work to
  // overwrite, so an empty page is never interrupted by a pointless question.
  const ask = (title, body, label, fn) => {
    openModal(title, '<p style="color:var(--tx2)">' + body + '</p>',
      '<button class="btn ghost sm" data-close>Cancel</button><button class="btn danger sm" id="askyes">' + label + '</button>');
    $('#askyes').onclick = () => { fn(); closeModal(); };
  };
  const nAns = () => Object.keys(state.assessment).length;
  const nScores = () => { const p = activeCompany(); return p ? Object.keys(p.g || {}).length : 0; };
  const nCard = () => { const p = activeCompany(); return p ? Object.keys(p.s || {}).length : 0; };
  const fillS = () => { const p = ensureCompany(); p.s = { ...SC_SAMPLE }; touchCompany(); renderAll(); };
  const clearS = () => { const p = ensureCompany(); p.s = {}; touchCompany(); renderAll(); };
  const fillA = () => { SAMPLE.forEach((v, i) => (state.assessment[i] = v)); saveLocal(); queueProfilePush(); renderAll(); };
  const clearA = () => { state.assessment = {}; saveLocal(); queueProfilePush(); renderAll(); };
  const fillD = () => { const p = ensureCompany(); p.g = { ...DG_CLASS }; touchCompany(); renderAll(); };
  const clearD = () => { const p = ensureCompany(); p.g = {}; touchCompany(); renderAll(); };
  $('#afill').addEventListener('click', () => (nAns() ? ask('Replace your answers?', 'This overwrites the ' + nAns() + ' answers you have given with a sample profile.', 'Replace', fillA) : fillA()));
  $('#aclear').addEventListener('click', () => { if (nAns()) ask('Clear your answers?', 'This removes all ' + nAns() + ' of your assessment answers.', 'Clear answers', clearA); });
  $('#dfill').addEventListener('click', () => (nScores() ? ask('Replace these scores?', 'This overwrites the ' + nScores() + ' scores on ' + esc((activeCompany() || {}).name) + ' with the example scores.', 'Replace', fillD) : fillD()));
  $('#dclear').addEventListener('click', () => { if (nScores()) ask('Clear these scores?', 'This removes all ' + nScores() + ' scores on ' + esc((activeCompany() || {}).name) + '.', 'Clear scores', clearD); });
  $('#sfill').addEventListener('click', () => (nCard() ? ask('Replace these scores?', 'This overwrites the ' + nCard() + ' scorecard scores on ' + esc((activeCompany() || {}).name) + ' with the example scores.', 'Replace', fillS) : fillS()));
  $('#sclear').addEventListener('click', () => { if (nCard()) ask('Clear these scores?', 'This removes all ' + nCard() + ' scorecard scores on ' + esc((activeCompany() || {}).name) + '.', 'Clear scores', clearS); });
  $('#ireset').addEventListener('click', () => ask('Reset the model?', 'This puts every assumption for ' + esc((activeCompany() || {}).name || 'this company') + ' back to the worked example.', 'Reset', () => { resetModel(); renderAll(); }));
  $$('#etype button').forEach((b) => b.addEventListener('click', () => { setEtype(b.dataset.t); renderAll(); }));
  initDealRoad();
  $('#resetall')?.addEventListener('click', () => {
    openModal('Clear everything',
      '<p style="color:var(--tx2)">This removes every saved company, your assessment and your learning progress from this browser' +
      (state.sync === 'cloud' ? ' and from your account' : '') + '. It cannot be undone.</p>',
      '<button class="btn ghost sm" data-close>Cancel</button><button class="btn danger sm" id="wipeyes">Clear everything</button>');
    $('#wipeyes').onclick = () => {
      clearCompanies();
      state.assessment = {}; clearLearning();
      ensureCompany(); touchCompany(); queueProfilePush();
      saveLocal(); renderAll(); closeModal(); go('home');
    };
  });

  renderAll();
  renderAccount();
  try { history.replaceState({ panel: state.prefs.panel || 'home', ctx: state.prefs.ctx }, ''); } catch (e) { /* sandboxed frame */ }
  // Signed in last time: hide the signed-out pills and profile until Firebase
  // answers, so a reload does not flash the signed-out page first.
  const AUTH_HINT = 'deckard:signedin';
  let hinted = false;
  try { hinted = isConfigured && localStorage.getItem(AUTH_HINT) === '1'; } catch (e) { /* storage blocked */ }
  const authSettled = () => document.body.classList.remove('authwait');
  if (hinted) { document.body.classList.add('authwait'); setTimeout(authSettled, 4000); }
  go(state.prefs.panel || 'home', { keepCtx: true });

  // Auth is optional and always late. The app is fully usable before it answers.
  watchAuth(async (user) => {
    try { if (user) localStorage.setItem(AUTH_HINT, '1'); else localStorage.removeItem(AUTH_HINT); } catch (e) { /* storage blocked */ }
    authSettled();
    if (user) {
      const viaPassword = (user.providerData || []).some((p) => p.providerId === 'password') &&
        !(user.providerData || []).some((p) => p.providerId === 'google.com');
      state.user = { uid: user.uid, name: user.displayName || (state.user && state.user.uid === user.uid ? state.user.name : null),
        email: user.email, photo: sharpPhoto(user.photoURL), since: user.metadata && user.metadata.creationTime,
        unverified: viaPassword && !user.emailVerified };
      renderAccount();
      await connectCloud(user);
    } else {
      disconnectCloud();
    }
    renderAccount(); renderAll();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
