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
import { newCard, review, autoGrade, isDue, buildSession, retentionForecast, GRADE } from '../srs.js';
import { state, saveLocal, queueSrsPush, queueProfilePush, logReview, flushNow } from '../store.js';
import { FLOW } from '../data/flow.js';
import { SC } from '../data/scorecard.js';
import { openModal } from '../modal.js';

let view = { mode: 'tracks', track: null, lesson: null };
let session = null;

/** Clicking "Learn" in the top nav returns to the overview rather than dropping
 *  you back into whatever lesson or session you left open. */
export function resetLearnView() { finalizePending(); session = null; view = { mode: 'tracks', track: null, lesson: null }; }

export function renderLearn() {
  const root = $('#learnroot');
  // The panel's static hero is a 267px-tall standing header. During a quiz it costs
  // nothing and, on a phone, it pushed the first answer below the fold on every item.
  // CSS hides it at <=720px while this class is on; the class is the only signal the
  // stylesheet has that a session is running.
  $('#p-learn').classList.toggle('insession', !!session);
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
const ART = {
  flow: '<path d="M20 112c40 0 40-34 80-34s40 34 80 34 40-60 80-60 30 20 40 20" fill="none" stroke="var(--brand)" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="20" cy="112" r="9" fill="var(--brand)"/><circle cx="100" cy="78" r="7" fill="var(--raise)" stroke="var(--brand)" stroke-width="4"/>' +
        '<circle cx="180" cy="112" r="7" fill="var(--raise)" stroke="var(--brand)" stroke-width="4"/><circle cx="260" cy="52" r="7" fill="var(--raise)" stroke="var(--brand)" stroke-width="4"/>' +
        '<path d="M292 40v34M292 40l20 8-20 8" fill="var(--up)" stroke="var(--up)" stroke-width="3" stroke-linejoin="round"/>',
  core: '<circle cx="92" cy="80" r="42" fill="none" stroke="var(--brand)" stroke-width="5"/><path d="M92 54v52M104 66c-3-5-8-7-13-7-8 0-13 4-13 10 0 14 27 6 27 20 0 6-6 10-14 10-6 0-11-3-14-8" fill="none" stroke="var(--brand)" stroke-width="5" stroke-linecap="round"/>' +
        '<rect x="170" y="88" width="24" height="34" rx="5" fill="var(--line2)"/><rect x="204" y="66" width="24" height="56" rx="5" fill="var(--warn)"/><rect x="238" y="40" width="24" height="82" rx="5" fill="var(--up)"/>',
  operator: '<circle cx="110" cy="54" r="20" fill="none" stroke="var(--brand)" stroke-width="5"/><path d="M74 124c0-22 16-36 36-36s36 14 36 36" fill="none" stroke="var(--brand)" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M196 122h70M196 98h56M196 74h42M196 50h28" stroke="var(--line2)" stroke-width="9" stroke-linecap="round"/><path d="M196 50h28" stroke="var(--up)" stroke-width="9" stroke-linecap="round"/>',
  diamond: '<path d="M112 28l48 52-48 52-48-52Z" fill="none" stroke="var(--brand)" stroke-width="5" stroke-linejoin="round"/><path d="M208 28l48 52-48 52-48-52Z" fill="var(--up)" opacity=".9"/>' +
        '<path d="M88 80h48M112 54v52" stroke="var(--brand)" stroke-width="3" opacity=".5"/>',
  scorecard: '<rect x="96" y="22" width="128" height="116" rx="12" fill="none" stroke="var(--brand)" stroke-width="5"/>' +
        '<path d="M116 54l8 8 14-16M116 86l8 8 14-16M116 118l8 8 14-16" fill="none" stroke="var(--up)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M154 56h50M154 88h50M154 120h34" stroke="var(--line2)" stroke-width="7" stroke-linecap="round"/>',
  model: '<path d="M40 126h240" stroke="var(--line2)" stroke-width="4" stroke-linecap="round"/><path d="M48 110l56-22 48 10 58-44 62-22" fill="none" stroke="var(--up)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="272" cy="32" r="9" fill="var(--up)"/><path d="M48 126v-16M104 126V88M152 126V98M210 126V54" stroke="var(--line2)" stroke-width="3" stroke-dasharray="4 5"/>'
};
const art = (k) => '<svg viewBox="0 0 320 160" role="img" aria-hidden="true">' + ART[k] + '</svg>';

const COURSES = [
  { id: 'flow', name: 'Start here: the ETA flow', tag: 'How buying a business works, start to finish.',
    points: ['The 18 steps from choosing a path to running the business', 'What an NDA, an LOI and due diligence are', 'Where the scorecards and the deal model fit'] },
  { id: 'core', name: 'Money basics', tag: 'The handful of money words everything else uses.',
    points: ['What SDE and EBITDA mean, and why the gap matters', 'How borrowing makes returns bigger and riskier', 'What usually happens to people who buy a business'] },
  { id: 'scorecard', name: 'The Industry Scorecard', tag: 'Sixteen quick checks on a business and its industry.',
    points: ['What each of the sixteen checks looks for', 'Which ones to ask the owner and which to research', 'How the total and the score are worked out'] },
  { id: 'diamond', name: 'The Double Diamond', tag: 'Customers, competitors, team and suppliers.',
    points: ['The four groups and the four questions asked of each', 'How boxes become grades, a Total and a Lowest', 'The rule that decides Go Forward: yes or no'] },
  { id: 'model', name: 'Pricing a deal', tag: 'What to pay, and what you get back.',
    points: ['Every number you enter in the deal model', 'What IRR, MOIC and loan coverage tell you', 'How to stress a deal before you trust it'] },
  { id: 'operator', name: 'Are you an owner?', tag: 'What owning and running a business asks of you.',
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
const pbar = (v) => '<span class="cbar"><i style="width:' + Math.round(v * 100) + '%"></i></span>';
function openCourse(id) {
  if (id === 'flow') { const b = document.querySelector('#mainnav [data-go="flow"]'); if (b) b.click(); return; }
  view = { mode: 'track', track: id }; renderLearn(); window.scrollTo({ top: 0, behavior: 'instant' });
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
    '<div class="coursegrid" id="courselist"></div>' +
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
    const pr = prog[n];
    const b = el('button', 'coursecard' + (pr.pct >= 1 ? ' done' : ''));
    b.innerHTML = '<span class="cart">' + art(c.id) + '</span>' +
      '<span class="cbody"><span class="cnum">Course ' + (n + 1) + '</span><h3>' + esc(c.name) + '</h3><p>' + esc(c.tag) + '</p>' +
      '<span class="cmeta">' + pbar(pr.pct) + '<span>' + (pr.pct >= 1 ? 'Finished' : pr.pct > 0 ? Math.round(pr.pct * 100) + '%' : 'Not started') + '</span></span>' +
      '<span class="cfoot">' + pr.lessons + (c.id === 'flow' ? ' steps' : ' lessons') + (pr.items ? ' &middot; ' + pr.items + ' questions' : '') + ' &middot; about ' + pr.minutes + ' min</span></span>';
    b.onclick = () => openCourse(c.id);
    list.appendChild(b);
  });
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
    '<p><b>Wrong answers are the mechanism, not failure.</b> Difficulty is what produces durable memory. A session where you get 70% right on mixed items is better learning than 95% on blocked ones, which is why there is no accuracy score anywhere in this module.</p>' +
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
  $('#back').onclick = () => { view = { mode: 'tracks' }; renderLearn(); };
  $('#quiztrack').onclick = () => startSession(itemsForTrack(c.id));
  $('#cstart').onclick = () => { view = { mode: 'lesson', track: c.id, lesson: (next || ls[0]).id }; renderLearn(); window.scrollTo({ top: 0, behavior: 'instant' }); };
  const list = $('#lessonlist');
  ls.forEach((l, i) => {
    const isRead = !!r[l.id], st = lessonStatus(l);
    const b = el('button', 'lessonrow' + (isRead ? ' read' : ''));
    b.innerHTML = '<span class="ln">' + (isRead ? '&#10003;' : (i + 1)) + '</span>' +
      '<span class="lt"><b>' + esc(l.title) + '</b><span>' + esc(l.short) + '</span></span>' +
      '<span class="st st-' + st + '">' + (st === 'new' ? (isRead ? 'Read' : 'Not started') : st === 'known' ? 'Mastered' : 'Quizzed') + '</span>' +
      '<span class="gc"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 5l7 7-7 7"/></svg></span>';
    b.onclick = () => { view = { mode: 'lesson', track: c.id, lesson: l.id }; renderLearn(); window.scrollTo({ top: 0, behavior: 'instant' }); };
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
  const open = (id) => { view.lesson = id; renderLearn(); window.scrollTo({ top: 0, behavior: 'instant' }); };
  $('#back').onclick = () => { view = { mode: 'track', track: l.track }; renderLearn(); };
  if ($('#prev')) $('#prev').onclick = () => open(all[i - 1].id);
  if ($('#quizthis')) $('#quizthis').onclick = () => startSession(its);
  $('#next').onclick = () => { if (last) { view = { mode: 'track', track: l.track }; startSession(itemsForTrack(l.track)); } else open(all[i + 1].id); };
}

/* ── quiz session ──────────────────────────────────────────────────────── */
export function startSession(pool) {
  const built = buildSession(pool || ITEMS, state.srs, { maxItems: 20, maxNew: 5 });
  let queue = built.queue;
  if (!queue.length) queue = (pool || ITEMS).slice(0, 12);
  session = { queue, i: 0, answered: 0, right: 0, missed: {}, relearn: [], relearnCount: {}, startedAt: Date.now(),
               confidence: null, phase: 'ask', chosen: null, correct: null, shown: Date.now() };
  renderLearn();
}
export function inSession() { return !!session; }

function renderSession(root) {
  if (session.i >= session.queue.length) {
    if (session.relearn.length) { session.queue = session.queue.concat(session.relearn); session.relearn = []; }
    else return renderDone(root);
  }
  const item = session.queue[session.i];
  const total = session.queue.length;
  root.innerHTML =
    '<div class="qmeta"><span>' + (session.i + 1) + ' of ' + total + '</span>' +
      '<span class="qbar"><i style="width:' + ((session.i / total) * 100) + '%"></i></span>' +
      '<button id="endsession" style="color:var(--tx3);font-size:12px">End session</button></div>' +
    '<div class="quizcard" id="qcard"></div>';
  // Ending early still counts what was answered, and says so, rather than
  // dropping back to the overview as if nothing had happened.
  $('#endsession').onclick = () => {
    finalizePending();
    if (session && session.answered) { session.i = session.queue.length; session.relearn = []; renderDone(root); }
    else { session = null; renderLearn(); }
  };
  drawItem(item);
}

function drawItem(item) {
  const c = $('#qcard');
  const conf = session.phase === 'ask'
    ? '<div class="confid"><span>Before you answer &mdash; how sure are you?</span>' +
      ['unsure|Not sure', 'fairly|Fairly sure', 'certain|Certain'].map((x) => {
        const [k, l] = x.split('|');
        return '<button data-conf="' + k + '" aria-pressed="' + (session.confidence === k ? 'true' : 'false') + '">' + l + '</button>';
      }).join('') + '</div>'
    : '';
  let body;
  if (item.format === 'cloze') {
    body = '<input class="clozein" id="clozein" placeholder="type your answer" autocomplete="off" ' +
      (session.phase === 'ask' ? '' : 'disabled') + ' value="' + (session.chosen ? esc(session.chosen) : '') + '">' +
      (session.phase === 'ask' ? '<div class="btnrow"><button class="btn sm" id="submitcloze">Check</button></div>' : '');
  } else {
    body = '<div class="choices">' + item.options.map((o, i) => {
      let cls = 'choice';
      if (session.phase !== 'ask') {
        if (i === item.answer) cls += ' right';
        else if (i === session.chosen) cls += ' wrong';
      }
      return '<button class="' + cls + '" data-opt="' + i + '"' + (session.phase !== 'ask' ? ' disabled' : '') + '>' +
        '<span class="key">' + 'ABCD'[i] + '</span><span>' + esc(o) + '</span></button>';
    }).join('') + '</div>';
  }
  c.innerHTML = conf + '<div class="quizq">' + md(item.q) + '</div>' + body +
    (session.phase === 'ask' ? '' : feedbackBlock(item));

  // Saying how sure you are redraws the whole card, which destroys the chip you
  // just pressed and drops focus on <body> — so the next Space pages the
  // document down instead of acting. learn.js does not route through
  // keepInPlace(), so the restore that lives there does not reach this; put it
  // back by identity, on the chip that replaced the one you pressed.
  // Positionally nothing moves (the answers below hold at 0.0px), so this is
  // focus only and preventScroll keeps it that way.
  $$('[data-conf]', c).forEach((b) => (b.onclick = () => {
    const k = b.dataset.conf;
    session.confidence = k; drawItem(item);
    // Cloze is the exception. The redraw above ends by focusing #clozein, which
    // is where a learner who is about to type the answer needs to be; pulling
    // focus back to the chip would swallow every keystroke until they clicked
    // the field again. So on a cloze item the redraw's own choice stands.
    if (item.format === 'cloze') return;
    const again = $('#qcard [data-conf="' + k + '"]');
    if (again) again.focus({ preventScroll: true });
  }));
  // Deliberately NOT done after answer() or grade(): those replace the card or
  // advance to a different item on purpose, and restoring focus by position
  // there would leave a live Space sitting on a control the learner never chose.
  $$('[data-opt]', c).forEach((b) => (b.onclick = () => answer(item, Number(b.dataset.opt))));
  if ($('#submitcloze')) {
    const go = () => answer(item, $('#clozein').value.trim());
    $('#submitcloze').onclick = go;
    $('#clozein').onkeydown = (e) => { if (e.key === 'Enter') go(); };
    $('#clozein').focus();
  }
  if (session.phase !== 'ask') {
    $$('[data-grade]', c).forEach((b) => (b.onclick = () => grade(item, Number(b.dataset.grade))));
    const lb = $('#tolesson', c);
    // In a dialog, so reading the concept does not throw the session away.
    if (lb) lb.onclick = () => { const l = lessonById(item.lesson); if (l) openModal(l.title, lessonHtml(l)); };
    // The rating decides when this comes back; make sure it is on screen.
    requestAnimationFrame(() => {
      const g = $('.grades', c); if (!g) return;
      const r = g.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 76) g.scrollIntoView({ block: 'end', behavior: 'smooth' });
    });
  }
}

function feedbackBlock(item) {
  const good = session.correct;
  const confidentWrong = !good && session.confidence === 'certain';
  return '<div class="feedback' + (good ? '' : ' miss') + '">' +
    '<div class="fh"><span>' + (good ? 'Correct' : confidentWrong ? 'Worth a second look' : 'Not quite') + '</span>' +
    '<button id="tolesson" style="color:var(--brand);font-weight:600;font-size:13px">Read the concept &rarr;</button></div>' +
    '<div>' + md(item.why) + '</div>' +
    (confidentWrong ? '<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)">You were certain and it was wrong. That is the most correctable kind of error — and the most likely to come back, so this one returns later in the session and again sooner than usual.</div>' : '') +
    '</div>' +
    gradeButtons();
}

function whenLabel(d) {
  if (d <= 1) return 'tomorrow';
  if (d < 14) return 'in ' + d + ' days';
  if (d < 60) return 'in ' + Math.round(d / 7) + ' weeks';
  return 'in ' + Math.round(d / 30) + ' months';
}

/**
 * Only ever offer a rating the scheduler will honour.
 *
 * `grade()` forces a missed item to Again, and caps an unsure-but-correct
 * answer at Hard. The old block printed all four buttons regardless, so on a
 * wrong answer every button did exactly the same thing — the UI asked a
 * question and then threw the answer away, which is unreadable rather than
 * merely redundant. Each button now states its own consequence in days,
 * because the effect of a rating is on timing, not on a score.
 */
function gradeButtons() {
  if (!session.correct) {
    return '<div class="grades g1">' +
      '<button data-grade="' + GRADE.AGAIN + '"><b>Got it — keep going</b>' +
      '<span>this one comes back before the session ends</span></button>' +
      '</div>';
  }

  // Only the ratings the scheduler will honour: grade() caps an unsure-but-
  // correct answer at Hard, so Good and Easy are not offered there.
  const opts = session.confidence === 'unsure'
    ? [[GRADE.AGAIN, 'Still shaky'], [GRADE.HARD, 'Right, but a struggle']]
    : [[GRADE.AGAIN, 'Still shaky'], [GRADE.HARD, 'A struggle'],
       [GRADE.GOOD, 'Knew it'], [GRADE.EASY, 'Instantly']];

  return '<div class="grades g' + opts.length + '">' +
    '<span class="ghint">How did recalling that feel? It sets how soon this one comes back.</span>' +
    opts.map(function (o) {
      return '<button data-grade="' + o[0] + '"><b>' + o[1] + '</b></button>';
    }).join('') +
    '</div>';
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
  drawItem(item);
}

/**
 * An answer that was given but never rated — the learner reloaded, closed the
 * tab, left the panel or ended the session on the feedback screen. Record it
 * with the rating the scheduler would have assumed, so the work is not lost.
 */
export function finalizePending() {
  if (!session || session.phase !== 'feedback') return;
  const item = session.queue[session.i]; if (!item) return;
  commit(item, session.correct ? GRADE.GOOD : GRADE.AGAIN);
  session.phase = 'done';
}

function commit(item, q) {
  const latency = Date.now() - session.shown;
  const confidentWrong = !session.correct && session.confidence === 'certain';
  // The learner's button wins, but a wrong answer can never grade above Again,
  // and an unsure-but-correct answer is capped at Hard — those are the fragile
  // ones that feedback rescues and optimistic scheduling loses.
  let g = q;
  if (!session.correct) g = GRADE.AGAIN;
  else if (session.confidence === 'unsure') g = Math.min(q, GRADE.HARD);
  else g = q == null ? autoGrade(true, latency, 6000, session.confidence) : q;

  state.srs[item.id] = review(state.srs[item.id] || newCard(item.id), g, Date.now(), { confidentWrong });
  logReview({
    item: item.id, node: item.node, type: item.type, grade: g,
    correct: !!session.correct, confidence: session.confidence || null, latency, at: Date.now()
  });
  saveLocal(); queueSrsPush();
  if (session.correct) session.right += 1; else session.missed[item.id] = item;
  session.answered += 1;
}

function grade(item, q) {
  commit(item, q);

  // End on a success where possible: a missed item comes back later in the same
  // session. Capped at two extra attempts — an item you cannot get today is not
  // learned by grinding it now, it is learned by meeting it again tomorrow, and
  // an uncapped loop would trap a struggling learner in a session with no exit.
  if (!session.correct) {
    const tries = session.relearnCount[item.id] || 0;
    if (tries < 2 && !session.relearn.includes(item)) {
      session.relearn.push(item);
      session.relearnCount[item.id] = tries + 1;
    }
  }
  session.i += 1; session.phase = 'ask'; session.confidence = null;
  session.chosen = null; session.correct = null; session.shown = Date.now();
  renderLearn();
}

function renderDone(root) {
  // renderDone clears `session` below, so the toggle at the top of renderLearn() has
  // already run for the last time with a session in hand — the class has to come off here.
  $('#p-learn').classList.remove('insession');
  const n = session.answered, right = session.right, missedItems = Object.values(session.missed);
  flushNow();
  const nextDue = ITEMS.map((i) => state.srs[i.id]).filter((c) => c && c.due)
    .sort((a, b) => a.due - b.due)[0];
  const when = nextDue ? Math.max(1, Math.round((nextDue.due - Date.now()) / 864e5)) : 1;
  const dueThen = ITEMS.filter((i) => { const c = state.srs[i.id]; return c && c.due && c.due <= Date.now() + when * 864e5; }).length;
  const f = retentionForecast(ITEMS, state.srs, 90);
  session = null;
  root.innerHTML = '<div class="card sessiondone">' +
    '<div class="big">Session complete</div>' +
    '<div class="donestats"><div><b class="up">' + right + '</b><span>right</span></div>' +
      '<div><b' + (n - right ? ' class="warn"' : '') + '>' + (n - right) + '</b><span>missed</span></div>' +
      '<div><b>' + f.held + ' / ' + f.total + '</b><span>holding at 90 days</span></div></div>' +
    (missedItems.length ? '<p class="tiny" style="max-width:52ch;margin:0 auto 4px">Coming back sooner: ' +
      missedItems.slice(0, 6).map((i) => esc((lessonById(i.lesson) || {}).title || i.node)).filter((t, k, a) => a.indexOf(t) === k).join(', ') + '.</p>' : '') +
    '<div class="comeback"><div class="cb-k">Come back ' + whenLabel(when) + '</div>' +
      '<div class="cb-v">About ' + Math.max(1, dueThen) + ' item' + (dueThen === 1 ? '' : 's') + ' will be due. Coming back then is the part that turns this into retention — the gap is doing the work, not the session you just finished.</div></div>' +
    '<div class="btnrow" style="justify-content:center">' +
      (missedItems.length ? '<button class="btn" id="redo">Review what I missed</button>' : '') +
      '<button class="btn' + (missedItems.length ? ' ghost sm' : '') + '" id="another">Another session</button>' +
      '<button class="btn ghost sm" id="backtracks">Back to courses</button></div></div>';
  $('#backtracks').onclick = () => { view = view.track ? { mode: 'track', track: view.track } : { mode: 'tracks' }; renderLearn(); };
  $('#another').onclick = () => startSession();
  if ($('#redo')) $('#redo').onclick = () => {
    session = { queue: missedItems, i: 0, answered: 0, right: 0, missed: {}, relearn: [], relearnCount: {}, startedAt: Date.now(),
                confidence: null, phase: 'ask', chosen: null, correct: null, shown: Date.now() };
    renderLearn();
  };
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
