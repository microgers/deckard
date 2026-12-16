/**
 * Persistence. Three layers, in order of preference:
 *   1. Firestore under users/{uid}/ — when signed in
 *   2. localStorage — always, as the immediate mirror and offline fallback
 *   3. memory — if storage is blocked (private windows, embedded webviews)
 *
 * The local mirror is authoritative for rendering, so the UI never waits on the
 * network. Cloud writes are debounced and merged newest-wins per record.
 *
 * A remote snapshot NEVER deletes a local record it has not previously
 * confirmed. Treating "absent from this snapshot" as "deleted" wipes everything
 * on a cold start before the server has caught up.
 */
import { DEF, ALL_FIELDS } from './data/fields.js';
import { getAuthApi } from './firebase.js';
import { uid } from './ui.js';

const KEY = 'acqbench.v3';
const listeners = new Set();

export const state = {
  assessment: {},          // { questionIndex: 1..5 }
  companies: {},           // { id: {id,name,d,i,created,updated} }
  active: null,
  scratch: null,            // the Rate tab's own unsaved sheet; never in companies, never synced
  srs: {},                 // { itemId: card }
  reviewLog: [],           // append-only, kept for a later scheduler upgrade
  prefs: { theme: 'system', panel: 'home' },
  owner: null,             // uid the local data belongs to; null = made while signed out
  user: null,              // { uid, name, email, photo } when signed in
  sync: 'local'            // 'local' | 'cloud' | 'connecting'
};

export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function emit() { listeners.forEach((f) => { try { f(state); } catch (e) { console.error(e); } }); }

/* ── local ─────────────────────────────────────────────────────────────── */
function readLocal() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
export function saveLocal() {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      assessment: state.assessment, companies: state.companies, active: state.active, scratch: state.scratch,
      srs: state.srs, reviewLog: state.reviewLog.slice(-500), prefs: state.prefs, owner: state.owner
    }));
  } catch { /* private mode — memory only */ }
}

/* ── companies ─────────────────────────────────────────────────────────── */
/**
 * The worked example gets a FIXED id. Every device that seeds it produces the
 * same document, so signing in on a second device merges the two instead of
 * stacking up another "Cascade Septic & Drain" in the rail.
 */
export const SEED_ID = 'seed-cascade';

/* ── progress ──────────────────────────────────────────────────────────────
 * `c.prog = { t: {key: ms}, modelDone: ms|0 }` records what the user has
 * actually engaged with, which the data alone cannot tell us: `i` is pre-filled
 * from DEF at birth, so every model input already holds a value and presence
 * proves nothing.
 *
 * It lives INSIDE the company document, deliberately:
 *   - not in a side collection keyed by company id, because deleteCompany()
 *     calls ensureCompany(), which immediately re-creates the seed under its
 *     FIXED id — a side table would reattach a dead company's progress to the
 *     new one. Inside the document it dies with the tombstone and comes back
 *     with the row.
 *   - not inside `i`, because model.js aliases its module-level P to p.i BY
 *     REFERENCE, the render loops walk Object.keys(FIELDS) over `i`, and
 *     resetModel() replaces `i` wholesale.
 *   - `t` is a plain object, never a Set (JSON.stringify renders a Set as {},
 *     so it would vanish silently through saveLocal) and never an array (not
 *     idempotent under repeated writes).
 * No sync work is needed: saveLocal serializes state.companies wholesale and
 * flush() writes the whole document, so prog rides along exactly as d and i do.
 */
const FIELD_KEYS = ALL_FIELDS.map((f) => f.k);

