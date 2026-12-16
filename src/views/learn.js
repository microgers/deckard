/**
 * Learn — lessons plus a spaced-retrieval quiz.
 *
 * The design is deliberately not a course. Dunlosky et al. (2013) rated only
 * two of ten study techniques HIGH utility: practice testing and distributed
 * practice. Rereading, highlighting and summarizing were rated LOW — and they
 * are exactly what a conventional "lessons then a final quiz" product delivers.
 * So reading never marks a concept learned here; only recalling it on a later
 * day does, and nothing is retired from the queue after one correct answer.
 */
import { $, $$, el, esc, md, pct } from '../ui.js';
import { TRACKS, LESSONS, ITEMS, lessonsByTrack, lessonById, itemsForLesson, itemsForTrack } from '../data/curriculum.js';
import { newCard, review, autoGrade, isDue, buildSession, interleave, GRADE } from '../srs.js';
import { state, saveLocal, queueSrsPush, queueProfilePush, logReview, flushNow } from '../store.js';
import { FLOW } from '../data/flow.js';
import { art } from '../art.js';
import { SC } from '../data/scorecard.js';
import { openModal } from '../modal.js';

let view = { mode: 'tracks', track: null, lesson: null };
let session = null;

/** Clicking "Learn" in the top nav returns to the overview rather than dropping
 *  you back into whatever lesson or session you left open. */
/** Open a Learn view and make it a browser-history entry, so Back returns to the one before. */
function show(v, replace) {
  view = v;
  const entry = { panel: 'learn', lv: v.mode === 'tracks' ? null : v };
  try { if (replace) history.replaceState(entry, ''); else history.pushState(entry, ''); } catch (e) { /* sandboxed frame */ }
  renderLearn(); window.scrollTo({ top: 0, behavior: 'instant' });
}
/** Back/Forward landed on a Learn entry: show the view it recorded. */
export function restoreLearnView(v) {
  finalizePending(); session = null;
  view = (v && v.mode) ? { mode: v.mode, track: v.track || null, lesson: v.lesson || null } : { mode: 'tracks', track: null, lesson: null };
}
export function resetLearnView() { finalizePending(); session = null; view = { mode: 'tracks', track: null, lesson: null }; }

export function renderLearn() {
  const root = $('#learnroot');
  // The panel's static hero is a 267px-tall standing header. During a quiz it costs
  // nothing and, on a phone, it pushed the first answer below the fold on every item.
  // CSS hides it at <=720px while this class is on; the class is the only signal the
  // stylesheet has that a session is running.
  $('#p-learn').classList.toggle('insession', !!session);
  if (!session) dropQzBar();
  // Inside a lesson, a track or a quiz the standing header is repetition, and on a
  // laptop it pushed the rating buttons below the fold. `deep` hides it at any width.
  $('#p-learn').classList.toggle('deep', !!session || view.mode === 'lesson' || view.mode === 'track');
  if (session) return renderSession(root);
  if (view.mode === 'lesson') return renderLesson(root);
  if (view.mode === 'track') return renderTrack(root);
  return renderTracks(root);
}

const card = (id) => state.srs[id] || newCard(id);
function statusOf(item) {
  const c = state.srs[item.id];
  if (!c || c.reps === 0) return 'new';
  return c.interval >= 21 ? 'known' : 'learning';
}
function lessonStatus(lesson) {
  const its = itemsForLesson(lesson.id);
  if (!its.length) return 'new';
  const s = its.map(statusOf);
  if (s.every((x) => x === 'known')) return 'known';
  if (s.some((x) => x !== 'new')) return 'learning';
  return 'new';
}
const STATUS_LABEL = { new: 'Not started', learning: 'Learning', known: 'Holding' };

/* ── courses ───────────────────────────────────────────────────────────────
   Each track is presented as a course: a picture, a one-line promise, what you
   will learn, its lessons in order and a quiz. Progress counts two things a
   learner can actually do: open a lesson, and answer one of its questions. */
