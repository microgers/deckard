/**
 * Firebase is OPTIONAL. With no config in the environment the app runs fully on
 * browser storage and never loads the SDK at all.
 *
 * The values below are not secrets — they are compiled into the public bundle
 * and anyone can read them. Google says so directly:
 * https://firebase.google.com/docs/projects/api-keys
 * What protects the data is firestore.rules, evaluated server-side against a
 * verified ID token.
 */

// import.meta.env exists under Vite; guard so the module graph also imports
// cleanly under plain Node for the test suite.
const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};

const cfg = {
  apiKey:            env.VITE_FIREBASE_API_KEY,
  authDomain:        env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             env.VITE_FIREBASE_APP_ID
};

export const isConfigured = Boolean(cfg.apiKey && cfg.projectId && cfg.appId);

let mods = null;
async function load() {
  if (mods) return mods;
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import('firebase/app'), import('firebase/auth'), import('firebase/firestore')
  ]);
  const app = initializeApp(cfg);
  // Offline cache, current API. enableIndexedDbPersistence() is deprecated.
  // initializeFirestore must run before any getFirestore() call for this app.
  let db;
  try {
    db = fs.initializeFirestore(app, {
      localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() })
    });
  } catch {
    db = fs.getFirestore(app);   // already initialized, or IndexedDB unavailable
  }
  mods = { app, db, auth: auth.getAuth(app), a: auth, fs };
  return mods;
}

export async function getAuthApi() {
  if (!isConfigured) return null;
  try { return await load(); } catch (e) { console.warn('Firebase failed to load', e); return null; }
}

// ---------------------------------------------------------------------------
// Signing in without leaving the site.
//
// First choice: Google Identity Services (GIS) with FedCM. The browser draws
// Google's account chooser as a small sheet OVER this page; nothing navigates,
// no new tab opens. GIS hands back a Google ID token, which Firebase accepts
// through signInWithCredential.
// Fallback: the old signInWithPopup, used whenever the in-page prompt cannot
// show (browser without FedCM, no Google account signed in to the browser, the
// browser's cooldown after the prompt was closed, this origin not authorized on
// the OAuth client, the GIS script failing to load). Sign-in never breaks.
//
// The OAuth Web client ID is public — it is printed into every Google sign-in
// page — so it lives here as a constant. VITE_GOOGLE_CLIENT_ID overrides it for
// another Firebase project. It is the "Web client (auto created by Google
// Service)" that Firebase's Google provider already uses, so the ID tokens it
// issues are ones Firebase will accept.
// ---------------------------------------------------------------------------
const GOOGLE_CLIENT_ID = env.VITE_GOOGLE_CLIENT_ID ||
  (cfg.projectId === 'deckard-workbench'
    ? '1084211170901-fdeorifu1bqsbf767gf0ap6vovffpnan.apps.googleusercontent.com'
    : '');

let gisLoading = null;
function loadGis() {
  if (typeof window === 'undefined' || !GOOGLE_CLIENT_ID) return Promise.reject(new Error('gis/unavailable'));
  if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve(window.google.accounts.id);
  if (gisLoading) return gisLoading;
  gisLoading = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => (window.google && window.google.accounts && window.google.accounts.id)
      ? resolve(window.google.accounts.id) : reject(new Error('gis/unavailable'));
    s.onerror = () => { gisLoading = null; s.remove(); reject(new Error('gis/unavailable')); };
    document.head.appendChild(s);
  });
  return gisLoading;
}

// Warm both libraries when the pointer reaches a sign-in button, so the click
// itself has nothing left to download. That keeps the click's "user activation"
// alive in case the popup fallback is needed (browsers only allow a popup within
// a few seconds of a real click).
export function prepareSignIn() {
  if (!isConfigured) return;
  getAuthApi();
  loadGis().catch(() => {});
}

