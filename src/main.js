import { art, constructionBanner } from './art.js';
import './styles.css';
import { $, $$, esc, markScrollers } from './ui.js';
import { state, loadLocal, saveLocal, connectCloud, disconnectCloud, activeCompany, ensureCompany, clearLearning, clearCompanies, queueProfilePush, flushNow } from './store.js';
import { isConfigured, signInWithGoogle, signOutUser, watchAuth, prepareSignIn } from './firebase.js';
import { initModal, openModal, closeModal } from './modal.js';
import { DG_CLASS } from './data/diamond.js';
import { SC_SAMPLE } from './data/scorecard.js';
import { SAMPLE } from './data/questions.js';
import { initAssess, renderQ, scoreA } from './views/assess.js';
import { renderAtlas } from './views/atlas.js';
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
import { touchCompany } from './store.js';

const PANELS = ['home', 'ind', 'companies', 'profile', 'flow', 'sc', 'hub', 'report', 'assess', 'dd', 'irr', 'learn', 'notes'];

/* Scorecard, Double Diamond and the deal model are three views of one job:
   rating the selected company. The top bar has a single "Rate" entry and the
   three (plus the report) are sub-tabs. 'rate' is not a panel: it resolves to
   whichever of the three was open last. */
const RATE = ['sc', 'dd', 'irr'];
const RATE_GROUP = ['sc', 'dd', 'irr', 'report'];

function go(id, opts) {
  if (id === 'rate') id = RATE.includes(state.prefs.rateTab) ? state.prefs.rateTab : 'sc';
  if (!PANELS.includes(id)) id = 'home';
  // An answer given but not yet rated is still an answer: record it before the
  // quiz is torn down by leaving the panel.
  finalizePending();
  // Each section is a history entry, so the browser's Back button goes to the
  // previous section instead of leaving the site.
  if (!(opts && opts.fromHistory) && !(history.state && history.state.panel === id && !history.state.lv)) {
    try { history.pushState({ panel: id }, ''); } catch (e) { /* sandboxed frame */ }
  }
  document.body.dataset.panel = id;
  PANELS.forEach((p) => $('#p-' + p).classList.toggle('on', p === id));
  // The phone's Profile tab has no data-go (signed out it starts sign-in instead), so
  // it is matched by data-tab.
  $$('#mainnav button').forEach((b) => {
    const t = b.dataset.go || b.dataset.tab;
    // My Companies is part of the profile now, so the Profile tab stays lit there.
    b.setAttribute('aria-current', (t === id || (t === 'rate' && RATE_GROUP.includes(id)) || (t === 'learn' && id === 'flow') || (t === 'profile' && id === 'companies')) ? 'true' : 'false');
  });
  if (RATE.includes(id)) state.prefs.rateTab = id;
  state.prefs.panel = id; saveLocal();
  renderRateTabs();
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
      ? '<div class="note ok"><b>Synced to your Google account.</b> Your saved companies, their scores and models, your assessment and your learning progress are stored against ' + (state.user.email || 'your account') + '. Open this site on any device, sign in with the same account, and it is all there. Nobody else can read it — the security rules scope every document to your user id.</div>'
      : isConfigured
        ? '<div class="note"><b>Saved on this device only.</b> Sign in with Google to sync across your devices. Until then everything lives in this browser: it survives closing the tab, but it will not follow you, and clearing site data erases it.</div>'
        : '<div class="note"><b>Saved on this device only.</b> This build has no Firebase configuration, so sign-in is switched off and everything is stored in this browser. See the README to connect a project and turn on Google sign-in.</div>';
  }
}