/**
 * Idempotent. Guarantees c.prog exists and is well-shaped, at EVERY ingress —
 * boot, migration, creation and both cloud merges. Normalizing only at boot is
 * a bug: a document written by an older device arrives through cloud.watch with
 * prog undefined, and one missed guard downstream is a TypeError.
 *
 * For a company that has never had a prog, `t` is DERIVED by diffing i against
 * DEF. The only writers of `i` are the user's own handlers, resetModel (which
 * restores DEF exactly), migrateOld ({...DEF, ...p.i}) and runModel's standby
 * clamp — and the clamp provably cannot move a value off DEF on its own, since
 * DEF.sellerStandby is 0, the clamp fires only when standby >= term, and the
 * sellerTerm field minimum is 1. So a differing value is proof a human put it
 * there. The diff can only under-claim, which beats telling someone who spent
 * an hour on this last week that they have not started.
 *
 * modelDone stays 0 for every pre-existing company: nobody pressed a button
 * that did not exist yet, and inferring "finished" from a diff is exactly the
 * inference the pre-fill makes untrustworthy.
 *
 * MUST NOT write c.updated or persist. Whole-document newest-wins merging means
 * a device that merely opened the app would otherwise win the merge and stomp a
 * real edit made elsewhere. prog reaches the cloud on the first real touch.
 */
export function normalizeCompany(c) {
  if (!c || typeof c !== 'object') return c;
  // `g` is the 4×4 Double Diamond and `s` the Industry Scorecard. A company
  // saved before they existed gets empty ones. Its old `d` scores are left in
  // the document untouched: nothing reads them, and nothing deletes them.
  if (!c.g || typeof c.g !== 'object' || Array.isArray(c.g)) c.g = {};
  if (!c.s || typeof c.s !== 'object' || Array.isArray(c.s)) c.s = {};
  if (!c.d || typeof c.d !== 'object' || Array.isArray(c.d)) c.d = {};
  // The worked example is authored, so an example created by an older build is
  // shown finished on the new tools too, exactly as a fresh install shows it.
  if (c.id === SEED_ID && seedFill && !Object.keys(c.g).length && !Object.keys(c.s).length && !c.exFilled) {
    c.g = { ...seedFill.g }; c.s = { ...seedFill.s }; c.exFilled = 1;
  }
  if (c.prog && typeof c.prog === 'object' && !Array.isArray(c.prog)) {
    if (!c.prog.t || typeof c.prog.t !== 'object' || Array.isArray(c.prog.t)) c.prog.t = {};
    if (typeof c.prog.modelDone !== 'number') c.prog.modelDone = 0;
    return c;
  }
  const stamp = c.updated || c.created || Date.now();
  const t = {};
  let modelDone = 0;
  if (c.id === SEED_ID) {
    // The authored fixture, not an inference about a user. seed-cascade IS the
    // worked example — #ireset reads "Reset to the worked example" — so a fresh
    // install and an upgraded install must present it identically: finished.
    FIELD_KEYS.forEach((k) => { t[k] = stamp; });
    modelDone = stamp;
  } else {
    const i = c.i || {};
    FIELD_KEYS.forEach((k) => {
      if (Object.prototype.hasOwnProperty.call(i, k) && i[k] !== DEF[k]) t[k] = stamp;
    });
  }
  c.prog = { t, modelDone };
  return c;
}

/**
 * Record a field the user edited. USER WRITES ONLY — never call this from a
 * machine write. Verified live: planting {sellerStandby:9, sellerTerm:5} into
 * localStorage and merely RELOADING clamps the value and bumps `updated` with
 * zero user interaction, so hanging this off persist() would mark a field
 * "reviewed" on every page load.
 *
 * Deliberately does not save: its callers already persist, and a slider drag
 * fires per frame — the existing touchCompany → queuePush 700ms debounce is
 * what collapses that into one write.
 */
export function markTouched(c, key) {
  if (!c || !key) return;
  normalizeCompany(c);
  c.prog.t[key] = Date.now();
}
/** The model is finished only when the user says so — see progress.js. */
export function confirmModel(c = activeCompany()) {
  if (!c) return;
  normalizeCompany(c);
  c.prog.modelDone = Date.now();
  touchCompany(c.id);
}
/** Wipe progress along with the data that earned it. Caller persists. */
export function clearProgress(c) {
  if (!c) return;
  normalizeCompany(c);
  c.prog.t = {}; c.prog.modelDone = 0;
}

