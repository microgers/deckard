/**
 * The Double Diamond course: seven big-picture steps (what it is, the four
 * questions, how to score, Go Forward), then one step per box of the 4×4 grid.
 * Box names, questions, 0 and 10 descriptions and teaching text come from
 * diamond.js, so the course and the scoring page can never disagree.
 * Wording follows the class reference: the four groups are "pillars".
 */
import { CELLS, groupOf, rowOf } from './diamond.js';

const gem = (x, y, z, s, c) => [x, y, z, s, s, s, c, 45, 0, 45];
const person = (x, z, shirt) => [[x, 0, z, 0.8, 1.05, 0.55, shirt], [x, 1.05, z, 0.62, 0.62, 0.55, 'yellow']];
const shop = (x, z, c) => [[x, 0, z, 1.2, 1.0, 1.0, 'white'], [x, 1.0, z, 1.45, 0.3, 1.25, c]];
const crate = (x, z, c) => [[x, 0, z, 1.0, 0.8, 1.0, c], [x, 0.8, z, 0.7, 0.55, 0.7, 'white']];

/** Each pillar has a colour and a small mark in the back corner of its pictures. */
const PILLAR = {
  cust: { c: 'green', mark: () => person(-3.9, -1.9, 'green') },
  comp: { c: 'pink', mark: () => shop(-3.9, -1.9, 'pink') },
  team: { c: 'blue', mark: () => person(-3.9, -1.9, 'blue') },
  supp: { c: 'orange', mark: () => crate(-3.9, -1.9, 'orange') }
};

/** Each of the four questions has its own shape; the pillar paints it. */
const MOTIF = {
  // One giant block beside a handful of small ones: the danger of depending on one.
  conc: (c) => [[-1.4, 0, 0.3, 2.8, 2.8, 2.8, c], [1.6, 0, -1, 0.8, 0.8, 0.8, 'white'], [2.8, 0, -0.2, 0.8, 0.8, 0.8, 'white'],
    [1.9, 0, 1.1, 0.8, 0.8, 0.8, 'white'], [3.3, 0, 1.4, 0.8, 0.8, 0.8, 'white'], [4.2, 0, 0.2, 0.8, 0.8, 0.8, 'white']],
  // A tower that keeps standing, crowned with a gem: will it last?
  sust: (c) => [[0, 0, 0, 2.6, 0.8, 2.6, 'slate'], [0, 0.8, 0, 2.2, 0.9, 2.2, c], [0, 1.7, 0, 1.8, 0.9, 1.8, c],
    [0, 2.6, 0, 1.4, 0.9, 1.4, c], gem(0, 3.9, 0, 0.9, 'yellow'), [2.6, 0, 0.8, 0.9, 0.6, 0.9, 'white'], [-2.6, 0, 0.8, 0.9, 1.1, 0.9, 'white']],
  // A seesaw: who holds the leverage?
  power: (c) => [[0, 0, 0, 0.9, 1.0, 0.9, 'slate'], [0, 1.0, 0, 6.2, 0.24, 1.3, 'white', 0, 0, -10],
    [-2.4, 1.55, 0, 1.4, 1.4, 1.2, c], [2.5, 0.75, 0, 0.7, 0.7, 0.7, 'slate'], [-2.4, 0, 0, 0.5, 0.5, 0.5, 'white']],
  // The main block and a spare already standing by: the fallback.
  planz: (c) => [[-1.5, 0, 0, 2.1, 2.1, 2.1, c], [1.6, 0, 0.6, 2.1, 2.1, 2.1, 'white'], [1.6, 2.1, 0.6, 1.2, 0.3, 1.2, c],
    gem(1.6, 2.8, 0.6, 0.7, 'green'), [0, 0, 2.2, 5.4, 0.25, 0.5, 'slate']]
};