const COURSES = [
  { id: 'flow', glow: '#7B8CFF,#2FD27A', topic: 'Basics', hue: '#FF9F0A', name: 'The ETA flow', tag: 'How buying a business works, start to finish.',
    points: ['The 18 steps from choosing a path to running the business', 'What an NDA, an LOI and due diligence are', 'Where the scorecards and the deal model fit'] },
  { id: 'core', glow: '#FFC23D,#3DD68C', topic: 'Basics', hue: '#FF375F', name: 'Money basics', tag: 'The handful of money words everything else uses.',
    points: ['What SDE and EBITDA mean, and why the gap matters', 'How borrowing makes returns bigger and riskier', 'What usually happens to people who buy a business'] },
  { id: 'scorecard', glow: '#FF6FB0,#7B8CFF', topic: 'Evaluation', hue: '#BF5AF2', name: 'The Industry Scorecard', tag: 'Sixteen quick checks on a business and its industry.',
    points: ['What each of the sixteen checks looks for', 'Which ones to ask the owner and which to research', 'How the total and the score are worked out'] },
  { id: 'diamond', glow: '#6E78FF,#2FD27A', topic: 'Evaluation', hue: '#64D2FF', name: 'The Double Diamond', tag: 'Customers, competitors, team and suppliers.',
    points: ['The four pillars and the four questions asked of each', 'How boxes become grades, a Total and a Lowest', 'The rule that decides Go Forward: yes or no'] },
  { id: 'model', glow: '#3DA9FF,#9B7BFF', topic: 'Valuation', hue: '#FFD60A', name: 'Pricing a deal', tag: 'What to pay, and what you get back.',
    points: ['Every number you enter in the deal model', 'What IRR, MOIC and loan coverage tell you', 'How to stress a deal before you trust it'] },
  { id: 'operator', glow: '#FF9F3D,#2FD27A', topic: 'Ownership', hue: '#30D158', name: 'Are you an owner?', tag: 'What owning and running a business asks of you.',
    points: ['The four rungs of the ownership ladder', 'The four capacities a bank is betting on', 'How the Operator Assessment scores them'] }
];
const courseById = (id) => COURSES.find((c) => c.id === id);

const readMap = () => (state.prefs.read = state.prefs.read || {});
function markRead(id) {
  const r = readMap();
  if (r[id]) return;
  r[id] = Date.now(); saveLocal(); queueProfilePush();
}
/** { lessons, read, items, met, pct, minutes } for one course. */
function courseProgress(id) {
  if (id === 'flow') {
    const f = state.prefs.flow || {};
    const done = Math.max(0, Math.min(FLOW.length, (typeof f.max === 'number' ? f.max : -1) + 1));
    return { lessons: FLOW.length, read: done, items: 0, met: 0, pct: done / FLOW.length, minutes: 5 };
  }
  const ls = lessonsByTrack(id), its = itemsForTrack(id), r = readMap();
  const read = ls.filter((l) => r[l.id]).length;
  const met = its.filter((i) => statusOf(i) !== 'new').length;
  const total = ls.length + its.length;
  return { lessons: ls.length, read, items: its.length, met, pct: total ? (read + met) / total : 0,
           minutes: Math.max(5, Math.round((ls.length * 1 + its.length * 0.5) / 5) * 5) };
}
/** Every course with its progress, for the profile page. */
export function learnSummary() {
  const courses = COURSES.map((c) => Object.assign({ id: c.id, name: c.name, topic: c.topic, hue: c.hue }, courseProgress(c.id)));
  const overall = courses.reduce((a, x) => a + x.pct, 0) / courses.length;
  return { courses, overall, finished: courses.filter((x) => x.pct >= 1).length, started: courses.filter((x) => x.pct > 0).length };
}
const pbar = (v) => '<span class="cbar"><i style="width:' + Math.round(v * 100) + '%"></i></span>';
// Three courses are 3D walkthroughs: they open on their title page in the Flow panel.
const WALKS = { flow: ['flow', 'flow'], scorecard: ['sc', 'scwalk'], diamond: ['dd', 'ddwalk'] };
/** Open a course from another page (the profile): Learn first, unless it is a walkthrough. */
export function openCourseFrom(id) {
  if (!courseById(id)) return;
  if (WALKS[id]) { openCourse(id); return; }
  // Coming from another page: the course replaces the Learn entry go() just made,
  // so one Back returns to where the person came from, not to the catalog.
  document.dispatchEvent(new CustomEvent('deckard:go', { detail: 'learn' }));
  openCourse(id, true);
}
function openCourse(id, replace) {
  const walk = WALKS[id];
  if (walk) {
    state.prefs.deck = walk[0];
    if (state.prefs[walk[1]]) state.prefs[walk[1]].on = false;
    document.dispatchEvent(new CustomEvent('deckard:go', { detail: 'flow' })); return;
  }
  show({ mode: 'track', track: id }, replace);
}