export function newCompany(name = 'Untitled target', extra = {}) {
  const { id: fixedId, ...rest } = extra;
  const id = fixedId || uid();
  const c = { id, name, d: {}, g: {}, s: {}, i: { ...DEF }, created: Date.now(), updated: Date.now(), ...rest };
  // After the spread, so an `extra` argument cannot inject a malformed prog.
  normalizeCompany(c);
  state.companies[id] = c; state.active = id;
  saveLocal(); queuePush([id]);
  return c;
}

/**
 * Collapse companies whose content is byte-identical — same name, same scores,
 * same assumptions. These only ever arise from the old non-deterministic seed
 * being created independently on each device; keeping the newest loses nothing
 * because the others say exactly the same thing.
 */
export function dedupeIdentical() {
  const canon = (o) => JSON.stringify(Object.keys(o || {}).sort().map((k) => [k, o[k]]));
  const groups = new Map();
  Object.values(state.companies).forEach((c) => {
    if (!c || !c.id) return;
    const k = c.name + '\u0000' + canon(c.d) + '\u0000' + canon(c.g) + '\u0000' + canon(c.s) + '\u0000' + canon(c.i);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(c);
  });
  let removed = 0;
  groups.forEach((list) => {
    if (list.length < 2) return;
    // The canon key above stays name + d + i: its whole job is collapsing the
    // old non-deterministic seed, and folding prog into it would weaken that.
    // The SURVIVOR, though, is progress-aware — the copies say the same thing
    // about the company, so keep the one that remembers the most work: the
    // fixed seed id, then a confirmed model, then the most reviewed fields,
    // then the newest.
    const tn = (c) => (c.prog && c.prog.t ? Object.keys(c.prog.t).length : 0);
    list.sort((a, b) =>
      ((b.prog && b.prog.modelDone > 0) ? 1 : 0) - ((a.prog && a.prog.modelDone > 0) ? 1 : 0) ||
      tn(b) - tn(a) ||
      (b.updated || 0) - (a.updated || 0));
    const keep = list.find((c) => c.id === SEED_ID) || list[0];
    list.forEach((c) => {
      if (c.id === keep.id) return;
      delete state.companies[c.id];
      if (cloud) { try { cloud.del('companies', c.id); } catch (e) { /* retried by cache */ } }
      knownRemote.delete(c.id);
      if (state.active === c.id) state.active = keep.id;
      removed++;
    });
  });
  return removed;
}
/* The Rate tab is quick use: it works on its own blank sheet (state.scratch), not
   on a saved company. prefs.ctx says which one the tool panels are showing:
   'rate' (the scratch sheet) or 'company' (state.active). */
export const SCRATCH_ID = '__rate';
export function scratchCompany() {
  if (!state.scratch) {
    state.scratch = { id: SCRATCH_ID, name: 'Quick rating', d: {}, g: {}, s: {}, i: { ...DEF }, created: Date.now(), updated: Date.now() };
  }
  return normalizeCompany(state.scratch);
}
export function inRate() { return state.prefs.ctx === 'rate'; }
export function companyById(id) { return id === SCRATCH_ID ? scratchCompany() : state.companies[id]; }
export function activeCompany() { return inRate() ? scratchCompany() : (state.companies[state.active] || null); }
let seedFill = null;
/** The example's scores, registered at boot so every ingress can apply them. */
export function setSeed(seed) { seedFill = seed; }
export function ensureCompany(seed) {
  if (inRate()) return scratchCompany();
  if (Object.keys(state.companies).length) {
    if (!state.companies[state.active]) state.active = Object.keys(state.companies)[0];
    return normalizeCompany(activeCompany());
  }
  return newCompany('Cascade Septic & Drain', { id: SEED_ID });
}
export function touchCompany(id = (activeCompany() || {}).id) {
  if (id === SCRATCH_ID) { if (state.scratch) state.scratch.updated = Date.now(); saveLocal(); return; }
  const c = state.companies[id];
  if (c) c.updated = Date.now();
  saveLocal(); queuePush([id]);
}
export function deleteCompany(id) {
  delete state.companies[id];
  // A snapshot already in flight still carries this document. Remember the
  // deletion until the server stops sending it, or the row comes straight back.
  tombstones.add(id);
  pending.delete(id);
  if (cloud) cloud.del('companies', id).catch(() => {});
  if (state.active === id) state.active = Object.keys(state.companies)[0] || null;
  ensureCompany();
  saveLocal(); queuePush();
}

