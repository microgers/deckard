/**
 * The Industry Scorecard course: three big-picture steps, then one step per
 * criterion, each with its own 3D picture (same block format as flowscenes.js).
 * Names, the 1 and 5 descriptions and the owner/research questions come from
 * scorecard.js so the course and the tool can never disagree.
 */
import { SC } from './scorecard.js';

const person = (x, y, z, shirt) => [[x, y, z, 0.95, 1.25, 0.65, shirt], [x, y + 1.25, z, 0.75, 0.75, 0.65, 'yellow']];
const gem = (x, y, z, s, c) => [x, y, z, s, s, s, c, 45, 0, 45];
const shop = (x, z, w, h, roof) => [[x, 0, z, w, h, w * 0.85, 'white'], [x, h, z, w + 0.45, 0.45, w * 0.85 + 0.45, roof]];

const BIG = [
  { t: 'What the scorecard is', short: 'What it is', say: 'Sixteen checks on the industry and the deal.',
    more: 'Growth, competition, your fit, the seller and more, each scored 1 to 5. Use it early: to compare industries, and to size up a target before going deep with the Double Diamond.',
    scene: [...shop(-2.2, 0, 3.3, 2.4, 'purple'), [-2.2, 0, 1.45, 0.85, 1.4, 0.1, 'blue'],
      [1.1, 0, 0.6, 0.7, 0.5, 0.9, 'orange'], [1.95, 0, 0.6, 0.7, 1.0, 0.9, 'orange'], [2.8, 0, 0.6, 0.7, 1.5, 0.9, 'yellow'],
      [3.65, 0, 0.6, 0.7, 2.0, 0.9, 'green'], [4.5, 0, 0.6, 0.7, 2.5, 0.9, 'green']] },
  { t: 'Why we use it', short: 'The goal', say: 'To decide if a business deserves more of your time.',
    more: 'You will look at many businesses to buy one. The scorecard lets you say no to the weak ones fast and spend your weeks on the few worth a deeper look. It is a filter, not a final answer.',
    scene: [[0, 0.9, 0, 1.6, 1.2, 1.4, 'purple'], [0, 2.1, 0, 3.4, 0.9, 2.4, 'purple'], [0, 3.0, 0, 5.2, 0.45, 3.2, 'purple'],
      [-1.8, 3.6, 0, 0.8, 0.8, 0.8, 'slate'], [-0.6, 3.9, 0.3, 0.8, 0.8, 0.8, 'white'], [0.7, 3.6, -0.2, 0.8, 0.8, 0.8, 'slate'],
      [1.9, 3.9, 0.2, 0.8, 0.8, 0.8, 'pink'], [0, 0, 0, 0.9, 0.9, 0.9, 'green']] },
  { t: 'How to score it', short: 'How to score', say: '1 is bad for you. 5 is great for you.',
    more: 'Some answers come from asking the owner. Others you find out yourself. Add up the sixteen scores for a total out of 80, shown as a percentage. Higher is better.',
    scene: [[-3.4, 0, 0, 1.5, 0.7, 1.8, 'orange'], [-1.7, 0, 0, 1.5, 1.4, 1.8, 'orange'], [0, 0, 0, 1.5, 2.1, 1.8, 'yellow'],
      [1.7, 0, 0, 1.5, 2.8, 1.8, 'green'], [3.4, 0, 0, 1.5, 3.5, 1.8, 'green'], gem(3.4, 4.3, 0, 0.8, 'yellow')] }
];