/* ── overview: the course shelf ────────────────────────────────────────── */
function renderTracks(root) {
  const due = ITEMS.filter((i) => { const c = state.srs[i.id]; return c && c.reps > 0 && isDue(c); }).length;
  const prog = COURSES.map((c) => courseProgress(c.id));
  const overall = prog.reduce((a, x) => a + x.pct, 0) / prog.length;
  const started = prog.filter((x) => x.pct > 0).length, finished = prog.filter((x) => x.pct >= 1).length;

  root.innerHTML =
    '<div class="cov"><div><b>' + Math.round(overall * 100) + '%</b><span>of everything learned</span></div>' + pbar(overall) +
      '<span class="cov-n">' + (finished ? finished + ' finished &middot; ' : '') + started + ' of ' + COURSES.length + ' courses started</span></div>' +
    '<div class="lu-row" id="courselist"></div>' +
    '<div class="lu-nav"><button class="lu-arrow" id="luprev" aria-label="Previous courses"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg></button>' +
      '<button class="lu-arrow" id="lunext" aria-label="More courses"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg></button></div>' +
    '<div class="card creview"><div><h3>Daily review</h3>' +
      '<p>' + (due ? due + ' question' + (due === 1 ? '' : 's') + ' from things you have learned are due to come back.'
                   : 'A short mixed quiz. Questions you miss come back sooner, ones you know come back later.') + '</p></div>' +
      '<div class="btnrow" style="margin:0"><button class="btn" id="startsession">' + (due ? 'Review ' + Math.min(20, due) + ' now' : 'Quick quiz') + '</button>' +
      '<button class="btn ghost sm" id="showmethod">How this works</button></div></div>' +
    calibrationPanel();

  $('#startsession').onclick = () => startSession();
  $('#showmethod').onclick = showMethod;

  const list = $('#courselist');
  COURSES.forEach((c, n) => {
    const pr = prog[n], pc = Math.round(pr.pct * 100);
    const state3 = pr.pct >= 1 ? 'done' : pr.pct > 0 ? 'mid' : 'new';
    const status = state3 === 'done'
      ? '<span class="lu-st done" title="Completed" aria-label="Completed"><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg></span>'
      : state3 === 'mid'
        ? '<span class="lu-st mid" title="In progress, ' + pc + '%" aria-label="In progress, ' + pc + '%" style="--p:' + pc + '"></span>'
        : '<span class="lu-st new" title="Not started" aria-label="Not started"></span>';
    const its = c.id === 'flow' ? [] : itemsForTrack(c.id);
    const card = el('div', 'lu-card');
    card.style.setProperty('--h', c.hue);
    const [g1, g2] = c.glow.split(','); card.style.setProperty('--g1', g1); card.style.setProperty('--g2', g2);
    card.innerHTML =
      '<button class="lu-thumb" aria-label="Open ' + esc(c.name) + '"><span class="lu-art">' + art(c.id) + '</span>' + status + '</button>' +
      '<div class="lu-txt"><span class="lu-topic">' + esc(c.topic) + '</span><h3>' + esc(c.name) + '</h3><p>' + esc(c.tag) + '</p>' +
      '<span class="lu-meta">' + pr.lessons + (c.id === 'flow' ? ' steps' : ' modules') + ' &middot; about ' + pr.minutes + ' min</span>' +
      '<span class="lu-ctas"><button class="btn lu-go">' + (state3 === 'new' ? 'Start' : state3 === 'mid' ? 'Resume' : 'Review') + '</button>' +
      (its.length ? '<button class="lu-quiz">Quiz <span aria-hidden="true">&rsaquo;</span></button>' : '') + '</span></div>';
    card.querySelector('.lu-thumb').onclick = () => openCourse(c.id);
    card.querySelector('.lu-go').onclick = () => openCourse(c.id);
    const q = card.querySelector('.lu-quiz'); if (q) q.onclick = () => startSession(its, { course: c.id });
    list.appendChild(card);
  });
  // Arrows step the row one card at a time; a swipe or trackpad scroll works too.
  // Our own glide: smooth scrollBy fights scroll-snap in some browsers and goes nowhere.
  const step = (d) => {
    const w = list.querySelector('.lu-card'); if (!w) return;
    const from = list.scrollLeft, to = Math.max(0, Math.min(list.scrollWidth - list.clientWidth, from + d * (w.offsetWidth + 20)));
    const t0 = performance.now(), dur = 520;
    list.style.scrollSnapType = 'none';
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      list.scrollLeft = from + (to - from) * e;
      if (k < 1) requestAnimationFrame(tick); else { list.style.scrollSnapType = ''; sync(); }
    };
    requestAnimationFrame(tick);
  };
  const prev = $('#luprev'), nxt = $('#lunext');
  const sync = () => { prev.disabled = list.scrollLeft < 8; nxt.disabled = list.scrollLeft + list.clientWidth > list.scrollWidth - 8; };
  prev.onclick = () => step(-1); nxt.onclick = () => step(1);
  list.addEventListener('scroll', sync, { passive: true }); sync();
}

function calibrationPanel() {
  const log = state.reviewLog.filter((r) => r.confidence);
  if (log.length < 8) return '';
  const rows = [['certain', 'Certain'], ['fairly', 'Fairly sure'], ['unsure', 'Not sure']].map(([k, label]) => {
    const g = log.filter((r) => r.confidence === k);
    const acc = g.length ? g.filter((r) => r.correct).length / g.length : null;
    return '<div><div class="k">' + label + '</div><div class="v">' + (acc == null ? '—' : pct(acc, 0)) +
      '</div><div class="tiny">' + g.length + ' answers</div></div>';
  }).join('');
  return '<div class="sectitle">Your calibration</div>' +
    '<p class="tiny" style="margin:-6px 0 0;max-width:64ch">How often you were right, grouped by how sure you said you were. People are reliably overconfident — in one study, learners whose actual retention ranged from 33% to 80% all predicted about 50%. If "Certain" is well below 100%, that gap is the thing to fix.</p>' +
    '<div class="calib">' + rows + '</div>';
}