/* ── cloud ─────────────────────────────────────────────────────────────── */
let cloud = null;
let knownRemote = new Set();
const tombstones = new Set();
let pushTimer = null;
let pending = new Set();
let inFlight = new Set();

function queuePush(ids = []) {
  if (!cloud) return;
  ids.forEach((i) => pending.add(i));
  if (state.active) pending.add(state.active);
  pending.add('__profile');
  clearTimeout(pushTimer);
  pushTimer = setTimeout(flush, 1500);
}
/** Assessment answers and preferences, without waiting for a company edit. */
export function queueProfilePush() { if (cloud) { pending.add('__profile'); clearTimeout(pushTimer); pushTimer = setTimeout(flush, 1500); } }
/**
 * One review = one document under users/{uid}/reviews, written once and never
 * updated (firestore.rules refuses updates). The id is derived from the event
 * itself, so re-sending the same review from two tabs or after a reconnect
 * lands on the same document instead of duplicating it.
 */
const reviewId = (r) => String(r.at) + '-' + String(r.item).replace(/[^A-Za-z0-9_-]/g, '_');
export function logReview(entry) {
  state.reviewLog.push(entry);
  if (state.reviewLog.length > 500) state.reviewLog = state.reviewLog.slice(-500);
  sendReview(entry);
}
// `s` marks an entry the account already holds. It lives on the local copy
// only, so a reconnect re-sends what is missing and nothing else.
function sendReview(entry) {
  if (!cloud || entry.s) return;
  const { s, ...doc } = entry;
  cloud.create('reviews', reviewId(entry), doc)
    .then(() => { entry.s = 1; saveLocal(); })
    .catch((e) => { if (e && e.code === 'permission-denied') { entry.s = 1; saveLocal(); } });
}
/**
 * Remove every company, here and in the account. Deleting them from `state`
 * alone left the documents in Firestore, and the next snapshot put them all
 * back — "Clear everything" cleared nothing for a signed-in user. The seed id
 * is not tombstoned: ensureCompany() recreates it straight away and that fresh
 * copy must be allowed to sync.
 */
export function clearCompanies() {
  Object.keys(state.companies).forEach((id) => {
    delete state.companies[id];
    pending.delete(id);
    if (id !== SEED_ID) tombstones.add(id);
    if (cloud) cloud.del('companies', id).catch(() => {});
  });
  state.active = null;
}
/** Wipe learning progress everywhere this account can reach. */
export function clearLearning() {
  state.srs = {}; state.reviewLog = [];
  if (cloud) {
    const c = cloud;
    c.set('profile', 'srs', { cards: {}, updated: Date.now() }).catch(() => {});
    c.ids('reviews').then((ids) => ids.forEach((id) => c.del('reviews', id).catch(() => {}))).catch(() => {});
  }
}
// The schedule is one document holding every card, so a quiz would rewrite it
// once per answer. Hold it for a few answers instead; flushNow() sends it at
// the end of a session and when the page is hidden.
export function queueSrsPush() { if (cloud) { pending.add('__srs'); clearTimeout(pushTimer); pushTimer = setTimeout(flush, 12000); } }
export function flushNow() { clearTimeout(pushTimer); return flush(); }
let lastProfile = '';

