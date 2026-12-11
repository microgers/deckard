import { LESSONS, ITEMS, TRACKS, lessonById, lessonsByTrack, itemsForTrack } from '../src/data/curriculum.js';
import { CELLS, GROUPS, DG_SAMPLE, scoreDiamond, grade } from '../src/data/diamond.js';
import { SC, SC_SAMPLE, scoreCard } from '../src/data/scorecard.js';
import { ALL_FIELDS, OUTPUTS } from '../src/data/fields.js';
import { QS, DIMS, SAMPLE, scoreAssessment } from '../src/data/questions.js';
let fails = 0;
const ok = (n, c, m) => { if (c) console.log('  PASS', n); else { console.log('  FAIL', n, m ?? ''); fails++; } };

console.log('— coverage: every node in the app is taught —');
const lessonNodes = new Set(LESSONS.map((l) => l.node).filter(Boolean));
ok('every Double Diamond box has a lesson', CELLS.every((c) => lessonNodes.has(c.k)),
   CELLS.filter((c) => !lessonNodes.has(c.k)).map((c) => c.k));
ok('every Scorecard criterion has a lesson', SC.every((c) => lessonNodes.has('card-' + c.k)));
ok('every model input has a lesson', ALL_FIELDS.every((f) => lessonNodes.has(f.k)),
   ALL_FIELDS.filter((f) => !lessonNodes.has(f.k)).map((f) => f.k));
ok('every model output has a lesson', OUTPUTS.every((o) => lessonNodes.has(o.k)),
   OUTPUTS.filter((o) => !lessonNodes.has(o.k)).map((o) => o.k));
ok('every capacity has a lesson', DIMS.every((d) => lessonNodes.has(d.k)));
ok('no lesson is empty', LESSONS.every((l) => l.body && l.body.length && l.body.every((p) => p && p.length > 20)),
   LESSONS.filter((l) => !l.body?.every((p) => p?.length > 20)).map((l) => l.id));
ok('every lesson has a title and a track', LESSONS.every((l) => l.title && TRACKS.some((t) => t.id === l.track)));
ok('lesson ids are unique', new Set(LESSONS.map((l) => l.id)).size === LESSONS.length);

console.log('— item bank integrity —');
ok('item ids are unique', new Set(ITEMS.map((i) => i.id)).size === ITEMS.length);
ok('every item points at a real lesson', ITEMS.every((i) => !!lessonById(i.lesson)),
   ITEMS.filter((i) => !lessonById(i.lesson)).map((i) => i.id));
ok('every item has an explanation', ITEMS.every((i) => i.why && i.why.length > 40));
ok('every item is typed for the interleaving rule',
   ITEMS.every((i) => ['criterion', 'formula', 'definition', 'concept'].includes(i.type)));
const mc = ITEMS.filter((i) => i.format === 'mc');
ok('every MC item has exactly 4 options', mc.every((i) => i.options.length === 4),
   mc.filter((i) => i.options.length !== 4).map((i) => i.id));
ok('every MC answer index is in range', mc.every((i) => i.answer >= 0 && i.answer < 4));
ok('no MC item has duplicate options', mc.every((i) => new Set(i.options).size === 4),
   mc.filter((i) => new Set(i.options).size !== 4).map((i) => i.id));
ok('no "all of the above" style options', mc.every((i) => !i.options.some((o) => /all of the above|none of the above/i.test(o))));
const cloze = ITEMS.filter((i) => i.format === 'cloze');
ok('every cloze item has accepted answers', cloze.every((i) => Array.isArray(i.answers) && i.answers.length));
ok('every cloze prompt actually has a blank', cloze.every((i) => i.q.includes('______')),
   cloze.filter((i) => !i.q.includes('______')).map((i) => i.id));

console.log('— distractor quality: MC options must be competitive —');
const scen = ITEMS.filter((i) => /^dd-(cust|comp|team|supp)_/.test(i.id));
ok('all 16 Diamond boxes get a scenario item', scen.length === 16, scen.length);
ok('the correct option is not always in the same slot',
   new Set(scen.map((i) => i.answer)).size >= 3, Array.from(new Set(scen.map((i) => i.answer))));
const cq = ITEMS.filter((i) => i.id.startsWith('cs-'));
ok('all 16 Scorecard criteria get an item', cq.length === 16, cq.length);
ok('every lesson has at least one item', LESSONS.every((l) => ITEMS.some((i) => i.lesson === l.id)),
   LESSONS.filter((l) => !ITEMS.some((i) => i.lesson === l.id)).map((l) => l.id));

console.log('— Double Diamond maths: the course spreadsheet, cell for cell —');
const CLASS = scoreDiamond({ cust_conc: 9, cust_sust: 7, cust_power: 6.5, cust_planz: 9.5, comp_conc: 6, comp_sust: 5, comp_power: 5, comp_planz: 8,
  team_conc: 9, team_sust: 10, team_power: 10, team_planz: 9, supp_conc: 9, supp_sust: 9, supp_power: 9, supp_planz: 9 });