function showMethod() {
  openModal('How this works',
    '<div class="lessonbody">' +
    '<p><b>Reading does not count.</b> A concept is only marked as holding once you have recalled it correctly on a later day. Karpicke &amp; Roediger (2008) found that items dropped from testing after one correct recall fell to 33% at one week, while items kept in retrieval held around 80%.</p>' +
    '<p><b>Questions come back on a schedule.</b> Each item has its own interval, expanding when you recall it easily and shortening when you do not. The first review is a day later, the second about a week, then it stretches out.</p>' +
    '<p><b>Similar things are deliberately mixed together.</b> The sixteen scorecard criteria are confusable, and mixing confusable categories is what forces you to notice what distinguishes them. Definitions are not mixed — for paired-associate material, interleaving actually hurts.</p>' +
    '<p><b>Wrong answers are the mechanism, not failure.</b> Difficulty is what produces durable memory. A session where you get 70% right on mixed items is better learning than 95% on blocked ones, so read the score at the end of a quiz as a guide to what to revisit, not a grade.</p>' +
    '<p><b>The distractors are real mistakes.</b> Every wrong option is something a novice actually believes, usually drawn from an adjacent criterion. Working out why each one is wrong is a second retrieval, and it is where most of the benefit comes from.</p>' +
    '</div>');
}

/* ── one course: overview, then its lessons ────────────────────────────── */
function renderTrack(root) {
  const c = courseById(view.track), pr = courseProgress(c.id), r = readMap();
  const ls = lessonsByTrack(c.id);
  const next = ls.find((l) => !r[l.id]);
  const n = COURSES.indexOf(c) + 1;
  root.innerHTML = '<button class="btn ghost sm" id="back">&larr; All courses</button>' +
    '<div class="chero"><div class="chero-t"><span class="cnum">Course ' + n + ' of ' + COURSES.length + '</span>' +
      '<h1 class="big">' + esc(c.name) + '</h1><p class="lede">' + esc(c.tag) + '</p>' +
      '<div class="cstats"><span><b>' + pr.lessons + '</b>lessons</span><span><b>' + pr.items + '</b>quiz questions</span><span><b>' + pr.minutes + '</b>minutes</span></div>' +
      '<div class="cprog">' + pbar(pr.pct) + '<span>' + Math.round(pr.pct * 100) + '% &middot; ' + pr.read + ' of ' + pr.lessons + ' read &middot; ' + pr.met + ' of ' + pr.items + ' answered</span></div>' +
      '<div class="btnrow"><button class="btn" id="cstart">' + (pr.read === 0 ? 'Start course' : next ? 'Continue: ' + esc(next.title) : 'Read it again') + '</button>' +
      '<button class="btn ghost sm" id="quiztrack">Take the quiz</button></div></div>' +
      '<div class="chero-a">' + art(c.id) + '</div></div>' +
    '<div class="sectitle">What you&rsquo;ll learn</div><ul class="clearn">' + c.points.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
    '<div class="sectitle">Lessons</div><div id="lessonlist"></div>';
  $('#back').onclick = () => show({ mode: 'tracks' });
  $('#quiztrack').onclick = () => startSession(itemsForTrack(c.id), { course: c.id });
  $('#cstart').onclick = () => show({ mode: 'lesson', track: c.id, lesson: (next || ls[0]).id });
  const list = $('#lessonlist');
  ls.forEach((l, i) => {
    const isRead = !!r[l.id], st = lessonStatus(l);
    const b = el('button', 'lessonrow' + (isRead ? ' read' : ''));
    b.innerHTML = '<span class="ln">' + (isRead ? '&#10003;' : (i + 1)) + '</span>' +
      '<span class="lt"><b>' + esc(l.title) + '</b><span>' + esc(l.short) + '</span></span>' +
      '<span class="st st-' + st + '">' + (st === 'new' ? (isRead ? 'Read' : 'Not started') : st === 'known' ? 'Mastered' : 'Quizzed') + '</span>' +
      '<span class="gc"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 5l7 7-7 7"/></svg></span>';
    b.onclick = () => show({ mode: 'lesson', track: c.id, lesson: l.id });
    list.appendChild(b);
  });
}