async function flush() {
  if (!cloud) return;
  const ids = Array.from(pending); pending.clear();
  for (const id of ids) {
    inFlight.add(id);
    try {
      if (id === '__profile') {
        // Skip the write when nothing in it changed: every company edit queues
        // a profile push, and most of them carry an identical profile.
        const body = JSON.stringify({ assessment: state.assessment, active: state.active, prefs: state.prefs });
        if (body !== lastProfile) {
          await cloud.set('profile', 'main', { assessment: state.assessment, active: state.active, prefs: state.prefs, updated: Date.now() });
          lastProfile = body;
        }
      } else if (id === '__srs') {
        await cloud.set('profile', 'srs', { cards: state.srs, updated: Date.now() });
      } else if (state.companies[id]) {
        await cloud.set('companies', id, state.companies[id]);
      }
    } catch (e) { /* offline cache will retry */ }
    inFlight.delete(id);
  }
}
const protectedId = (id) => pending.has(id) || inFlight.has(id);

/* Preferences that describe this browser, not the person: where they were in
   the app. They never come down from the account. */
const DEVICE_PREFS = new Set(['panel', 'ctx', 'deck', 'rateTab']);
const DEFAULT_PREFS = { theme: 'system' };
/**
 * Fold the account's prefs into this device's. The caller pushes the result.
 *   atlasStars  union of both lists
 *   read        union of lesson marks; where both have one, the newest
 *   walkthroughs ({on,i,max}) the furthest `max`; position stays this device's
 *   anything else  the account's value, unless this device has changed it
 */
function mergePrefs(cp, synced) {
  if (!cp || typeof cp !== 'object') return;
  const p = state.prefs;
  Object.keys(cp).forEach((k) => {
    if (DEVICE_PREFS.has(k)) return;
    const r = cp[k], l = p[k];
    if (k === 'atlasStars') {
      // Already synced: this device's list is current (an unstar here must stick).
      // Signed-out stars join the account's.
      if (synced && Array.isArray(l)) return;
      const a = Array.isArray(l) ? l.slice() : [];
      (Array.isArray(r) ? r : []).forEach((c) => { if (!a.includes(c)) a.push(c); });
      p[k] = a;
    } else if (k === 'read') {
      const m = (l && typeof l === 'object') ? { ...l } : {};
      if (r && typeof r === 'object') Object.keys(r).forEach((id) => { m[id] = Math.max(m[id] || 0, r[id] || 0); });
      p[k] = m;
    } else if (r && typeof r === 'object' && typeof r.max === 'number') {
      if (!l || typeof l !== 'object' || typeof l.max !== 'number') p[k] = { ...r };
      else if (r.max > l.max) p[k] = { ...l, max: r.max };
    } else if (l === undefined || l === null || l === DEFAULT_PREFS[k]) {
      p[k] = r;
    }
  });
}

/**
 * Put this browser back to a fresh, signed-out state. Used when the data here
 * belongs to an account that is no longer signed in: it is safe in that
 * account, and it must not leak to whoever uses this device next. The theme
 * stays, because it is how the screen looks, not anyone's work.
 */
function resetLocal() {
  clearTimeout(pushTimer);
  pending = new Set(); inFlight = new Set(); tombstones.clear(); lastProfile = '';
  Object.assign(state, {
    assessment: {}, companies: {}, active: null, scratch: null, srs: {}, reviewLog: [],
    prefs: { theme: state.prefs.theme || 'system', panel: 'home' }, owner: null
  });
  ensureCompany();
  saveLocal();
}