/** Per criterion: the plain question, the fuller explanation, and the picture. */
const EACH = {
  custconc: ['How much of the money comes from one customer?',
    'Technically, it is the share of revenue from the largest customer. If one customer is 40% of sales and leaves, 40% of the business leaves too. Spread across many customers is safer.',
    [[-1.7, 0, 0, 3.2, 3.2, 3.2, 'blue'], [1.5, 0, -1, 0.9, 0.9, 0.9, 'pink'], [2.8, 0, -0.2, 0.9, 0.9, 0.9, 'purple'],
      [1.8, 0, 1, 0.9, 0.9, 0.9, 'yellow'], [3.3, 0, 1.4, 0.9, 0.9, 0.9, 'green'], [4.3, 0, 0.2, 0.9, 0.9, 0.9, 'orange']]],
  growth: ['Is this kind of business getting bigger or smaller?',
    'It is how fast total sales in the industry are set to grow. Look at the outlook for the next 10 years: growing at least as fast as the economy (GDP) scores high. You will own this for years, and a shrinking industry drags down even a great owner.',
    [[0, 0, 0, 2.1, 1.2, 2.1, 'orange'], [0, 1.2, 0, 0.42, 2.9, 0.42, 'green'], [-0.95, 2.2, 0, 1.6, 0.3, 0.9, 'green'],
      [0.95, 3.0, 0, 1.6, 0.3, 0.9, 'green'], gem(0, 4.2, 0, 0.95, 'green'), [3.1, 0, 0.5, 1, 0.6, 1, 'slate'], [-3.1, 0, 0.5, 1, 0.4, 1, 'slate']]],
  team: ['Are there people who can run it without the owner?',
    'Look at how many employees there are, who the key people are, and whether they plan to stay. With a real team you are buying a business. Without one, you are buying yourself a job.',
    [[0, 0, 0, 7.2, 0.3, 2.4, 'slate'], ...person(-2.55, 0.3, 0, 'orange'), ...person(-0.85, 0.3, 0, 'blue'),
      ...person(0.85, 0.3, 0, 'pink'), ...person(2.55, 0.3, 0, 'purple')]],
  skill: ['Does the business need what you are good at?',
    'Compare the skills, licenses and experience the owner’s job needs with your own. If it needs a trade license you do not have, you depend on someone else from day one.',
    [[-1.7, 0, 0, 2.4, 3, 2, 'blue'], [0, 1, 0, 1.0, 1, 2, 'blue'], [1.75, 0, 0, 2.5, 1, 2, 'green'], [1.75, 2, 0, 2.5, 1, 2, 'green'],
      [2.5, 1, 0, 1.0, 1, 2, 'green']]],
  supplier: ['Could a supplier push you around?',
    'Supplier power is how much control your vendors have over prices and terms. If you can switch suppliers easily, they cannot squeeze your profit.',
    [[-0.7, 0.5, 0, 3.2, 2.2, 1.9, 'white'], [1.85, 0.5, 0, 1.4, 1.6, 1.9, 'blue'], [-1.5, 0, 0, 0.8, 0.7, 2.1, 'slate'],
      [1.6, 0, 0, 0.8, 0.7, 2.1, 'slate'], [4.1, 0, 0.6, 1.2, 1.2, 1.2, 'orange'], [4.1, 1.2, 0.6, 1, 1, 1, 'yellow']]],
  compete: ['How crowded is the market?',
    'Look at who the top competitors are and how hard they fight for the same customers. Less intense competition scores higher: you can win customers without a price war.',
    [...shop(-0.6, 1.2, 2.4, 1.8, 'green'), [2.9, 0, -1, 2.2, 4, 2.2, 'slate'], [-3.6, 0, -1.4, 2, 3, 2, 'slate'],
      [2.9, 4, -1, 1, 0.5, 1, 'pink'], [-3.6, 3, -1.4, 1, 0.5, 1, 'pink']]],
  disrupt: ['Could something make this service unnecessary?',
    'Disruption means new technology or new rules replacing what the business sells. You want a need that lasts: pipes still clog and lawns still grow.',
    [...shop(0, -1.2, 3.2, 1.6, 'purple'), [0.6, 3.7, 0.8, 0.5, 1.6, 0.4, 'yellow', 0, 0, -25], [0, 3.1, 0.8, 1.5, 0.42, 0.4, 'yellow'],
      [-0.6, 1.9, 0.8, 0.5, 1.6, 0.4, 'yellow', 0, 0, -25]]],
  earnings: ['Could you grow profit by about 5% a year?',
    'Look for simple things the seller never did: raising prices, basic marketing, adding a service. Growing the earnings is a big part of your return.',
    [[-3, 0, 0, 1.3, 0.8, 1.3, 'yellow'], [-1.3, 0, 0, 1.3, 1.4, 1.3, 'yellow'], [0.4, 0, 0, 1.3, 2.0, 1.3, 'yellow'], [2.1, 0, 0, 1.3, 2.7, 1.3, 'yellow'],
      [-3, 0.8, 0, 1.3, 0.25, 1.3, 'orange'], [-1.3, 1.4, 0, 1.3, 0.25, 1.3, 'orange'], [0.4, 2.0, 0, 1.3, 0.25, 1.3, 'orange'], [2.1, 2.7, 0, 1.3, 0.25, 1.3, 'orange'],
      [4, 0.6, 0, 0.44, 3, 0.44, 'green'], [4, 3.4, 0, 1.1, 1.1, 0.44, 'green', 0, 0, 45]]],
  integrity: ['Can you trust the seller?',
    'At first, everything you know about the business comes from them, and you rely on them through the handover. Watch whether their story and their numbers stay consistent.',
    [[0, 1.8, 0, 3.4, 2.6, 0.5, 'blue'], [0, 0.9, 0, 2.4, 0.9, 0.5, 'blue'], [0, 0.2, 0, 1.2, 0.7, 0.5, 'blue'],
      [-0.65, 2.45, 0.32, 0.95, 0.32, 0.2, 'green', 0, 0, 45], [0.35, 2.85, 0.32, 2.1, 0.32, 0.2, 'green', 0, 0, -45]]],
  sellerfin: ['Will the seller let you pay part of the price later?',
    'This is a seller note: a loan from the seller that you repay out of the business’s profits. It lowers the cash you need, and it shows the seller believes the business will keep performing.',
    [[-2.7, 0, 0, 2.2, 0.5, 1.5, 'yellow'], [-2.7, 0.5, 0, 2.2, 0.5, 1.5, 'yellow'], [-2.7, 1, 0, 1.8, 0.5, 1.3, 'orange'],
      [2.3, 0, 0, 3, 0.25, 3.6, 'white'], [2.3, 0.25, -0.9, 2.1, 0.1, 0.26, 'slate'], [2.3, 0.25, -0.3, 2.1, 0.1, 0.26, 'slate'],
      [3, 0.25, 1, 0.9, 0.26, 0.9, 'pink', 0, 45, 0], [-0.2, 2.0, 0, 1.6, 0.36, 0.36, 'purple'], [0.8, 1.78, 0, 0.8, 0.8, 0.36, 'purple', 0, 0, 45]]],
  fragment: ['Many small businesses, or a few giants?',
    'A fragmented industry has thousands of small independent businesses and no dominant chain. That means more businesses to buy, weaker competitors, and room to grow by buying others.',
    [[-2.6, 0, -2, 1.3, 1.0, 1.3, 'blue'], [0, 0, -2, 1.3, 1.4, 1.3, 'pink'], [2.6, 0, -2, 1.3, 1.1, 1.3, 'purple'],
      [-2.6, 0, 0, 1.3, 1.3, 1.3, 'yellow'], [0, 0, 0, 1.3, 1.0, 1.3, 'green'], [2.6, 0, 0, 1.3, 1.5, 1.3, 'orange'],
      [-2.6, 0, 2, 1.3, 1.1, 1.3, 'white'], [0, 0, 2, 1.3, 1.3, 1.3, 'blue'], [2.6, 0, 2, 1.3, 1.0, 1.3, 'pink']]],
  franchise: ['Could this business be copied to a new location?',
    'It asks whether the business runs on a repeatable system instead of one person’s talent. A system can grow to new places, and it is easier to hand to a new owner.',
    [...shop(-3.5, 0, 2.2, 1.8, 'green'), ...shop(0, 0, 2.2, 1.8, 'green'), ...shop(3.5, 0, 2.2, 1.8, 'green')]],
  recurring: ['Does the money come back without selling again?',
    'Revenue that repeats on its own: contracts, subscriptions, or a need that keeps bringing customers back without being sold again. It makes next year’s sales predictable, which lenders and buyers value.',
    [[0, 0, 0, 1.6, 1.6, 1.6, 'blue'], [2.9, 0, 0, 1.1, 0.35, 1.1, 'yellow'], [1.45, 0, 2.5, 1.1, 0.35, 1.1, 'yellow'], [-1.45, 0, 2.5, 1.1, 0.35, 1.1, 'yellow'],
      [-2.9, 0, 0, 1.1, 0.35, 1.1, 'yellow'], [-1.45, 0, -2.5, 1.1, 0.35, 1.1, 'yellow'], [1.45, 0, -2.5, 1.1, 0.35, 1.1, 'yellow'], [0, 1.6, 0, 1.0, 0.8, 1.0, 'yellow']]],
  permit: ['How heavy are the permits and licenses?',
    'Count the permits and licenses the business needs, and what it takes to get them, keep them current and move them to you. A license that belongs to the seller personally is one heavy example. Manageable requirements score higher.',
    [[0, 0.6, 0, 4.8, 3.4, 0.3, 'white'], [0, 3.3, 0.2, 3.2, 0.3, 0.1, 'slate'], [0, 2.7, 0.2, 2.4, 0.26, 0.1, 'slate'], [-0.6, 2.1, 0.2, 2.8, 0.26, 0.1, 'slate'],
      [1.5, 0.95, 0.25, 1.1, 1.1, 0.2, 'pink', 0, 0, 45], [1.2, 0.3, 0.25, 0.4, 0.9, 0.15, 'pink'], [1.8, 0.3, 0.25, 0.4, 0.9, 0.15, 'pink'],
      [0, 0, 0, 1.6, 0.6, 1.2, 'slate']]],
  barriers: ['How hard is it for a newcomer to compete?',
    'Barriers are things like licenses, costly equipment, reputation and dense routes. High barriers protect the profits you are paying for.',
    [[0, 0, 1, 6.2, 2.6, 0.7, 'orange'], [-2.3, 2.6, 1, 1.2, 0.7, 0.7, 'orange'], [0, 2.6, 1, 1.2, 0.7, 0.7, 'orange'], [2.3, 2.6, 1, 1.2, 0.7, 0.7, 'orange'],
      ...shop(0, -1.7, 2.6, 1.6, 'green'), ...person(4.2, 0, 2.6, 'slate')]],
  capex: ['How much profit has to go back into equipment?',
    'CapEx (capital expenditures) is money spent on long-lasting things like trucks and machines. It is cash that never reaches you, so lighter is better.',
    [[-0.9, 0, 0, 3.6, 1.7, 2.6, 'slate'], [-0.9, 1.7, 0, 2.2, 1.2, 1.8, 'blue'], [-0.1, 2.9, 0, 0.6, 1.2, 0.6, 'orange'],
      [-0.9, 0.3, 1.36, 1.2, 1.2, 0.2, 'yellow', 0, 0, 45], [3, 0, 0.8, 1.2, 0.35, 1.2, 'yellow'], [3, 0.35, 0.8, 1.2, 0.35, 1.2, 'yellow'],
      [1.8, 2.2, 0.8, 1.4, 0.3, 0.3, 'pink'], [1.0, 1.98, 0.8, 0.75, 0.75, 0.3, 'pink', 0, 0, 45]]]
};