ok('class table: scores 32 / 24 / 38 / 36', CLASS.groups.map((g) => g.sum).join() === '32,24,38,36', CLASS.groups.map((g) => g.sum));
ok('class table: 80% / 60% / 95% / 90%, grades B D A A', CLASS.groups.map((g) => Math.round(g.pct * 1000) / 10).join() === '80,60,95,90' &&
  CLASS.groups.map((g) => g.grade).join('') === 'BDAA', CLASS.groups.map((g) => g.grade));
const near = (a, b) => Math.abs(a - b) < 1e-9;
const R = scoreDiamond(DG_SAMPLE);
ok('four groups of four boxes', GROUPS.length === 4 && CELLS.length === 16);
ok('group scores 37.5 / 35 / 31.5 / 29', R.groups.map((g) => g.sum).join() === '37.5,35,31.5,29', R.groups.map((g) => g.sum));
ok('group percentages 93.75 / 87.5 / 78.75 / 72.5',
   near(R.groups[0].pct, 0.9375) && near(R.groups[1].pct, 0.875) && near(R.groups[2].pct, 0.7875) && near(R.groups[3].pct, 0.725));
ok('grades A / B / C / C', R.groups.map((g) => g.grade).join('') === 'ABCC', R.groups.map((g) => g.grade));
ok('Total 83.13%', (R.total * 100).toFixed(2) === '83.13', R.total);
ok('Lowest 72.50% (Suppliers)', (R.lowest * 100).toFixed(2) === '72.50' && R.lowestGroup === 'Suppliers');
ok('Go Forward YES', R.go === true);
ok('grade cut-offs', ['A','B','C','D','F'].join() === [grade(0.9), grade(0.8), grade(0.7), grade(0.6), grade(0.5999)].join() && grade(0.8999) === 'B');
const all = (v) => Object.fromEntries(CELLS.map((c) => [c.k, v]));
ok('Total exactly 80% and Lowest 80% is YES', scoreDiamond(all(8)).go === true);
ok('Total just under 80% is NO', scoreDiamond({ ...all(8), cust_conc: 7.5 }).go === false);
const weak = { ...all(10), supp_conc: 5, supp_sust: 5, supp_power: 5, supp_planz: 5 };
ok('a strong Total with one group under 60% is NO', scoreDiamond(weak).total >= 0.8 && scoreDiamond(weak).go === false);
ok('a group at exactly 60% still passes the Lowest test',
   scoreDiamond({ ...all(10), supp_conc: 6, supp_sust: 6, supp_power: 6, supp_planz: 6 }).go === true);
ok('an unfinished grid gives no verdict', scoreDiamond({ cust_conc: 9 }).go === null && !scoreDiamond({ cust_conc: 9 }).complete);
ok('an empty or missing grid does not throw', scoreDiamond(undefined).n === 0 && scoreDiamond({}).go === null);

console.log('— Industry Scorecard maths —');
ok('sixteen criteria', SC.length === 16);
ok('every criterion has a question to answer it', SC.every((c) => (c.ask || c.find) && c.lo && c.hi && c.teach));
ok('all fives is 80 of 80, 100%', scoreCard(Object.fromEntries(SC.map((c) => [c.k, 5]))).total === 80 && scoreCard(Object.fromEntries(SC.map((c) => [c.k, 5]))).pct === 1);
ok('all ones is 16 of 80, 20%', scoreCard(Object.fromEntries(SC.map((c) => [c.k, 1]))).pct === 0.2);
ok('example totals 63 of 80, 78.75%', scoreCard(SC_SAMPLE).total === 63 && near(scoreCard(SC_SAMPLE).pct, 0.7875));
ok('incomplete is flagged', !scoreCard({ team: 3 }).complete && scoreCard({ team: 3 }).total === 3);

console.log('— assessment —');
ok('twelve statements', QS.length === 12);
ok('each capacity is scored by three statements',
   DIMS.every((d) => QS.filter((q) => q.d === d.k).length === 3));
ok('sample profile scores', scoreAssessment(Object.fromEntries(SAMPLE.map((v, i) => [i, v]))).score > 0);
ok('an incomplete assessment returns null', scoreAssessment({ 0: 5 }) === null);

console.log('— every track is usable —');
TRACKS.forEach((t) => {
  ok(t.id + ' has lessons and items', lessonsByTrack(t.id).length > 0 && itemsForTrack(t.id).length > 0,
     lessonsByTrack(t.id).length + ' lessons / ' + itemsForTrack(t.id).length + ' items');
});

console.log(fails ? '\n' + fails + ' FAILURES' : '\ncurriculum: all pass');
process.exit(fails ? 1 : 0);