// GIS has one global callback; the attempt in flight parks its resolver here.
let gisWaiter = null;
let gisReady = false;
async function gisSignIn(m) {
  const id = await loadGis();
  if (!gisReady) {
    id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      use_fedcm_for_prompt: true,
      auto_select: false,
      cancel_on_tap_outside: true,
      itp_support: true,
      context: 'signin',
      callback: async (resp) => {
        const w = gisWaiter; gisWaiter = null;
        try {
          const cred = m.a.GoogleAuthProvider.credential(resp.credential);
          const res = await m.a.signInWithCredential(m.auth, cred);
          if (w) w.resolve(res.user);
        } catch (e) { if (w) w.reject(e); }
      }
    });
    gisReady = true;
  }
  return new Promise((resolve, reject) => {
    if (gisWaiter) gisWaiter.reject(Object.assign(new Error('superseded'), { code: 'auth/cancelled-popup-request' }));
    const me = { resolve: (u) => { clearTimeout(timer); document.removeEventListener('pointerdown', onPage, { capture: true }); resolve(u); }, reject: (e) => { clearTimeout(timer); reject(e); } };
    gisWaiter = me;
    // A prompt left open for two minutes is treated as closed, so the button
    // does not stay on "Signing in…" forever. A late pick still signs in.
    const timer = setTimeout(() => fail('gis/cancelled'), 60000);
    // With FedCM, closing Google's sheet often sends no signal at all. The sheet
    // is browser UI, so any click back on the page means the person moved on:
    // stop waiting at once instead of leaving the button on "Signing in…".
    const onPage = () => { try { id.cancel(); } catch {} fail('gis/cancelled'); };
    setTimeout(() => document.addEventListener('pointerdown', onPage, { once: true, capture: true }), 0);
    const fail = (code) => {
      clearTimeout(timer);
      document.removeEventListener('pointerdown', onPage, { capture: true });
      if (gisWaiter === me) gisWaiter = null;
      reject(Object.assign(new Error(code), { code }));
    };
    // FedCM reports only "skipped" — it no longer says whether the sheet was
    // never shown (no Google account in this browser, cooldown, origin not
    // allowed) or shown and closed. Timing tells them apart: a sheet that could
    // not show is skipped within about a second; a person needs longer than
    // that to read it and close it. Only a quick skip falls back to Google's
    // window straight away; a later one gets a small "Continue with Google?"
    // question, so a slow skip is never a silent dead end.
    const t0 = Date.now();
    try {
      id.prompt((n) => {
        const call = (k) => { try { return typeof n[k] === 'function' ? n[k]() : undefined; } catch { return undefined; } };
        // A late skip is ambiguous (a slow "could not show", or a person closing
        // it): it never fails silently and never opens Google's window by itself.
        // The caller asks first, with one "Continue with Google" button.
        if (call('isSkippedMoment')) return fail(Date.now() - t0 < 1500 ? 'gis/skipped' : 'gis/late-skip');
        if (call('isDismissedMoment') && call('getDismissedReason') !== 'credential_returned') return fail('gis/cancelled');
        // 'credential_returned' resolves through the initialize callback.
      });
    } catch { fail('gis/not-displayed'); }
  });
}

async function popupSignIn(m) {
  const provider = new m.a.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  // signInWithPopup, not signInWithRedirect: redirect relies on a cross-origin
  // iframe that Chrome 115+, Safari 16.1+ and Firefox 109+ now partition away.
  const res = await m.a.signInWithPopup(m.auth, provider);
  return res.user;
}

// opts.popup: skip the in-page prompt and open Google's window straight away
// (used by the "Continue with Google" button, which carries a fresh click).
// Throws { code: 'gis/needs-click' } when the in-page prompt could not show and
// the original click is too old for the browser to allow a popup; the caller
// should offer a button that calls again with { popup: true }.
export async function signInWithGoogle(opts = {}) {
  const m = await getAuthApi(); if (!m) throw new Error('not-configured');
  if (opts.popup || !GOOGLE_CLIENT_ID) return popupSignIn(m);
  try {
    return await gisSignIn(m);
  } catch (e) {
    const code = (e && e.code) || (e && e.message) || '';
    if (code === 'gis/cancelled') throw Object.assign(new Error(code), { code: 'auth/popup-closed-by-user' });
    if (code === 'gis/late-skip') throw Object.assign(new Error('gis/needs-click'), { code: 'gis/needs-click' });
    if (!String(code).startsWith('gis/')) throw e;   // a real Firebase error from the credential exchange
    const ua = typeof navigator !== 'undefined' && navigator.userActivation;
    if (ua && !ua.isActive) throw Object.assign(new Error('gis/needs-click'), { code: 'gis/needs-click' });
    return popupSignIn(m);
  }
}
// ---------------------------------------------------------------------------
// Email and password. Firebase stores the password hashed (scrypt); this app
// never sees or keeps it. New accounts get a "confirm your email" message.
// ---------------------------------------------------------------------------
async function need() { const m = await getAuthApi(); if (!m) throw new Error('not-configured'); return m; }
export async function emailSignIn(email, password) {
  const m = await need();
  return (await m.a.signInWithEmailAndPassword(m.auth, email, password)).user;
}
export async function emailSignUp(name, email, password) {
  const m = await need();
  const { user } = await m.a.createUserWithEmailAndPassword(m.auth, email, password);
  if (name) await m.a.updateProfile(user, { displayName: name });
  try { await m.a.sendEmailVerification(user); } catch (e) { /* they can resend from the profile */ }
  return user;
}
export async function sendPasswordReset(email) {
  const m = await need();
  await m.a.sendPasswordResetEmail(m.auth, email);
}
export async function resendVerification() {
  const m = await need();
  if (m.auth.currentUser) await m.a.sendEmailVerification(m.auth.currentUser);
}
/** Re-reads the signed-in user (after they click the link in the confirmation email). */
export async function refreshUser() {
  const m = await getAuthApi(); if (!m || !m.auth.currentUser) return null;
  await m.auth.currentUser.reload();
  return m.auth.currentUser;
}

export async function signOutUser() {
  const m = await getAuthApi(); if (!m) return;
  await m.a.signOut(m.auth);
}
export async function watchAuth(cb) {
  const m = await getAuthApi();
  if (!m) { cb(null); return () => {}; }
  return m.a.onAuthStateChanged(m.auth, cb);
}