// Sign out asks first, as it always has. The local copy on this device stays.
function confirmSignOut() {
  openModal('Sign out?',
    '<p style="color:var(--tx2)">' + esc(state.user && state.user.email || '') + '</p>' +
    '<p style="color:var(--tx2);margin-top:12px">Your work syncs to this account. Signing out leaves the local copy on this device untouched.</p>',
    '<button class="btn ghost sm" data-close>Cancel</button><button class="btn danger sm" id="signout">Sign out</button>');
  $('#signout').onclick = async () => {
    try { await signOutUser(); closeModal(); }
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

async function handleAccountClick(e, opts = {}) {
  if (!isConfigured) {
    openModal('Sign-in is not configured',
      '<p style="color:var(--tx2)">This build has no Firebase project attached, so Google sign-in is switched off and your work is saved in this browser only.</p>' +
      '<p style="color:var(--tx2);margin-top:12px">To turn it on: create a Firebase project, enable the Google provider under Authentication, copy the web config into a <code>.env</code> file, and redeploy. The README walks through it in about ten minutes.</p>');
    return;
  }
  if (state.user) { go('profile'); return; }
  if (signing) return;   // one attempt at a time
  const src = e && e.currentTarget && e.currentTarget.nodeType === 1 ? e.currentTarget : null;
  const btn = src && !src.closest('#modal') ? src : $('#signin');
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
      $('#signgo').onclick = (ev) => { closeModal(); handleAccountClick(ev, { popup: true }); };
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
    $('#signretry').onclick = (ev) => { closeModal(); handleAccountClick(ev, { popup: true }); };
  }
}

function boot() {
  initModal();
  loadLocal({ g: DG_CLASS, s: SC_SAMPLE });
  delete state.prefs.theme; // Deckard has one look now: always black.

  // Selecting a company re-renders everything that reads the active one.
  const selectCompany = (id) => { if (state.companies[id]) { state.active = id; saveLocal(); renderAll(); } };
  const openCompany = (id, panel) => { selectCompany(id); go(panel || 'hub'); };
  initHome({ nav: go, open: openCompany });
  initCompanies({ open: openCompany, select: selectCompany });
  initFlow({ nav: go, quiz: (track) => { go('learn'); startSession(itemsForTrack(track), { course: track }); } });
  document.addEventListener('deckard:go', (e) => go(e.detail));
  initReport({ nav: go });
  initHub({ nav: go });
  // A company opens at its hub, not at its report: the report is one stage of the
  // funnel now, reached from the hub, not the thing a company IS.
  // nav is for the rows' Resume buttons, which jump straight to a stage. They
  // cannot proxy a #mainnav click the way other views do: there is no [data-go]
  // button for the report.
  initRail({ onChange: renderAll, onOpen: () => go('hub'), nav: go });
  // Views refresh their DEPENDENTS (the rail and the home summary), never the
  // whole tree — re-entering renderAll from inside a view's own render recurses.
  initAssess({ onChange: refreshDependents, queueProfile: () => { saveLocal(); queueProfilePush(); } });
  initDiamond({ onChange: refreshDependents, nav: go });
  initScorecard({ onChange: refreshDependents, nav: go });
  initModel({ onChange: refreshDependents, nav: go });

  $$('[data-art]').forEach((e) => { e.innerHTML = art(e.dataset.art); });
  // The under-construction banner heads the main pages.
  ['p-home', 'p-ind', 'p-companies', 'p-assess', 'p-sc', 'p-dd', 'p-irr', 'p-report'].forEach((id) => {
    const sec = document.getElementById(id); if (sec) sec.insertAdjacentHTML('afterbegin', constructionBanner());
  });
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
  // The Rate sub-tabs are re-rendered whenever a score changes, so they are
  // handled by delegation instead of per-button listeners.
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-rtgo]'); if (b) go(b.dataset.rtgo); });
  $$('[data-modal]').forEach((b) => b.addEventListener('click', () => openPrimer(b.dataset.modal)));
  window.addEventListener('popstate', (e) => { go((e.state && e.state.panel) || 'home', { fromHistory: true, lv: e.state && e.state.lv }); });
  // Leaving the page mid-question must not lose the answer or the schedule.
  const leaving = () => { finalizePending(); saveLocal(); flushNow(); };
  window.addEventListener('pagehide', leaving);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leaving(); });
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
  $('#resetall').addEventListener('click', () => {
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
  try { history.replaceState({ panel: state.prefs.panel || 'home' }, ''); } catch (e) { /* sandboxed frame */ }
  // Signed in last time: hide the signed-out pills and profile until Firebase
  // answers, so a reload does not flash the signed-out page first.
  const AUTH_HINT = 'deckard:signedin';
  let hinted = false;
  try { hinted = isConfigured && localStorage.getItem(AUTH_HINT) === '1'; } catch (e) { /* storage blocked */ }
  const authSettled = () => document.body.classList.remove('authwait');
  if (hinted) { document.body.classList.add('authwait'); setTimeout(authSettled, 4000); }
  go(state.prefs.panel || 'home');

  // Auth is optional and always late. The app is fully usable before it answers.
  watchAuth(async (user) => {
    try { if (user) localStorage.setItem(AUTH_HINT, '1'); else localStorage.removeItem(AUTH_HINT); } catch (e) { /* storage blocked */ }
    authSettled();
    if (user) {
      state.user = { uid: user.uid, name: user.displayName, email: user.email, photo: sharpPhoto(user.photoURL), since: user.metadata && user.metadata.creationTime };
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