export async function connectCloud(user) {
  const m = await getAuthApi();
  if (!m || !user) { cloud = null; state.sync = 'local'; emit(); return; }
  // Data left here by a DIFFERENT account never joins this one. Data made while
  // signed out (owner null) or by this same account merges as before.
  if (state.owner && state.owner !== user.uid) resetLocal();
  const synced = state.owner === user.uid; // this device already holds this account's copy
  // From here on, what is on this device is this account's.
  state.owner = user.uid; saveLocal();
  state.sync = 'connecting'; emit();
  const { fs, db } = m;
  const base = ['users', user.uid];
  cloud = {
    set: (col, id, data) => fs.setDoc(fs.doc(db, ...base, col, id), data),
    del: (col, id) => fs.deleteDoc(fs.doc(db, ...base, col, id)),
    // setDoc on a document that already exists is an update, which the rules
    // refuse for reviews; a rejected re-send of the same event is the intent.
    create: (col, id, data) => fs.setDoc(fs.doc(db, ...base, col, id), data),
    ids: async (col) => (await fs.getDocs(fs.collection(db, ...base, col))).docs.map((d) => d.id),
    latest: async (col, field, n) => (await fs.getDocs(fs.query(fs.collection(db, ...base, col), fs.orderBy(field, 'desc'), fs.limit(n)))).docs.map((d) => d.data()),
    all: async (col) => (await fs.getDocs(fs.collection(db, ...base, col))).docs.map((d) => d.data()),
    one: async (col, id) => { const s = await fs.getDoc(fs.doc(db, ...base, col, id)); return s.exists() ? s.data() : null; },
    watch: (col, cb, err) => fs.onSnapshot(fs.collection(db, ...base, col), (s) => cb(s.docs.map((d) => d.data())), err)
  };

  try {
    const [remote, profile, srsDoc, remoteReviews] = await Promise.all([
      cloud.all('companies'), cloud.one('profile', 'main'), cloud.one('profile', 'srs'),
      // Only a device with no history of its own reads the log back, and only
      // the recent tail: reading every review on every page load would spend
      // the daily read allowance on data the browser already has.
      state.reviewLog.length ? Promise.resolve([]) : cloud.latest('reviews', 'at', 500).catch(() => [])
    ]);
    const push = [];
    remote.forEach((r) => { if (r && r.id) knownRemote.add(r.id); });
    Object.keys(state.companies).forEach((id) => {
      const l = state.companies[id], r = remote.find((x) => x && x.id === id);
      if (!r || (l.updated || 0) > (r.updated || 0)) push.push(id);
    });
    remote.forEach((r) => {
      if (!r || !r.id || tombstones.has(r.id)) return;
      const l = state.companies[r.id];
      if (!l || (r.updated || 0) > (l.updated || 0)) state.companies[r.id] = normalizeCompany(r);
    });
    // Assessment merges per question: the account fills this device's gaps, and
    // where both hold an answer the account's wins (answers carry no time, so
    // there is no way to tell which is newer).
    const ra = (profile && profile.assessment) || {};
    Object.keys(ra).forEach((q) => { state.assessment[q] = ra[q]; });
    if (profile && profile.active && state.companies[profile.active]) state.active = profile.active;
    // Stars, lesson marks and walkthrough progress live in profile.prefs. Read
    // them back, or a new device shows them empty and its first push erases them.
    mergePrefs(profile && profile.prefs, synced);
    // Learning progress merges per card, newest review wins. Taking the cloud
    // copy only when this device is empty meant a phone with one local review
    // ignored — and then overwrote — months of progress made on a laptop.
    let srsDirty = false;
    const remoteCards = (srsDoc && srsDoc.cards) || {};
    Object.keys(remoteCards).forEach((id) => {
      const l = state.srs[id], r = remoteCards[id];
      if (!l || (r.lastReview || 0) > (l.lastReview || 0)) state.srs[id] = r;
    });
    Object.keys(state.srs).forEach((id) => {
      const r = remoteCards[id];
      if (!r || (state.srs[id].lastReview || 0) > (r.lastReview || 0)) srsDirty = true;
    });
    // Review history: union of both sides, keyed by the event.
    remoteReviews.forEach((r) => { if (r && r.at) state.reviewLog.push({ ...r, s: 1 }); });
    state.reviewLog.sort((x, y) => (x.at || 0) - (y.at || 0));
    if (state.reviewLog.length > 500) state.reviewLog = state.reviewLog.slice(-500);
    state.reviewLog.filter((r) => r.at && !r.s).forEach(sendReview);
    ensureCompany();
    dedupeIdentical();
    saveLocal();
    state.sync = 'cloud'; emit();
    lastProfile = '';   // always push the merged profile back once
    queuePush(push);
    if (srsDirty) queueSrsPush();

    cloud.watch('companies', (docs) => {
      const seen = new Set();
      docs.forEach((d) => {
        if (!d || !d.id) return;
        if (tombstones.has(d.id)) { seen.add(d.id); return; }
        seen.add(d.id); knownRemote.add(d.id);
        const l = state.companies[d.id];
        if (!l || (d.updated || 0) >= (l.updated || 0)) state.companies[d.id] = normalizeCompany(d);
      });
      // Only honour a deletion the server has actually confirmed before, and
      // never act on an empty snapshot.
      if (docs.length) {
        tombstones.forEach((id) => { if (!docs.some((d) => d && d.id === id)) tombstones.delete(id); });
        Object.keys(state.companies).forEach((id) => {
          if (!seen.has(id) && knownRemote.has(id) && !protectedId(id)) {
            delete state.companies[id]; knownRemote.delete(id);
          }
        });
      }
      ensureCompany(); dedupeIdentical(); saveLocal(); emit();
    }, () => {});
  } catch (e) {
    console.warn('cloud sync unavailable', e);
    cloud = null; state.sync = 'local'; emit();
  }
}
/**
 * Signed out. If the data here belonged to an account, it is in that account
 * already, so this device goes back to a fresh signed-out state: the next
 * person to use it sees none of it, and none of it joins their account.
 * Data made while signed out (owner null) is left alone.
 */
