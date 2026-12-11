/**
 * One 3D picture per Flow step, built from the same pool of blocks.
 *
 * A block is [x, y, z, w, h, d, colour, rx, ry, rz]: x runs right, y up from the
 * floor, z toward the viewer; (x, z) is the block's centre and y its base.
 * Because every scene uses the same pool, moving from one step to the next is
 * just each block sliding, resizing and recolouring into its new job.
 * The last scene is the finish screen.
 */
const person = (x, y, z, shirt) => [[x, y, z, 0.95, 1.25, 0.65, shirt], [x, y + 1.25, z, 0.75, 0.75, 0.65, 'yellow']];
const gem = (x, y, z, s, c) => [x, y, z, s, s, s, c, 45, 0, 45];

export const SCENES = [
  // 1 Choose your ETA model: three ways to buy, three podiums
  [[-3.4, 0, 0, 2.3, 0.8, 2.3, 'blue'], [0, 0, 0, 2.3, 1.7, 2.3, 'green'], [3.4, 0, 0, 2.3, 0.8, 2.3, 'purple'],
    ...person(-3.4, 0.8, 0, 'orange'), ...person(0, 1.7, 0, 'pink'), ...person(3.4, 0.8, 0, 'white')],

  // 2 Select an industry: three kinds of business, one picked
  [[-3.5, 0, 0, 2.4, 1.8, 2.2, 'white'], [0, 0.12, 0, 2.6, 2.4, 2.2, 'blue'], [3.5, 0, 0, 2, 3.6, 2, 'purple'],
    [-3.5, 1.8, 0, 2.8, 0.5, 2.6, 'pink'], [0.7, 2.52, -0.4, 0.6, 1.5, 0.6, 'orange'], [3.5, 3.6, 0, 2.3, 0.4, 2.3, 'white'],
    [0, 0, 0, 3.5, 0.12, 3.1, 'green'], gem(0, 4.7, 0, 0.9, 'green')],

  // 3 Define your buy box: what fits goes in, what doesn't stays out
  [[0, 0, 0, 5.2, 0.3, 4.2, 'orange'], [0, 0.3, -1.95, 5.2, 2.3, 0.3, 'orange'], [-2.45, 0.3, 0, 0.3, 2.3, 4.2, 'orange'],
    [2.45, 0.3, 0, 0.3, 2.3, 4.2, 'orange'], [0, 0.3, 1.95, 5.2, 1.0, 0.3, 'orange'],
    [-1.2, 0.3, -0.5, 1.3, 1.6, 1.3, 'green'], [0.6, 0.3, -0.6, 1.2, 2.4, 1.2, 'blue'], [1.3, 0.3, 0.8, 0.9, 0.9, 0.9, 'yellow'],
    [4.4, 0, 1.6, 1.1, 1.1, 1.1, 'slate']],

  // 4 Source deals: many businesses, one worth a look
  [[-3.4, 0, -1.8, 1.9, 1.4, 1.6, 'white'], [0, 0, -1.8, 1.9, 2.0, 1.6, 'blue'], [3.4, 0, -1.8, 1.9, 1.2, 1.6, 'purple'],
    [-3.4, 0, 1.8, 1.9, 1.1, 1.6, 'pink'], [0, 0.12, 1.8, 1.9, 1.5, 1.6, 'white'], [3.4, 0, 1.8, 1.9, 1.7, 1.6, 'orange'],
    [0, 0, 1.8, 2.9, 0.12, 2.6, 'green'], gem(0, 3.0, 1.8, 0.8, 'green'), [0, 1.62, 1.8, 2.2, 0.4, 1.9, 'pink']],

  // 5 First talk with the seller or broker
  [[0, 0, 0, 2.4, 1.1, 1.7, 'slate'], ...person(-2.8, 0, 0, 'orange'), ...person(2.8, 0, 0, 'blue'),
    [-1.5, 3.3, 0, 2.4, 1.2, 0.4, 'white'], [-2.3, 2.9, 0, 0.4, 0.4, 0.4, 'white'],
    [1.7, 4.4, 0, 2.4, 1.2, 0.4, 'green'], [2.5, 4.0, 0, 0.4, 0.4, 0.4, 'green']],

  // 6 Sign the NDA: a document and a lock
  [[0, 0, -0.7, 3.8, 4.8, 0.3, 'white'], [0, 3.8, -0.5, 2.7, 0.26, 0.1, 'slate'], [0, 3.2, -0.5, 2.7, 0.26, 0.1, 'slate'],
    [-0.45, 2.6, -0.5, 1.8, 0.26, 0.1, 'slate'], [0.6, 0, 1.3, 2.1, 1.7, 0.9, 'yellow'],
    [0, 1.7, 1.3, 0.32, 1.0, 0.32, 'slate'], [1.2, 1.7, 1.3, 0.32, 1.0, 0.32, 'slate'], [0.6, 2.7, 1.3, 1.52, 0.32, 0.32, 'slate'],
    [0.6, 0.6, 1.78, 0.36, 0.55, 0.1, 'slate']],

  // 7 Request and review financials: the books, with the numbers standing up
  [[0, 0, 0, 6.6, 0.3, 4.6, 'white'], [-2.3, 0.3, -0.7, 1, 1.4, 1, 'blue'], [-0.8, 0.3, -0.7, 1, 2.4, 1, 'purple'],
    [0.7, 0.3, -0.7, 1, 1.8, 1, 'pink'], [2.2, 0.3, -0.7, 1, 3.2, 1, 'green'],
    [-1, 0.3, 1.2, 3.8, 0.1, 0.26, 'slate'], [-1.7, 0.3, 1.75, 2.4, 0.1, 0.26, 'slate'], [2.4, 0.3, 1.45, 1.1, 0.3, 1.1, 'yellow']],

  // 8 Preliminary analysis: the two diamonds
  [[-2.3, 0, 0, 2.5, 0.8, 2.5, 'slate'], [2.3, 0, 0, 2.5, 0.8, 2.5, 'slate'],
    gem(-2.3, 1.7, 0, 1.8, 'green'), gem(2.3, 1.7, 0, 1.8, 'purple'),
    gem(0, 4.4, 0, 0.4, 'white'), gem(-4.3, 3.2, 0.5, 0.32, 'yellow'), gem(4.3, 3.6, 0.4, 0.32, 'pink')],

  // 9 Draft valuation and deal structure: who pays for what
  [[-1.9, 0, 0, 3.1, 2.4, 3.1, 'blue'], [-1.9, 2.4, 0, 3.1, 1.1, 3.1, 'purple'], [-1.9, 3.5, 0, 3.1, 0.8, 3.1, 'green'],
    [2.7, 0, 0.3, 2.1, 0.5, 1.4, 'yellow'], [2.7, 0.5, 0.3, 2.1, 0.5, 1.4, 'yellow'], [2.7, 1.0, 0.3, 1.6, 0.5, 1.2, 'orange']],

  // 10 Submit the LOI: the offer goes out
  [[-1.5, 1.2, 0, 3.1, 3.9, 0.25, 'white'], [-1.5, 4.1, 0.2, 2.2, 0.26, 0.1, 'slate'], [-1.5, 3.5, 0.2, 2.2, 0.26, 0.1, 'slate'],
    [-1.9, 2.9, 0.2, 1.4, 0.26, 0.1, 'slate'], [2.2, 3.0, 0, 2.5, 0.42, 0.42, 'pink'], [3.7, 2.75, 0, 0.95, 0.95, 0.42, 'pink', 0, 0, 45],
    [-4.5, 3.9, 0, 1.2, 0.2, 0.2, 'blue'], [-4.7, 2.5, 0, 1.7, 0.2, 0.2, 'blue']],

  // 11 LOI signed: a tick on the page
  [[0, 0, 0, 4.6, 0.3, 5.6, 'white'], [0, 0.3, -1.9, 3.3, 0.1, 0.26, 'slate'], [0, 0.3, -1.3, 3.3, 0.1, 0.26, 'slate'],
    [-1.0, 0.3, 0.9, 1.4, 0.28, 0.5, 'green', 0, -45, 0], [0.45, 0.3, 0.25, 3.1, 0.28, 0.5, 'green', 0, 45, 0],
    [3.3, 0.15, 1.0, 0.42, 0.42, 3.3, 'orange', 0, 28, 0]],

  // 12 Full due diligence: look closely at everything
  [[-0.9, 0, -0.9, 3.5, 2.6, 2.6, 'white'], [-0.9, 2.6, -0.9, 4.0, 0.5, 3.1, 'purple'], [-0.9, 0, 0.44, 0.85, 1.45, 0.1, 'blue'],
    [2.1, 3.7, 1.7, 2.5, 0.36, 0.36, 'blue'], [2.1, 1.6, 1.7, 2.5, 0.36, 0.36, 'blue'],
    [1.03, 1.96, 1.7, 0.36, 1.74, 0.36, 'blue'], [3.17, 1.96, 1.7, 0.36, 1.74, 0.36, 'blue'], [3.7, 0.2, 1.7, 0.46, 1.6, 0.46, 'orange', 0, 0, -32],
    [-4.3, 3.5, 0.6, 0.55, 0.55, 0.55, 'green'], [-4.3, 2.5, 0.6, 0.55, 0.55, 0.55, 'green'], [-4.3, 1.5, 0.6, 0.55, 0.55, 0.55, 'green']],

  // 13 Secure financing: the bank
  [[0, 0, 0, 6.6, 0.5, 3.8, 'white'], [-2.3, 0.5, 1.1, 0.7, 2.6, 0.7, 'white'], [-0.77, 0.5, 1.1, 0.7, 2.6, 0.7, 'white'],
    [0.77, 0.5, 1.1, 0.7, 2.6, 0.7, 'white'], [2.3, 0.5, 1.1, 0.7, 2.6, 0.7, 'white'], [0, 3.1, 0, 6.6, 0.5, 3.8, 'white'],
    [0, 3.6, 0, 4.8, 0.6, 3.1, 'blue'], [0, 4.2, 0, 2.5, 0.5, 2.4, 'blue'], [0, 0.5, -0.6, 5.5, 2.6, 1.9, 'slate'],
    [4.6, 0, 1.7, 1.4, 0.4, 1, 'yellow'], [4.6, 0.4, 1.7, 1.4, 0.4, 1, 'yellow']],

  // 14 Finalize the purchase agreement: the thick, binding one
  [[0, 0, 0, 4.8, 0.3, 5.8, 'purple'], [0, 0.3, 0, 4.4, 0.9, 5.4, 'white'], [0, 1.2, 0, 4.8, 0.3, 5.8, 'purple'],
    [0, 1.5, -1.1, 2.7, 0.1, 1.2, 'white'], [1.2, 1.5, 1.6, 1.1, 0.26, 1.1, 'pink', 0, 45, 0], [-0.9, 1.5, 1.8, 2.0, 0.1, 0.22, 'yellow'],
    [3.7, 0.15, 0.6, 0.42, 0.42, 3.3, 'orange', 0, -20, 0]],

  // 15 Pre-close preparation: the checklist
  [[-0.7, 0, -0.5, 4.4, 5.1, 0.3, 'white'], [-0.7, 4.9, -0.4, 1.7, 0.6, 0.42, 'slate'],
    [-2.1, 3.5, -0.28, 0.72, 0.72, 0.16, 'green'], [0, 3.7, -0.28, 2.3, 0.3, 0.1, 'slate'],
    [-2.1, 2.4, -0.28, 0.72, 0.72, 0.16, 'green'], [0, 2.6, -0.28, 2.3, 0.3, 0.1, 'slate'],
    [-2.1, 1.3, -0.28, 0.72, 0.72, 0.16, 'yellow'], [0, 1.5, -0.28, 2.3, 0.3, 0.1, 'slate'],
    [3.5, 0, 1.4, 1.7, 1.4, 1.7, 'orange']],

  // 16 Closing day: the key
  [[0, 0, -1.7, 4.2, 2.2, 2.0, 'white'], [0, 2.2, -1.7, 4.7, 0.5, 2.5, 'green'],
    [-3.5, 2.5, 1.6, 0.42, 1.9, 0.42, 'yellow'], [-1.8, 2.5, 1.6, 0.42, 1.9, 0.42, 'yellow'],
    [-2.65, 4.0, 1.6, 2.12, 0.42, 0.42, 'yellow'], [-2.65, 2.5, 1.6, 2.12, 0.42, 0.42, 'yellow'],
    [0.7, 3.25, 1.6, 4.6, 0.42, 0.42, 'yellow'], [1.8, 2.45, 1.6, 0.42, 0.8, 0.42, 'yellow'], [2.7, 2.45, 1.6, 0.42, 0.8, 0.42, 'yellow']],

  // 17 Post-close stabilization: meet the team, keep it steady
  [[0, 0, -1.2, 5.2, 2.6, 2.6, 'white'], [0, 2.6, -1.2, 5.7, 0.5, 3.1, 'green'], [0, 1.9, 0.45, 5.4, 0.3, 0.8, 'pink'],
    [-1.3, 0, 0.14, 0.95, 1.6, 0.1, 'blue'], [1.2, 0.8, 0.14, 1.7, 0.9, 0.1, 'yellow'],
    ...person(-2.6, 0, 2.2, 'orange'), ...person(0, 0, 2.4, 'blue'), ...person(2.6, 0, 2.2, 'purple')],

  // 18 Operational improvements and growth
  [[-3.7, 0, 0, 1.5, 1.2, 1.5, 'blue'], [-1.9, 0, 0, 1.5, 2.2, 1.5, 'purple'], [-0.1, 0, 0, 1.5, 3.3, 1.5, 'pink'],
    [1.7, 0, 0, 1.5, 4.5, 1.5, 'green'], [1.7, 4.5, 0, 1.0, 0.3, 1.0, 'yellow'],
    [3.9, 0.8, 0, 0.46, 3.3, 0.46, 'yellow'], [3.9, 3.9, 0, 1.15, 1.15, 0.46, 'yellow', 0, 0, 45]],

  // finish: on top of the podium
  [[0, 0, 0, 3.1, 2.2, 3.1, 'green'], [-2.7, 0, 0, 2.3, 1.2, 2.7, 'blue'], [2.7, 0, 0, 2.3, 0.8, 2.7, 'purple'],
    ...person(0, 2.2, 0, 'orange'), [2.7, 0.8, 0, 0.2, 3.5, 0.2, 'white'], [3.4, 3.4, 0, 1.3, 0.9, 0.16, 'pink'],
    gem(-2.7, 2.3, 0, 0.7, 'yellow')]
];

/** The opening screen: a path of steps climbing to a flag. */
export const INTRO = [[-4.3, 0, 1.5, 1.5, 0.5, 1.5, 'blue'], [-2.6, 0, 0.9, 1.5, 1.0, 1.5, 'purple'], [-0.9, 0, 0.3, 1.5, 1.5, 1.5, 'pink'],
  [0.8, 0, -0.3, 1.5, 2.0, 1.5, 'orange'], [2.5, 0, -0.9, 1.5, 2.5, 1.5, 'yellow'], [4.2, 0, -1.5, 1.7, 3.1, 1.7, 'green'],
  [4.2, 3.1, -1.5, 0.18, 2.2, 0.18, 'white'], [4.8, 4.5, -1.5, 1.1, 0.8, 0.14, 'pink']];

export const POOL = Math.max(INTRO.length, ...SCENES.map((s) => s.length));