function renderLesson(root) {
  const l = lessonById(view.lesson);
  const c = courseById(l.track);
  const its = itemsForLesson(l.id);
  const all = lessonsByTrack(l.track), i = all.findIndex((x) => x.id === l.id);
  markRead(l.id);
  const last = i === all.length - 1;
  root.innerHTML = '<button class="btn ghost sm" id="back">&larr; ' + esc(c.name) + '</button>' +
    '<div class="lprog"><span>Lesson ' + (i + 1) + ' of ' + all.length + '</span>' + pbar((i + 1) / all.length) + '</div>' +
    '<div class="hero" style="margin-top:14px"><div class="kicker"><span class="dotb"></span>' + esc(l.short) + '</div>' +
    '<h1 class="big">' + esc(l.title) + '</h1></div>' +
    '<div class="lessonbody">' + l.body.map((p) => '<p>' + md(p) + '</p>').join('') + '</div>' +
    '<div class="btnrow lnav">' +
      (i > 0 ? '<button class="btn ghost sm" id="prev">&larr; Back</button>' : '') +
      (its.length ? '<button class="btn ghost sm" id="quizthis">Quiz me on this</button>' : '') +
      '<button class="btn" id="next">' + (last ? 'Finish: take the course quiz' : 'Next lesson &rarr;') + '</button></div>';
  const open = (id) => show({ mode: 'lesson', track: l.track, lesson: id });
  $('#back').onclick = () => show({ mode: 'track', track: l.track });
  if ($('#prev')) $('#prev').onclick = () => open(all[i - 1].id);
  if ($('#quizthis')) $('#quizthis').onclick = () => startSession(its, { fixed: true, title: l.title });
  $('#next').onclick = () => { if (last) { view = { mode: 'track', track: l.track }; startSession(itemsForTrack(l.track), { course: l.track }); } else open(all[i + 1].id); };
}

/* ── quiz session ──────────────────────────────────────────────────────── */
/**
 * A quiz. With opts.course it is that course's quiz: every question in the
 * course, once each, so the count is fixed and the same every time. opts.fixed
 * does the same for any list (a lesson, or the questions just missed). With
 * neither, it is the Daily review: what spaced repetition says is due, plus a
 * few new ones. Every answer is graded and scheduled either way.
 */
export function startSession(pool, opts = {}) {
  const items = pool || ITEMS;
  let queue;
  if (opts.course || opts.fixed) queue = interleave(shuffled(items));
  else {
    queue = buildSession(items, state.srs, { maxItems: 20, maxNew: 5 }).queue;
    if (!queue.length) queue = items.slice(0, 12);
  }
  const c = opts.course && courseById(opts.course);
  session = { queue, i: 0, answered: 0, right: 0, missed: {}, results: [], streak: 0, startedAt: Date.now(),
    course: opts.course || null, title: c ? c.name : (opts.title || 'Daily review'), pool: items, fixed: !!(opts.course || opts.fixed),
    phase: 'ask', chosen: null, correct: null, committed: false, shown: Date.now(), picks: [], view: null };
  bindQuizKeys();
  renderLearn();
}
export function inSession() { return !!session; }

/** The glass bar pinned above the tab bar during a quiz. It lives on <body> because the
 *  panels are transformed, which would break position:fixed inside them. */
function qzBar() {
  let b = document.getElementById('qzbar');
  if (!b) {
    b = document.createElement('div'); b.id = 'qzbar'; b.className = 'glassbar';
    b.innerHTML = '<button id="qzback" type="button">&lsaquo; Back</button><span id="qzpos"></span><button id="qzfwd" type="button">Next &rsaquo;</button>';
    document.body.appendChild(b);
    b.querySelector('#qzback').onclick = () => quizBack();
    b.querySelector('#qzfwd').onclick = () => quizForward();
  }
  return b;
}
function dropQzBar() { const b = document.getElementById('qzbar'); if (b) b.remove(); }
function syncQzBar() {
  if (!session) return dropQzBar();
  const b = qzBar(), at = session.view == null ? session.i : session.view;
  b.querySelector('#qzpos').textContent = (at + 1) + ' of ' + session.queue.length;
  b.querySelector('#qzback').disabled = at === 0;
  // Live question not answered yet: Next waits for an answer.
  b.querySelector('#qzfwd').disabled = session.view == null && session.phase !== 'feedback';
  b.querySelector('#qzfwd').innerHTML = (session.view == null && session.i === session.queue.length - 1 && session.phase === 'feedback') ? 'Results &rsaquo;' : 'Next &rsaquo;';
}
function quizBack() {
  if (!session) return;
  const at = session.view == null ? session.i : session.view;
  if (at === 0) return;
  session.view = at - 1; drawReview(); syncQzBar();
}
function quizForward() {
  if (!session) return;
  if (session.view != null) {
    session.view += 1;
    if (session.view >= session.i) { session.view = null; drawItem(session.queue[session.i]); }
    else drawReview();
    return syncQzBar();
  }
  nextQuestion();
}
/** An earlier question, shown as it was answered. Read only. */
function drawReview() {
  const k = session.view, item = session.queue[k], p = session.picks[k] || {};
  const c = $('#qcard'); if (!c) return;
  const body = '<div class="choices">' + item.options.map((o, i) => {
    let cls = 'choice c' + i, key = 'ABCD'[i];
    if (i === item.answer) { cls += ' right'; key = '&#10003;'; }
    else if (i === p.chosen) { cls += ' wrong'; key = '&#10005;'; }
    return '<button class="' + cls + '" disabled><span class="key">' + key + '</span><span>' + esc(o) + '</span></button>';
  }).join('') + '</div>';
  c.innerHTML = '<div class="qz-reviewtag">Looking back &middot; question ' + (k + 1) + '</div><div class="quizq">' + md(item.q) + '</div>' + body +
    '<div class="feedback qz-fb' + (p.correct ? '' : ' miss') + '"><div class="fh"><span>' + (p.correct ? 'Correct' : 'Not quite') + '</span></div><div>' + md(item.why) + '</div></div>';
  const cnt = $('#qzcount'); if (cnt) cnt.textContent = 'Question ' + (k + 1) + ' of ' + session.queue.length;
}