const CHECKS = SC.map((c) => ({
  t: c.n, short: c.n, lesson: 'card-' + c.k, say: EACH[c.k][0], more: EACH[c.k][1], scene: EACH[c.k][2],
  hi: c.hi, lo: c.lo, q: c.ask ? ['Ask the owner', c.ask] : ['Find out yourself', c.find]
}));

export const SCWALK = [...BIG.map((b) => Object.assign({ lesson: 'card-how' }, b)), ...CHECKS];

/** Title page: a clipboard being filled in. Finish: every box ticked. */
const board = (third) => [[0, 0, -0.4, 4.6, 5.2, 0.3, 'white'], [0, 5, -0.3, 1.7, 0.6, 0.42, 'slate'],
  [-1.5, 3.6, -0.18, 0.72, 0.72, 0.16, 'green'], [0.4, 3.8, -0.18, 2.4, 0.3, 0.1, 'slate'],
  [-1.5, 2.5, -0.18, 0.72, 0.72, 0.16, 'green'], [0.4, 2.7, -0.18, 2.4, 0.3, 0.1, 'slate'],
  [-1.5, 1.4, -0.18, 0.72, 0.72, 0.16, third], [0.4, 1.6, -0.18, 2.4, 0.3, 0.1, 'slate']];
export const SC_INTRO = [...board('yellow'), [3.6, 0.15, 1.2, 0.42, 0.42, 3.2, 'orange', 0, 25, 0]];
export const SC_DONE = [...board('green'), gem(3.4, 1.2, 1.2, 1.3, 'yellow')];

/** The chapter break into the 16 checks: one block per check, in a 4 by 4 grid. */
const GRID_COLORS = ['green', 'purple', 'pink', 'blue', 'yellow', 'orange'];
export const SC_GRID = Array.from({ length: 16 }, (_, k) => {
  const r = Math.floor(k / 4), c = k % 4;
  return [(c - 1.5) * 1.3, 0, (r - 1.5) * 1.3, 1, 0.55 + ((c + r) % 4) * 0.4, 1, GRID_COLORS[k % GRID_COLORS.length]];
});