const cellScene = (g, r) => [...MOTIF[r](PILLAR[g].c), ...PILLAR[g].mark()];
const gems = (a, b) => [[-1.6, 0, 0, 2, 0.9, 2, 'slate'], [1.6, 0, 0, 2, 0.9, 2, 'slate'], gem(-1.6, 1.5, 0, 1.5, a), gem(1.6, 1.5, 0, 1.5, b)];
const pillars = (hs, cs) => hs.map((h, k) => [(k - 1.5) * 1.9, 0, 0, 1.3, h, 1.3, cs[k]]);

const BIG = [
  { t: 'What it is', say: 'Four pillars, four questions each.',
    more: 'Customers, Competitors, Team and Suppliers are the four pillars a business stands on. Each pillar gets the same four questions: Concentration, Sustainability, Power and Plan Z. That makes a 4 by 4 grid of sixteen boxes.',
    scene: [...gems('green', 'purple'), ...person(-4, 1.6, 'green'), ...shop(4, 1.6, 'pink')] },
  { t: 'Concentration', lesson: 'row-conc', say: 'How spread out is this pillar?',
    more: 'For customers: is revenue spread across many, or stuck in a few? For suppliers and team: do you depend on just one or two? More spread means safer, and a higher score.',
    scene: MOTIF.conc('purple') },
  { t: 'Sustainability', lesson: 'row-sust', say: 'Will this pillar hold up over time?',
    more: 'Are customers loyal, is the team durable, are suppliers stable, and can competitors be kept at bay? You will own this for years, not months.',
    scene: MOTIF.sust('purple') },
  { t: 'Power', lesson: 'row-power', say: 'Who holds the leverage, you or them?',
    more: 'Can your customers, suppliers, team or competitors squeeze you, or do you hold the stronger position? The side that needs the other less sets the terms.',
    scene: MOTIF.power('purple') },
  { t: 'Plan Z', lesson: 'row-planz', say: 'Your worst-case fallback.',
    more: 'If it all went wrong in this pillar, how protected are you? Diligence can turn up a surprise that forces you to rethink the deal, so you plan the fallback now. A strong Plan Z is part of your downside protection.',
    scene: MOTIF.planz('purple') },
  { t: 'How to score it', short: 'How to score', say: 'Each box is 0 to 10. 10 is best for you.',
    more: 'A pillar’s four boxes add up to a score out of 40, a percentage and a grade: A at 90%+, B in the 80s, C in the 70s, D in the 60s, F below 60%. Total is all sixteen boxes divided by 160. Lowest is the weakest pillar.',
    scene: [[-3.4, 0, 0, 1.4, 0.5, 1.6, 'orange'], [-1.7, 0, 0, 1.4, 1.2, 1.6, 'orange'], [0, 0, 0, 1.4, 2.0, 1.6, 'yellow'],
      [1.7, 0, 0, 1.4, 2.8, 1.6, 'green'], [3.4, 0, 0, 1.4, 3.6, 1.6, 'green'], gem(3.4, 4.4, 0, 0.8, 'yellow')] },
  { t: 'Go Forward', say: 'YES only if Total is 80%+ and the Lowest pillar is 60%+.',
    more: 'One weak pillar can sink a deal even when the average looks strong, because Go Forward checks the lowest pillar, not just the total. Great customers do not help if one supplier can cut you off.',
    scene: [...pillars([3.8, 3.6, 3.6, 2.0], ['green', 'green', 'green', 'orange']), gem(-2.85, 4.5, 0, 0.7, 'yellow')] }
];

const CELLSTEPS = CELLS.map((c) => ({
  t: groupOf(c.g).n + ' · ' + rowOf(c.r).n, short: groupOf(c.g).n + ' · ' + rowOf(c.r).n,
  lesson: 'cell-' + c.k, say: c.q, more: c.teach, hi: c.hi, lo: c.lo, scene: cellScene(c.g, c.r)
}));

export const DDWALK = [...BIG.map((b) => Object.assign({ lesson: 'dd-how' }, b)), ...CELLSTEPS];
export const DD_INTRO = gems('green', 'purple');
export const DD_DONE = [...pillars([3.8, 3.8, 3.8, 3.8], ['green', 'pink', 'blue', 'orange']), gem(0, 4.6, 0, 1.1, 'yellow')];