function shuffled(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** A to D (or 1 to 4) picks an answer; Enter moves on once the answer is shown. */
let keysBound = false;
function bindQuizKeys() {
  if (keysBound) return; keysBound = true;
  document.addEventListener('keydown', (e) => {
    if (!session || document.body.dataset.panel !== 'learn' || e.metaKey || e.ctrlKey || e.altKey) return;
    if ($('#modal') && $('#modal').classList.contains('on')) return;
    const t = (e.target && e.target.tagName) || '';
    if (session.phase === 'ask' && !/^(INPUT|TEXTAREA)$/.test(t)) {
      const k = 'abcd'.indexOf(e.key.toLowerCase()), n = '1234'.indexOf(e.key), pick = k >= 0 ? k : n;
      const b = pick >= 0 && $('#qcard [data-opt="' + pick + '"]');
      if (b) { e.preventDefault(); b.click(); }
    } else if ((session.phase === 'feedback' || session.view != null) && (e.key === 'Enter' || e.key === 'ArrowRight')) {
      // Whatever has focus. After "Read the concept" closes, focus returns to that
      // link, and letting Enter activate it would just reopen the dialog.
      e.preventDefault(); quizForward();
    }
    if (e.key === 'ArrowLeft' && !/^(INPUT|TEXTAREA)$/.test(t)) { e.preventDefault(); quizBack(); }
  });
}

const QUIZ_ART = { core: 'core', scorecard: 'scorecard', diamond: 'diamond', model: 'model', operator: 'operator' };

function renderSession(root) {
  if (session.i >= session.queue.length) return renderDone(root);
  const item = session.queue[session.i], total = session.queue.length;
  const segs = session.queue.map((_, k) => '<i class="' +
    (k < session.results.length ? (session.results[k] ? 'ok' : 'no') : k === session.i ? 'now' : '') + '"></i>').join('');
  root.innerHTML =
    '<div class="qz-head">' +
      '<div class="qz-t"><span class="qz-art">' + art(QUIZ_ART[session.course] || 'companies') + '</span>' +
        '<div><b>' + esc(session.title) + (session.course ? ' quiz' : '') + '</b><span id="qzcount">Question ' + (session.i + 1) + ' of ' + total + '</span></div></div>' +
      '<div class="qz-r"><span id="qzstreak"></span><button id="endsession" class="qz-end">End quiz</button></div>' +
    '</div>' +
    '<div class="qz-segs" id="qzsegs">' + segs + '</div>' +
    '<div class="quizcard qz-card qz-in" id="qcard"></div>';
  streakChip();
  // Ending early still counts what was answered, and says so.
  $('#endsession').onclick = () => {
    if (session && session.answered) { session.ended = true; renderDone(root); }
    else { session = null; dropQzBar(); renderLearn(); }
  };
  drawItem(item);
  syncQzBar();
}

function streakChip() {
  const s = $('#qzstreak'); if (!s) return;
  s.innerHTML = session.streak >= 3 ? '<span class="qz-streak">' + session.streak + ' in a row</span>' : '';
}

function drawItem(item) {
  const c = $('#qcard'), done = session.phase !== 'ask';
  let body;
  if (item.format === 'cloze') {
    body = '<div class="qz-cloze"><input class="clozein' + (done ? (session.correct ? ' right' : ' wrong') : '') + '" id="clozein" placeholder="Type your answer" autocomplete="off" ' +
      (done ? 'disabled' : '') + ' value="' + (session.chosen ? esc(session.chosen) : '') + '">' +
      (done ? '' : '<button class="btn" id="submitcloze">Check</button>') + '</div>';
  } else {
    body = '<div class="choices">' + item.options.map((o, i) => {
      let cls = 'choice c' + i, key = 'ABCD'[i];
      if (done) {
        if (i === item.answer) { cls += ' right'; key = '&#10003;'; }
        else if (i === session.chosen) { cls += ' wrong'; key = '&#10005;'; }
        if (i === session.chosen) cls += ' picked';
      }
      return '<button class="' + cls + '" data-opt="' + i + '"' + (done ? ' disabled' : '') + '>' +
        '<span class="key">' + key + '</span><span>' + esc(o) + '</span></button>';
    }).join('') + '</div>';
  }
  c.innerHTML = '<div class="quizq">' + md(item.q) + '</div>' + body + (done ? feedbackBlock(item) : '');

  $$('[data-opt]', c).forEach((b) => (b.onclick = () => answer(item, Number(b.dataset.opt))));
  if ($('#submitcloze')) {
    const go = () => answer(item, $('#clozein').value.trim());
    $('#submitcloze').onclick = go;
    // stopPropagation: the same Enter must not also reach the page handler and skip the feedback.
    $('#clozein').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(); } };
    $('#clozein').focus();
  }
  if (done) {
    const lb = $('#tolesson', c);
    // In a dialog, so reading the concept does not throw the quiz away.
    if (lb) lb.onclick = () => { const l = lessonById(item.lesson); if (l) openModal(l.title, lessonHtml(l)); };
    if (session.correct) burst($(item.format === 'cloze' ? '.qz-cloze' : '.choice.right', c), 14);
    requestAnimationFrame(() => {
      const n = $('.qz-fb', c); if (!n) return;
      if (n.getBoundingClientRect().bottom > window.innerHeight - 150) n.scrollIntoView({ block: 'end', behavior: 'smooth' });
    });
  }
}