export function disconnectCloud() {
  cloud = null; knownRemote = new Set(); state.sync = 'local'; state.user = null;
  if (state.owner) resetLocal();
  emit();
}

/* ── migration from earlier single-file builds ─────────────────────────── */
function migrateOld() {
  // v2 = the Robinhood single-file build, v1 = the desktop/iPhone builds.
  // Without this an existing user opens the new build to an empty rail.
  for (const key of ['acqbench.v2', 'acqbench.v1']) {
    let old = null;
    try { old = JSON.parse(localStorage.getItem(key)); } catch { /* ignore */ }
    if (!old) continue;
    if (old.a && Object.keys(old.a).length) state.assessment = old.a;
    if (old.theme) state.prefs.theme = old.theme;
    if (old.projects && Object.keys(old.projects).length) {
      Object.values(old.projects).forEach((p) => {
        if (!p || !p.id) return;
        state.companies[p.id] = normalizeCompany({ id: p.id, name: p.name || 'Imported target',
          d: p.d || {}, i: { ...DEF, ...(p.i || {}) },
          created: p.created || Date.now(), updated: p.updated || Date.now() });
      });
      if (old.active && state.companies[old.active]) state.active = old.active;
      return true;
    }
    if ((old.d && Object.keys(old.d).length) || old.i) {
      const id = uid();
      state.companies[id] = normalizeCompany({ id, name: old.name || 'Imported target',
        d: old.d || {}, i: { ...DEF, ...(old.i || {}) }, created: Date.now(), updated: Date.now() });
      state.active = id;
      return true;
    }
  }
  return false;
}

/* ── boot ──────────────────────────────────────────────────────────────── */
export function loadLocal(seed) {
  if (seed) setSeed(seed);
  const l = readLocal();
  if (!l) migrateOld();
  if (l) Object.assign(state, {
    assessment: l.assessment || {}, companies: l.companies || {}, active: l.active || null, scratch: l.scratch || null,
    srs: l.srs || {}, reviewLog: l.reviewLog || [], prefs: { ...state.prefs, ...(l.prefs || {}) }, owner: l.owner || null
  });
  // Every company that enters state gets a prog, including ones saved by a
  // build that had never heard of it.
  Object.values(state.companies).forEach((c) => normalizeCompany(c));
  ensureCompany(seed);
  saveLocal();
}