/** Little coloured squares that fly out of an element. Decoration only. */
const SPARK = ['#4BEA98', '#A98BFF', '#FF7DB5', '#5EB0FF', '#FFC93C', '#FF8A3D'];
function burst(host, n) {
  if (!host || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  for (let k = 0; k < n; k++) {
    const s = document.createElement('i');
    s.className = 'qz-spark';
    const a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 70;
    s.style.cssText = '--x:' + (8 + Math.random() * 84) + '%;--c:' + SPARK[k % SPARK.length] + ';--dx:' + Math.round(Math.cos(a) * d) + 'px;--dy:' +
      Math.round(Math.sin(a) * d * 0.6) + 'px;--r:' + Math.round(Math.random() * 360) + 'deg';
    host.appendChild(s);
    setTimeout(() => s.remove(), 900);
  }
}

function feedbackBlock(item) {
  const good = session.correct, last = session.i === session.queue.length - 1;
  return '<div class="feedback qz-fb' + (good ? '' : ' miss') + '">' +
    '<div class="fh"><span>' + (good ? 'Correct' : 'Not quite') + '</span>' +
    '<button id="tolesson" style="color:var(--brand);font-weight:600;font-size:13px">Read the concept &rarr;</button></div>' +
    (!good && item.format === 'cloze' ? '<div class="qz-ans">Answer: <b>' + esc(item.answers[0]) + '</b></div>' : '') +
    '<div>' + md(item.why) + '</div></div>' +
    '<div class="qz-next"><span class="tiny">' + (last ? 'Press Next for your results' : 'Press Next') + ' or ' + (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? 'Return' : 'Enter') + '</span></div>';
}

function answer(item, value) {
  let correct;
  if (item.format === 'cloze') {
    // An empty box is not an answer; do not grade it as a miss.
    if (!String(value).trim()) { const f = $('#clozein'); if (f) f.focus(); return; }
    const norm = String(value).toLowerCase().replace(/[^a-z0-9. ]/g, '').trim();
    correct = item.answers.some((a) => norm === String(a).toLowerCase().trim());
  } else correct = value === item.answer;
  session.chosen = value; session.correct = correct; session.phase = 'feedback';
  session.results[session.i] = correct;
  session.picks[session.i] = { chosen: value, correct };
  session.streak = correct ? session.streak + 1 : 0;
  commit(item);
  const seg = $$('#qzsegs i')[session.i]; if (seg) seg.className = correct ? 'ok' : 'no';
  streakChip();
  drawItem(item);
  syncQzBar();
}

/** Kept for callers that leave mid-question; answers are recorded the moment they are given. */
export function finalizePending() {}

function commit(item) {
  if (session.committed) return;
  const latency = Date.now() - session.shown;
  // Right answers are graded by how quickly they came; wrong ones come back soonest.
  const g = session.correct ? autoGrade(true, latency, 6000, null) : GRADE.AGAIN;
  state.srs[item.id] = review(state.srs[item.id] || newCard(item.id), g, Date.now(), {});
  logReview({ item: item.id, node: item.node, type: item.type, grade: g, correct: !!session.correct, confidence: null, latency, at: Date.now() });
  saveLocal(); queueSrsPush();
  if (session.correct) session.right += 1; else session.missed[item.id] = item;
  session.answered += 1; session.committed = true;
}

function nextQuestion() {
  if (!session || session.phase !== 'feedback') return;
  session.i += 1; session.phase = 'ask';
  session.chosen = null; session.correct = null; session.committed = false; session.shown = Date.now();
  renderLearn();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderDone(root) {
  // renderDone clears `session` below, so the class has to come off here.
  $('#p-learn').classList.remove('insession');
  const was = session, total = was.answered, right = was.right, missedItems = Object.values(was.missed);
  flushNow();
  session = null;
  dropQzBar();
  const p = total ? Math.round((right / total) * 100) : 0;
  const tone = p >= 80 ? 'up' : p >= 60 ? 'warn' : 'down';
  const head = p === 100 ? 'Perfect score' : p >= 80 ? 'Nicely done' : p >= 60 ? 'Getting there' : 'Worth another pass';
  const topics = missedItems.map((i) => lessonById(i.lesson)).filter((l, k, a) => l && a.indexOf(l) === k);
  root.innerHTML = '<div class="card sessiondone qz-done">' +
    '<div class="qz-ring ' + tone + '" id="qzring"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52"/></svg>' +
      '<div><b id="qzpct">0%</b><span>' + right + ' of ' + total + ' right</span></div></div>' +
    '<div class="big">' + head + '</div>' +
    '<p class="qz-sub">' + esc(was.title) + (was.course ? ' quiz' : '') + (was.ended ? ' &middot; ended after ' + total + ' of ' + was.queue.length : '') + '</p>' +
    (topics.length ? '<div class="qz-missed"><div class="qz-mh">Go back over</div>' +
      topics.map((l) => '<button data-les="' + esc(l.id) + '">' + esc(l.title) + '</button>').join('') + '</div>' +
      '<p class="tiny" style="margin:0 auto 14px">The ones you missed come back sooner in your Daily review.</p>' : '') +
    '<div class="btnrow" style="justify-content:center">' +
      (missedItems.length ? '<button class="btn" id="redo">Retry the ' + missedItems.length + ' I missed</button>' : '') +
      '<button class="btn' + (missedItems.length ? ' ghost' : '') + '" id="another">' + (was.fixed ? 'Retake the quiz' : 'Another review') + '</button>' +
      '<button class="btn ghost" id="backtracks">Back to courses</button></div></div>';
  $$('[data-les]', root).forEach((b) => (b.onclick = () => { const l = lessonById(b.dataset.les); if (l) openModal(l.title, lessonHtml(l)); }));
  $('#backtracks').onclick = () => { view = { mode: 'tracks', track: null, lesson: null }; renderLearn(); };
  $('#another').onclick = () => (was.fixed ? startSession(was.pool, { course: was.course, fixed: true, title: was.title }) : startSession());
  if ($('#redo')) $('#redo').onclick = () => startSession(missedItems, { fixed: true, title: 'Missed questions' });
  // The ring fills and the number counts up; a strong score gets a burst.
  requestAnimationFrame(() => {
    const fg = $('#qzring .fg'); if (fg) fg.style.strokeDashoffset = String(326.7 * (1 - p / 100));
    const out = $('#qzpct'), t0 = performance.now();
    const tick = (t) => { const f = Math.min(1, (t - t0) / 1000); if (out) out.textContent = Math.round(p * (1 - Math.pow(1 - f, 3))) + '%'; if (f < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    if (p >= 80) setTimeout(() => burst($('#qzring'), 26), 700);
  });
}

/* ── lessons in a dialog ───────────────────────────────────────────────── */
function lessonHtml(l) {
  return '<div class="lessonbody">' + l.body.map((p) => '<p>' + md(p) + '</p>').join('') + '</div>';
}
function lessonsHtml(ids) {
  return ids.map(lessonById).filter(Boolean).map((l) =>
    '<h4 class="primerh">' + esc(l.title) + '</h4>' + lessonHtml(l)).join('');
}
/** The "Read the primer" buttons at the top of the three gates. */
export function openPrimer(which) {
  if (which === 'primer-a') {
    openModal('Operator primer', lessonsHtml(['op-ladder', 'op-control', 'op-operator', 'op-downside', 'op-grit']));
  } else if (which === 'primer-i') {
    openModal('What IRR is, and what it hides', lessonsHtml(['core-npv', 'core-leverage', 'out-moic', 'out-dscr']));
  } else if (which === 'primer-s') {
    openModal('The Industry Scorecard', lessonsHtml(['card-how']) +
      '<div class="anchorlist">' + SC.map((c) => '<div><b>' + (c.ask ? 'Ask' : 'Find') + '</b><span>' + esc(c.n) + '</span></div>').join('') + '</div>');
  } else {
    openModal('The Double Diamond', lessonsHtml(['dd-how', 'row-conc', 'row-sust', 'row-power', 'row-planz']));
  }
}
