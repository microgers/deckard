/**
 * The curriculum: one lesson node for every part of the app, plus a retrieval
 * item bank.
 *
 * Design follows the evidence rather than convention:
 *  - Lessons exist to be RETRIEVED, not read. Reading a node never marks it
 *    learned; only recalling it on a later day does.
 *  - Items are typed, because interleaving helps for confusable categories and
 *    HURTS for paired-associate material (Brunmair & Richter 2019, g = -0.39
 *    for vocabulary-like items). Criterion and formula items interleave;
 *    definitions may block.
 *  - Multiple-choice distractors are drawn from ADJACENT criteria, which is
 *    where the discrimination training actually happens. Little et al. (2012)
 *    showed MC with competitive plausible alternatives matches or beats cued
 *    recall, and spreads benefit to related untested material — but only when
 *    every distractor is a mistake a real novice would make.
 */

import { CELLS, GROUPS, ROWS, cellsOf, groupOf, rowOf, cellName } from './diamond.js';
import { SC } from './scorecard.js';
import { ALL_FIELDS, OUTPUTS } from './fields.js';
import { DIMS, LADDER } from './questions.js';

export const TRACKS = [
  { id: 'core',     name: 'Core finance',      blurb: 'The vocabulary everything else is written in — SDE, EBITDA, leverage, coverage.' },
  { id: 'operator', name: 'The Operator',      blurb: 'The four capacities an SBA personal guarantee actually tests.' },
  { id: 'diamond',  name: 'The Double Diamond',blurb: 'Customers, competitors, team and suppliers: sixteen boxes, the grades, and the Go Forward rule.' },
  { id: 'scorecard', name: 'Industry Scorecard', blurb: 'Sixteen quick checks scored 1 to 5, and the question that answers each one.' },
  { id: 'model',    name: 'The Deal Model',    blurb: 'Every input you can move and every number that moves with it.' }
];

/* ── Authored lessons for concepts that are not a single UI node ──────────── */
const CORE_LESSONS = [
 {id:'core-sde', track:'core', title:'SDE vs EBITDA', short:'The single most expensive mistake at this size',
  body:[
   "Main Street listings quote **SDE** — seller's discretionary earnings. It is profit with one owner's compensation and perks added back, on the theory that a new owner takes those instead of a salary.",
   "**EBITDA** — earnings before interest, tax, depreciation and amortization — does not add back a salary. It is what the business earns after paying someone to run it.",
   "The gap between them is whatever it costs to do the owner's job. If you buy on SDE and then pay yourself or hire a manager, that cost is real and it comes straight out of the earnings you borrowed against.",
   "Worked through: a business with $600k of SDE listed at '3×' is priced at $1.8M. If the job is worth $150k, real EBITDA is $450k — and $1.8M ÷ $450k means you paid **4.0×**, not 3.0×. The debt service was sized on the wrong number."
  ]},
 {id:'core-npv', track:'core', title:'What IRR actually is', short:'The discount rate where NPV hits zero',
  body:[
   "IRR is the annual rate at which your money would have to compound to turn what you put in into what you got back out.",
   "Formally it is the discount rate **r** that solves `NPV(r) = Σ Cₜ ÷ (1+r)ᵗ = 0`. There is no closed-form solution; you find it numerically.",
   "The cash flow series for a buyout is short and specific: year 0 is the equity you wire at closing (negative), years 1 through N are the distributions after debt service and tax, and the final year also carries what is left of the sale price after the lender is repaid.",
   "Two honest caveats. An IRR only becomes the return on your **wealth** if every distribution is redeployed at the same rate — it is a property of the cash flow equation, not a forecast of what you will do with the cash. And if money ever goes out again mid-hold, the equation can have two valid IRRs, or none."
  ]},
 {id:'core-sources', track:'core', title:'Sources and uses', short:'Where the money comes from and where it goes',
  body:[
   "**Uses** is what you must pay: the purchase price, plus closing costs, plus any working capital you have to fund.",
   "**Sources** is where it comes from: the SBA loan, the seller note, and your equity. Sources must equal uses exactly — if they do not, the deal does not fund.",
   "Your equity is therefore the residual: uses minus everything anyone else is lending you. SBA rules require it to be at least **10% of total project cost** on a change of ownership, of which at most half can be a seller note on full standby. The other 5% has to be genuine cash.",
   "This is why raising the loan percentage is not free money — it raises your return on paper while raising the payment that has to be made in a bad year."
  ]},
 {id:'core-amort', track:'core', title:'How the loan actually repays', short:'Interest and principal are not the same kind of cost',
  body:[
   "A level-payment loan pays the same total each month, but the split moves: early payments are mostly interest, later ones mostly principal. The formula is `PMT = P · i / (1 − (1+i)⁻ⁿ)` with **i** the monthly rate and **n** the number of months.",
   "The distinction matters because **interest is tax-deductible and principal is not.** Two businesses with identical cash flow and identical debt service can owe very different tax.",
   "This is also the mechanism behind the most common accounting surprise in a levered small business: it reports a profit, pays tax on that profit, and still has no cash, because principal repayment never appears on the income statement.",
   "Approximating a year's interest as opening balance × rate overstates it by roughly half a year of amortization. This model runs a true monthly schedule instead."
  ]},
 {id:'core-leverage', track:'core', title:'What leverage does to a return', short:'It amplifies both directions, and only one is in the model',
  body:[
   "Debt raises the return on equity when the business earns more than the debt costs, because a smaller cheque claims the same upside. That is the entire reason an SBA-financed acquisition can show a 60% IRR on a business growing 3% a year.",
   "The value bridge in the model makes this visible: it splits the exit proceeds into earnings growth, multiple change, and debt paydown. When most of the bar is debt paydown, what you have modelled is a financing structure rather than an operating improvement.",
   "The asymmetry is the part models hide. Leverage takes your equity before it touches the bank's. A 15%-equity deal is wiped out by a 15% fall in enterprise value — and the loan payment does not adjust.",
   "So a high modelled IRR is usually a statement about leverage rather than about skill. Read it beside MOIC and DSCR, and always run the downside case."
  ]},
 {id:'core-basrates', track:'core', title:'Base rates', short:'What actually happens to searchers',
  body:[
   "Stanford's search fund studies report a strong **aggregate** return for the asset class, but the distribution is brutal: a substantial share of completed acquisitions lose money outright.",
   "Median time to acquisition runs around 20 months, and a substantial minority of searches never close at all.",
   "Any model that assumes nothing goes wrong — including this one, unless you make it — is not a model of the asset class. It is a model of the good outcome.",
   "The practical discipline: before you believe a base case, run growth at −5%, push the exit multiple a full turn below entry, and add a year to the hold. If it still clears debt service, you have a deal. If it needs growth and expansion to work, you have a hope."
  ]}
];

/* ── Every UI node becomes a lesson, so nothing is left unexplained ───────── */
function criterionLessons() {
  const how = {
    id: 'dd-how', track: 'diamond', node: 'dd-how', title: 'How the Double Diamond works',
    short: 'Four groups, four questions, one Go Forward answer',
    body: [
      'The Double Diamond looks at the four groups a business depends on: **Customers, Competitors, Team and Suppliers**.',
      'Each group is asked the same four questions. **Concentration**: does it depend on just one? **Sustainability**: will it last? **Power**: who has the leverage? **Plan Z**: what is the fallback if the worst happens?',
      'That makes sixteen boxes. Score each from **0 to 10**, half points allowed, where 10 is the best case for you as the buyer.',
      'Each group adds up to a score out of 40, a percentage, and a letter grade: **A** at 90% or more, **B** at 80%, **C** at 70%, **D** at 60%, and **F** below that.',
      '**Total** is all sixteen boxes added together, divided by 160. **Lowest** is the weakest group\'s percentage.',
      '**Go Forward is YES only when Total is at least 80% and Lowest is at least 60%.** One failing group stops the deal even when the average looks strong, because a business can be sunk by its weakest side.'
    ]
  };
  const rows = ROWS.map((r) => ({
    id: 'row-' + r.k, track: 'diamond', node: 'row-' + r.k, title: r.n,
    short: 'One of the four questions asked of every group',
    body: [
      '**' + r.n + '.** ' + r.d,
      'The same question is asked four times, once for each group: ' + GROUPS.map((g) => g.n.toLowerCase()).join(', ') + '.'
    ].concat(CELLS.filter((c) => c.r === r.k).map((c) => '**' + groupOf(c.g).n + ':** ' + c.q))
  }));
  return [how].concat(rows, CELLS.map((c) => ({
    id: 'cell-' + c.k, track: 'diamond', node: c.k, title: cellName(c),
    short: groupOf(c.g).n + ' · scored 0 to 10',
    body: [
      '**' + c.q + '**',
      c.teach,
      '**A 0 looks like:** ' + c.lo + '.  **A 10 looks like:** ' + c.hi + '.',
      '**Example.** ' + c.scenario
    ]
  })));
}
function scorecardLessons() {
  const how = {
    id: 'card-how', track: 'scorecard', node: 'card-how', title: 'How the Industry Scorecard works',
    short: 'Sixteen checks, 1 to 5, one percentage',
    body: [
      'The Industry Scorecard is a quick first read on a business and its industry: **sixteen criteria, each scored 1 (low) to 5 (high)**, where 5 is the best case for you.',
      'Some criteria you answer by **asking the owner** a direct question. Others you **find out yourself** through research or from how the first call felt.',
      '**Total** is the sixteen scores added up, out of 80. **Score** is the total divided by 80, shown as a percentage.',
      'Use it early, around the first conversation with the seller or broker, to decide whether a business deserves more of your time.'
    ]
  };
  return [how].concat(SC.map((c) => ({
    id: 'card-' + c.k, track: 'scorecard', node: 'card-' + c.k, title: c.n,
    short: (c.ask ? 'Ask the owner' : 'Find out yourself') + ' · scored 1 to 5',
    body: [
      c.teach,
      '**' + (c.ask ? 'Ask the owner' : 'Find out yourself') + ':** ' + (c.ask || c.find),
      '**A 1 looks like:** ' + c.lo + '.  **A 5 looks like:** ' + c.hi + '.'
    ]
  })));
}
function fieldLessons() {
  return ALL_FIELDS.map((f) => ({
    id: 'field-' + f.k, track: 'model', node: f.k, title: f.n,
    short: 'Model input · ' + (f.u === '$' ? 'dollars' : f.u === '%' ? 'percent' : f.u === '×' ? 'multiple' : 'years'),
    body: [f.teach]
  }));
}
function outputLessons() {
  return OUTPUTS.map((o) => ({
    id: 'out-' + o.k, track: 'model', node: o.k, title: o.n,
    short: 'Model output', body: [o.teach]
  }));
}
function operatorLessons() {
  const l = [{
    id: 'op-ladder', track: 'operator', node: 'ladder', title: 'The ownership ladder',
    short: 'Four rungs, and who carries the downside',
    body: ['“I want to buy a business” describes an outcome. It does not describe a job. There are four rungs, and they differ less in income than in **who carries the downside**.']
      .concat(LADDER.map((r) => '**' + r.n + '.** ' + r.d))
      .concat(['The last rung is the one the financing forces. An SBA 7(a) acquisition loan requires a personal guarantee from anyone owning 20% or more, and the lender expects the buyer to run the business.'])
  }];
  return l.concat(DIMS.map((d) => ({
    id: 'op-' + d.k, track: 'operator', node: d.k, title: d.n,
    short: 'Capacity · scored by three statements', body: [d.teach]
  })));
}

export const LESSONS = [].concat(
  CORE_LESSONS, operatorLessons(), criterionLessons(), scorecardLessons(), fieldLessons(), outputLessons()
);

export function lessonsByTrack(track) { return LESSONS.filter((l) => l.track === track); }
export function lessonById(id) { return LESSONS.find((l) => l.id === id); }

/* ═══════════════════════════════════════════════════════════════════════════
   ITEM BANK
   type:   'criterion' | 'formula' | 'definition' | 'concept'
           criterion + formula interleave; definition may block.
   format: 'mc'   — four options, every distractor a real novice mistake
           'cloze'— type the missing term
   node:   the lesson this item retrieves, so the session never runs two
           consecutive items from the same node.
   ═════════════════════════════════════════════════════════════════════════ */

/** Deterministic shuffle. Stable across sessions so an item does not reshuffle
 *  under the learner, but genuinely varied across items — a correct answer that
 *  always lands in the same slot is a positional tell, and a learner can score
 *  on it without knowing anything. */
function shuffleStable(arr, seed) {
  const a = arr.slice();
  // FNV-1a, then xorshift — a 31-hash over short seeds produces near-identical
  // permutations, which is exactly the bug this replaced.
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  const next = () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h; };
  for (let i = a.length - 1; i > 0; i--) {
    const j = next() % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Scenario → which box of the Double Diamond it belongs in. The other three
 *  options are the remaining questions for the same group, which is exactly
 *  where learners mix them up. */
function criterionScenarioItems() {
  return CELLS.map((c) => {
    const names = cellsOf(c.g).map((x) => rowOf(x.r).n);
    const options = shuffleStable(names, c.k + 'opt');
    const right = rowOf(c.r).n;
    return {
      id: 'sc-' + c.k, type: 'criterion', node: c.k, lesson: 'cell-' + c.k, format: 'mc',
      q: c.scenario + '\n\nThis is about **' + groupOf(c.g).n + '**. Which of the four questions does it answer?',
      options, answer: options.indexOf(right),
      why: right + ' — ' + rowOf(c.r).d + ' For ' + groupOf(c.g).n.toLowerCase() + ' the question is: ' + c.q
    };
  });
}

/** Scorecard question → which criterion it scores. */
function scorecardItems() {
  return SC.map((c) => {
    const pool = SC.filter((x) => x.k !== c.k);
    const distract = shuffleStable(pool, c.k + 'cd').slice(0, 3).map((x) => x.n);
    const options = shuffleStable([c.n].concat(distract), c.k + 'cdopt');
    return {
      id: 'cq-' + c.k, type: 'criterion', node: 'card-' + c.k, lesson: 'card-' + c.k, format: 'mc',
      q: 'On the Industry Scorecard, you ' + (c.ask ? 'ask the owner' : 'find out for yourself') + ':\n\n“' + (c.ask || c.find) + '”\n\nWhich criterion does the answer score?',
      options, answer: options.indexOf(c.n),
      why: c.n + ' — ' + c.teach
    };
  });
}

const AUTHORED = [
 /* ── core finance ─────────────────────────────────────────────────────── */
 {id:'a-sde1', type:'concept', node:'sde', lesson:'core-sde', format:'mc',
  q:'A business lists at 3.0× its $600,000 SDE, so $1,800,000. A general manager for the owner\'s role costs $150,000. What multiple of EBITDA are you actually paying?',
  options:['4.0×','3.0×','3.3×','2.4×'], answer:0,
  why:'Real EBITDA is $600k − $150k = $450k. $1,800,000 ÷ $450,000 = 4.0×. The listing price does not change — what changes is what you are getting for it. This is the most expensive arithmetic error at Main Street size.'},
 {id:'a-sde2', type:'definition', node:'sde', lesson:'core-sde', format:'cloze',
  q:'SDE stands for seller\'s discretionary ______.', answers:['earnings','earning'],
  why:'Seller\'s discretionary earnings — profit with one owner\'s compensation and perks added back. EBITDA does not add back a salary, which is the whole difference.'},
 {id:'a-irr1', type:'definition', node:'irr', lesson:'core-npv', format:'mc',
  q:'IRR is defined as the discount rate at which…',
  options:['net present value equals zero','cash flows equal the purchase price','the loan is fully repaid','MOIC equals 1.0×'], answer:0,
  why:'IRR solves NPV(r) = Σ Cₜ ÷ (1+r)ᵗ = 0. Everything else on the list is a real thing, just not this one — repaying the loan is a DSCR question, and MOIC = 1.0× means you merely got your money back.'},
 {id:'a-irr2', type:'concept', node:'irr', lesson:'core-npv', format:'mc',
  q:'A deal returns 2.0× in 18 months. Another returns 4.0× in 10 years. Which statement is right?',
  options:['The first wins on IRR, the second wins on MOIC','The first wins on both','The second wins on both','They are equivalent'], answer:0,
  why:'IRR rewards speed and MOIC ignores time entirely. 2.0× in 18 months is roughly a 59% IRR; 4.0× over 10 years is roughly 15%. But you end up with twice as much money in the second. This is exactly why the two are read together and neither is read alone.'},
 {id:'a-irr3', type:'concept', node:'irr', lesson:'core-npv', format:'mc',
  q:'Your equity cash flows are [−1000, +3000, −2500]. What does the model report?',
  options:['No IRR exists — there is no real solution','Two IRRs','One IRR near 20%','An error in the inputs'], answer:0,
  why:'Two sign changes mean up to two roots, but here the discriminant is negative, so there is no real solution at all. Sign changes are necessary but not sufficient. A spreadsheet returns #NUM! or a wrong root without explaining why; the model says so.'},
 {id:'a-reinvest', type:'concept', node:'irr', lesson:'core-npv', format:'mc',
  q:'What is the honest caveat about a modelled 60% IRR?',
  options:['It only becomes your realised return if every distribution is redeployed at 60%','It is mathematically impossible','It means the business grows 60% a year','It guarantees the lender is repaid'], answer:0,
  why:'IRR is a property of the cash flow equation, not a forecast of what you will do with the cash. A high figure is usually telling you about leverage rather than about skill — which is why you read it beside MOIC and the value bridge.'},
 {id:'a-dscr1', type:'formula', node:'dscr', lesson:'out-dscr', format:'cloze',
  q:'DSCR = earnings ÷ ______ ______  (two words, what the loan costs each year)', answers:['debt service','debt payments','annual debt service'],
  why:'Debt service — interest plus principal. Below 1.25× most SBA lenders decline; below 1.0× the business cannot pay its own loan out of its own earnings.'},
 {id:'a-dscr2', type:'concept', node:'dscr', lesson:'out-dscr', format:'mc',
  q:'A deal shows DSCR of 1.10×. What does that mean in practice?',
  options:['Earnings cover the loan but with almost no margin, and most SBA lenders would decline','The loan cannot be repaid at all','The lender is fully protected','The business is 10% more profitable than last year'], answer:0,
  why:'1.10× means earnings exceed debt service by 10% — real but thin. The SBA underwriting threshold is 1.25×. Below 1.0× the business genuinely cannot pay its own loan. And note DSCR is struck before you pay yourself anything.'},
 {id:'a-interest', type:'concept', node:'taxRate', lesson:'core-amort', format:'mc',
  q:'Why does a levered small business often report a profit and still have no cash?',
  options:['Principal repayment is not deductible and never appears on the income statement','Interest is not deductible','Depreciation consumes cash','Revenue is recognised late'], answer:0,
  why:'Interest is deductible and shows up as an expense. Principal is neither — it leaves the bank account without ever reducing taxable income. So you pay tax on a profit you did not keep.'},
 {id:'a-moic', type:'definition', node:'moic', lesson:'out-moic', format:'mc',
  q:'MOIC stands for…',
  options:['Multiple on invested capital','Margin on invested cash','Multiple of internal capital','Measure of implied coverage'], answer:0,
  why:'Total cash back ÷ cash in. It ignores time entirely, which is precisely the dimension IRR over-weights.'},
 {id:'a-lever', type:'concept', node:'bridge', lesson:'core-leverage', format:'mc',
  q:'The value bridge shows 71% of exit value came from debt paydown. What does that tell you?',
  options:['The return is mostly a financing structure, and leverage takes your equity first in a bad year','The business grew 71%','The lender earned most of the return','The exit multiple expanded'], answer:0,
  why:'Debt paydown means the business repaid the loan from its own cash flow — the balance sheet, not the operation. It works, right up until a bad year, when the same leverage takes your equity before it touches the bank\'s.'},
 {id:'a-baserate', type:'concept', node:'basrates', lesson:'core-basrates', format:'mc',
  q:'Roughly how long does the median search take before an acquisition closes?',
  options:['About 20 months','About 3 months','About 5 years','It closes within weeks for most searchers'], answer:0,
  why:'Stanford\'s search fund studies put median time to acquisition at roughly 20 months, and a substantial minority of searches never close at all. This is why staying power is one of the four capacities in the Operator Assessment.'},

 /* ── sources, uses, and the capital stack ─────────────────────────────── */
 {id:'a-equity1', type:'formula', node:'equity', lesson:'core-sources', format:'mc',
  q:'Purchase price $4.8M, closing costs $200k, SBA loan $3.6M, seller note $480k. What is your equity cheque?',
  options:['$920,000','$720,000','$1,120,000','$680,000'], answer:0,
  why:'Uses = $4.8M + $200k = $5.0M. Sources must equal uses, so equity = $5.0M − $3.6M − $480k = $920k. Closing costs are a use — they raise the cheque you write without buying you any of the business.'},
 {id:'a-inject', type:'definition', node:'sbaPct', lesson:'core-sources', format:'mc',
  q:'What is the minimum SBA equity injection on a change of ownership?',
  options:['10% of total project cost','5% of the purchase price','20% of total project cost','There is no minimum'], answer:0,
  why:'10% of total project cost. At most half of that can be a seller note on full standby — the other 5% has to be genuine cash from the buyer.'},
 {id:'a-standby', type:'definition', node:'sellerStandby', lesson:'field-sellerStandby', format:'mc',
  q:'A seller note on "full standby" means…',
  options:['No principal and no interest is paid while the bank loan is being repaid','Interest only, no principal','The seller can call the note at any time','The note is forgiven if the business underperforms'], answer:0,
  why:'Nothing is paid at all; interest accrues onto the balance instead. Full standby is what lets a seller note count toward the SBA equity injection, and it must run for the life of the SBA loan to qualify.'},
 {id:'a-sbacap', type:'definition', node:'sbaPct', lesson:'field-sbaPct', format:'cloze',
  q:'The maximum SBA 7(a) loan size is $______ million.', answers:['5','5.0','five'],
  why:'$5,000,000. Above that you need a second lender or a larger equity cheque — which is a real ceiling on how big a business a single SBA-financed buyer can acquire.'},
 {id:'a-sbaterm', type:'definition', node:'sbaTerm', lesson:'field-sbaTerm', format:'mc',
  q:'What is the maximum amortization for an SBA loan against business goodwill?',
  options:['10 years','25 years','7 years','15 years'], answer:0,
  why:'Ten years, unless real estate is included, in which case it can run to 25. A ten-year SBA loan also carries no prepayment penalty.'},
 {id:'a-sbarate', type:'definition', node:'sbaRate', lesson:'field-sbaRate', format:'mc',
  q:'SBA 7(a) variable rates on loans over $350,000 are capped at…',
  options:['Prime + 3.00%','Prime + 6.00%','a flat 9.75%','Prime + 1.00%'], answer:0,
  why:'Prime + 3.00%, resetting quarterly. Acquisition paper typically prices at Prime + 2.50–3.00%. The model holds it fixed, which understates your real risk — run it a point higher as a stress case.'},
 {id:'a-197', type:'definition', node:'da', lesson:'field-da', format:'cloze',
  q:'In an asset purchase, goodwill amortizes over ______ years under IRC §197.', answers:['15','fifteen'],
  why:'Fifteen years. On an all-goodwill deal that is roughly the purchase price ÷ 15 of tax shield every year — a real and frequently forgotten benefit of structuring as an asset purchase.'},

 /* ── model behaviour ──────────────────────────────────────────────────── */
 {id:'a-exit1', type:'concept', node:'exitMultiple', lesson:'field-exitMultiple', format:'mc',
  q:'What is the honest default for the exit multiple?',
  options:['Equal to the entry multiple','Half a turn above entry','Whatever the broker quotes','The highest comparable transaction'], answer:0,
  why:'Any expansion you assume is a bet on the future buyer pool rather than on anything you did. Setting exit equal to entry keeps the return attributable to growth and debt paydown, which are the parts you control.'},
 {id:'a-exit2', type:'concept', node:'sens', lesson:'out-sens', format:'mc',
  q:'In most small-cap holds, which has the larger effect on IRR?',
  options:['Half a turn on the exit multiple','A year of margin improvement','A 1% change in the loan rate','Closing costs'], answer:0,
  why:'Half a turn typically outweighs a year of hard operating work — which is what makes the exit assumption the riskiest line in the model and the one you have least control over. That asymmetry is the whole point of the sensitivity grid.'},
 {id:'a-growth', type:'concept', node:'growth', lesson:'field-growth', format:'mc',
  q:'What does an honest downside case look like in this model?',
  options:['Negative growth, exit multiple a full turn below entry, and a longer hold','Growth reduced from 5% to 3%','A slightly higher loan rate','Removing closing costs'], answer:0,
  why:'A lost customer or a bad hire shows up as negative growth, not as slightly-less-growth. If the deal still clears its debt service under that, you have a deal. If it needs growth and expansion to work, you have a hope.'},
 {id:'a-nwc', type:'concept', node:'nwcPct', lesson:'field-nwcPct', format:'mc',
  q:'Why does growth consume cash in this model?',
  options:['Receivables and inventory build before customers pay','Tax is charged on growth','Depreciation rises with revenue','The loan rate increases'], answer:0,
  why:'Working capital is funded ahead of collection. It is why a fast-growing small business can be profitable and short of cash at the same time — and why the model draws a share of each year\'s earnings increase away before it reaches you.'},
 {id:'a-capex', type:'concept', node:'capexPct', lesson:'field-capexPct', format:'mc',
  q:'Which capex situation is genuinely dangerous, rather than merely heavy?',
  options:['Deferred — the seller stopped replacing equipment before listing','Heavy but on a documented replacement schedule','Moderate and financeable','Light and predictable'], answer:0,
  why:'Heavy capex is survivable when it is predictable and the assets can be financed or resold. Deferred capex is a cost the seller quietly moved onto your first-year cash flow, and it does not appear anywhere in the historical earnings you paid a multiple for.'},
 {id:'a-coc', type:'concept', node:'coc', lesson:'out-coc', format:'mc',
  q:'What question does year-1 cash yield answer that IRR does not?',
  options:['What does this pay me while I own it','Is the lender repaid','How fast does the business grow','What will a future buyer pay'], answer:0,
  why:'A deal can carry a spectacular IRR driven entirely by the exit and pay you nothing for five years. Cash yield is first-year distribution ÷ equity invested — the number that determines whether you can live on it.'},
 {id:'a-price', type:'concept', node:'price', lesson:'out-price', format:'mc',
  q:'A model shows equity IRR above 1000% and the page refuses to report a number. What has almost certainly happened?',
  options:['The financing assumptions drove the equity cheque near zero','The business is extraordinarily profitable','The solver has a bug','The hold period is too long'], answer:0,
  why:'An enormous IRR on a trivial amount of capital is a rounding artefact, not an opportunity. Look at MOIC and at the dollars. In reality a lender would never allow the injection to go that low.'},

 /* ── operator ─────────────────────────────────────────────────────────── */
 {id:'a-guarantee', type:'definition', node:'control', lesson:'op-ladder', format:'mc',
  q:'Who must personally guarantee an SBA 7(a) acquisition loan?',
  options:['Anyone owning 20% or more','Only the majority owner','Nobody — the SBA guarantee covers it','Only if the loan exceeds $2M'], answer:0,
  why:'Anyone at 20% or more, and the lender expects the buyer to run the business. There is no version of an SBA-financed acquisition where you hold the upside and someone else carries the downside — which is exactly what Gate I is testing.'},
 {id:'a-rungs', type:'concept', node:'ladder', lesson:'op-ladder', format:'mc',
  q:'What most distinguishes an "equity employee" from a "business owner"?',
  options:['The owner has capital at risk and controls the cash flow','The owner earns more','The employee has no upside','The owner works more hours'], answer:0,
  why:'An equity employee has real upside — options, phantom equity, a profit interest — but no control and no personal liability. It is the most common place to stall, and it is a legitimate destination rather than a failure.'},
 {id:'a-dims', type:'concept', node:'downside', lesson:'op-downside', format:'mc',
  q:'Which of the four capacities usually responds fastest to deliberate effort?',
  options:['Downside capacity','Control appetite','Operator temperament','Staying power'], answer:0,
  why:'Runway is buildable in a way temperament largely is not — and it is also the capacity least safe to ignore, because it decides what you are willing to do in a bad quarter.'},

 /* ── Double Diamond and Scorecard mechanics ──────────────────────────────────────────────── */
 {id:'a-go-total', type:'definition', node:'dd-go', lesson:'dd-how', format:'cloze',
  q:'Go Forward is YES only when the Total is at least ______ percent and no group is too weak.', answers:['80','80%','eighty'],
  why:'80%. Total is all sixteen boxes added together and divided by 160. A YES also needs the Lowest group to be at least 60%.'},
 {id:'a-go-lowest', type:'definition', node:'dd-low', lesson:'dd-how', format:'cloze',
  q:'Even with a strong Total, Go Forward is NO if the lowest group scores under ______ percent.', answers:['60','60%','sixty'],
  why:'60%. The Lowest rule exists because a business can be sunk by its weakest side: great customers do not help if the only supplier can cut you off.'},
 {id:'a-go-case', type:'concept', node:'dd-case', lesson:'dd-how', format:'mc',
  q:'Customers 95%, Competitors 90%, Team 90%, Suppliers 55%. The Total is 82.5%. Go Forward?',
  options:['NO — Suppliers is below 60%','YES — the Total is above 80%','YES — three of four groups are A grades','NO — the Total has to be above 90%'], answer:0,
  why:'Both tests must pass. The Total clears 80%, but the Lowest group, Suppliers at 55%, is under 60%, so the answer is NO until that side is fixed or explained.'},
 {id:'a-grade', type:'concept', node:'dd-grade', lesson:'dd-how', format:'mc',
  q:'A group scores 31.5 out of 40. What is its percentage and grade?',
  options:['78.75% — C','78.75% — B','31.5% — F','63% — D'], answer:0,
  why:'31.5 ÷ 40 = 78.75%. Grades are A at 90% or more, B at 80%, C at 70%, D at 60%, and F below that, so 78.75% is a C.'},
 {id:'a-planz', type:'definition', node:'dd-planz', lesson:'row-planz', format:'cloze',
  q:'The fourth question asked of every group, “if the worst happens here, what is your fallback?”, is called Plan ______.', answers:['z','Z','zee','zed'],
  why:'Plan Z. It is the fallback for the worst case: how you would replace lost customers, respond to a new competitor, cover for a key employee, or switch suppliers.'},
 {id:'a-groups', type:'definition', node:'dd-groups', lesson:'row-conc', format:'cloze',
  q:'The Double Diamond scores four groups: customers, competitors, team and ______.', answers:['suppliers','supplier','vendors'],
  why:'Suppliers. The four groups are the outside and inside parties a business depends on: who pays it, who competes with it, who works in it, and who it buys from.'},
 {id:'a-row-sust', type:'concept', node:'dd-sust', lesson:'row-sust', format:'mc',
  q:'Which of the four questions asks whether something will last for years?',
  options:['Sustainability','Concentration','Power','Plan Z'], answer:0,
  why:'Sustainability. Concentration asks whether you depend on just one, Power asks who has the leverage, and Plan Z asks for the fallback.'},
 {id:'a-row-power', type:'concept', node:'dd-power', lesson:'row-power', format:'mc',
  q:'A supplier can raise prices whenever it likes and the business has to accept. Which question scores low?',
  options:['Power','Concentration','Sustainability','Plan Z'], answer:0,
  why:'Power. It asks who holds the leverage. Here the supplier does, so Suppliers · Power gets a low score.'},
 {id:'a-card-total', type:'definition', node:'card-total', lesson:'card-how', format:'cloze',
  q:'The Industry Scorecard has sixteen criteria scored 1 to 5, so the highest possible total is ______.', answers:['80','eighty'],
  why:'16 × 5 = 80. The Score is the total divided by 80, shown as a percentage.'},
 {id:'a-card-pct', type:'concept', node:'card-pct', lesson:'card-how', format:'mc',
  q:'A business totals 60 on the Industry Scorecard. What is its Score?',
  options:['75%','60%','80%','48%'], answer:0,
  why:'Score is the Total divided by the 80 points available. 60 ÷ 80 = 75%.'},
 /* ── Industry Scorecard: score the situation ───────────────────────────── */
 {id:'cs-custconc', type:'criterion', node:'card-custconc-s', lesson:'card-custconc', format:'mc',
  q:'A landscaping company does 45% of its sales with one property manager.\n\nWhich check does this affect, and how would you score it?',
  options:['Customer Concentration · low score', 'Recurring Revenue · low score', 'Supplier Power · low score', 'Customer Concentration · high score'], answer:0,
  why:'45% from one customer is high concentration, which is bad for you, so it scores low. Lose that one customer and almost half the business goes with them.'},
 {id:'cs-growth', type:'criterion', node:'card-growth-s', lesson:'card-growth', format:'mc',
  q:'Industry sales have dropped about 3% a year for a decade, and fewer homes use the service every year.\n\nWhich check does this affect, and how would you score it?',
  options:['Industry Growth · low score', '5% Earnings Growth Prospects · low score', 'Threat of Disruption · high score', 'Industry Growth · high score'], answer:0,
  why:'A shrinking industry scores low on Industry Growth. You would be fighting the tide just to stand still.'},
 {id:'cs-team', type:'criterion', node:'card-team-s', lesson:'card-team', format:'mc',
  q:'The owner does every estimate, schedules every job, and is the only person customers ever call.\n\nWhich check does this affect, and how would you score it?',
  options:['Team · low score', 'Skill Set Alignment · low score', 'Customer Concentration · low score', 'Team · high score'], answer:0,
  why:'If it is just the owner, Team scores low. When the owner leaves, so does everything they did.'},
 {id:'cs-skill', type:'criterion', node:'card-skill-s', lesson:'card-skill', format:'mc',
  q:'The business does custom machining. Your whole career has been in sales, and you have never run a shop or managed machinists.\n\nWhich check does this affect, and how would you score it?',
  options:['Skill Set Alignment · low score', 'Team · low score', 'Barriers to Entry · low score', 'Skill Set Alignment · high score'], answer:0,
  why:'The business needs skills you do not have, so Skill Set Alignment scores low. You would depend on others from day one.'},
 {id:'cs-supplier', type:'criterion', node:'card-supplier-s', lesson:'card-supplier', format:'mc',
  q:'Every part comes from one manufacturer that raises prices 12% a year, and nobody else makes them.\n\nWhich check does this affect, and how would you score it?',
  options:['Supplier Power · low score', 'Supplier Power · high score', 'CapEx · low score', 'Team · high score'], answer:0,
  why:'One supplier you cannot replace holds the power, which is bad for you, so Supplier Power scores low.'},
 {id:'cs-compete', type:'criterion', node:'card-compete-s', lesson:'card-compete', format:'mc',
  q:'Two national chains with big ad budgets own most of the market in town.\n\nWhich check does this affect, and how would you score it?',
  options:['Competitive Landscape · low score', 'Industry Fragmentation · high score', 'Competitive Landscape · high score', 'Team · high score'], answer:0,
  why:'A market dominated by a few strong competitors scores low on Competitive Landscape.'},
 {id:'cs-disrupt', type:'criterion', node:'card-disrupt-s', lesson:'card-disrupt', format:'mc',
  q:'A new app lets customers do the job themselves for free, and its users double every year.\n\nWhich check does this affect, and how would you score it?',
  options:['Threat of Disruption · low score', 'Industry Growth · high score', 'Threat of Disruption · high score', 'Team · high score'], answer:0,
  why:'Technology that could replace the service soon means a big threat, so Threat of Disruption scores low.'},
 {id:'cs-earnings', type:'criterion', node:'card-earnings-s', lesson:'card-earnings', format:'mc',
  q:'The business has never raised its prices, has no website, and turns away weekend work.\n\nWhich check does this affect, and how would you score it?',
  options:['5% Earnings Growth Prospects · high score', '5% Earnings Growth Prospects · low score', 'Industry Growth · low score', 'Team · high score'], answer:0,
  why:'Easy, obvious ways to grow (raise prices, get found online, take the weekend jobs) make 5% Earnings Growth Prospects score high.'},
 {id:'cs-integrity', type:'criterion', node:'card-integrity-s', lesson:'card-integrity', format:'mc',
  q:'The seller explains a sales dip differently each time you ask, and the tax returns do not match the listing.\n\nWhich check does this affect, and how would you score it?',
  options:['Seller Integrity · low score', 'Seller Financing · low score', 'Seller Integrity · high score', 'Team · high score'], answer:0,
  why:'A story that keeps changing and numbers that do not match are warning signs, so Seller Integrity scores low.'},
 {id:'cs-sellerfin', type:'criterion', node:'card-sellerfin-s', lesson:'card-sellerfin', format:'mc',
  q:'The seller offers to lend you 15% of the price, paid back over five years.\n\nWhich check does this affect, and how would you score it?',
  options:['Seller Financing · high score', 'Seller Financing · low score', 'Seller Integrity · low score', 'Team · high score'], answer:0,
  why:'A seller who will finance part of the price scores high. It lowers your cash at close and keeps the seller invested in your success.'},
 {id:'cs-fragment', type:'criterion', node:'card-fragment-s', lesson:'card-fragment', format:'mc',
  q:'About 9,000 small independent companies do this across the country, and none has more than 1% of the market.\n\nWhich check does this affect, and how would you score it?',
  options:['Industry Fragmentation · high score', 'Industry Fragmentation · low score', 'Competitive Landscape · low score', 'Team · high score'], answer:0,
  why:'Thousands of small independents means a fragmented industry, which scores high: lots of businesses to buy, and no giant to crush you.'},
 {id:'cs-franchise', type:'criterion', node:'card-franchise-s', lesson:'card-franchise', format:'mc',
  q:'The bakery is famous for the owner\'s own recipes and personality, and none of it is written down.\n\nWhich check does this affect, and how would you score it?',
  options:['Franchiseable · low score', 'Franchiseable · high score', 'Skill Set Alignment · high score', 'Team · high score'], answer:0,
  why:'If it only works because of this owner in this place, it is not a repeatable system, so Franchiseable scores low.'},
 {id:'cs-recurring', type:'criterion', node:'card-recurring-s', lesson:'card-recurring', format:'mc',
  q:'Customers pay for a monthly service plan that renews automatically until they cancel.\n\nWhich check does this affect, and how would you score it?',
  options:['Recurring Revenue · high score', 'Recurring Revenue · low score', 'Customer Concentration · low score', 'Team · high score'], answer:0,
  why:'Billing that repeats until the customer cancels is recurring revenue, which scores high. Each month starts with money already coming in.'},
 {id:'cs-permit', type:'criterion', node:'card-permit-s', lesson:'card-permit', format:'mc',
  q:'The business runs on a state contractor license held personally by the owner, and it cannot be transferred to a buyer.\n\nWhich check does this affect, and how would you score it?',
  options:['Permitting/License · low score', 'Permitting/License · high score', 'Barriers to Entry · low score', 'Team · high score'], answer:0,
  why:'A license that will not transfer to you scores low on Permitting/License. Without it, you may not be able to operate.'},
 {id:'cs-barriers', type:'criterion', node:'card-barriers-s', lesson:'card-barriers', format:'mc',
  q:'Anyone with a pickup truck and a $200 tool kit could start competing next week.\n\nWhich check does this affect, and how would you score it?',
  options:['Barriers to Entry · low score', 'Barriers to Entry · high score', 'Industry Fragmentation · low score', 'Team · high score'], answer:0,
  why:'If anyone can start tomorrow, there is no barrier to entry, so it scores low. New competitors can show up at any time.'},
 {id:'cs-capex', type:'criterion', node:'card-capex-s', lesson:'card-capex', format:'mc',
  q:'The trucks and machines wear out fast, and the business spends about 20% of revenue every year replacing them.\n\nWhich check does this affect, and how would you score it?',
  options:['CapEx · low score', 'CapEx · high score', 'Supplier Power · low score', 'Team · high score'], answer:0,
  why:'Heavy, constant spending on equipment eats the cash you would otherwise keep, so CapEx scores low.'},
 /* ── Industry Scorecard: the big picture and key terms ──────────────────── */
 {id:'cb-filter', type:'definition', node:'card-filter', lesson:'card-how', format:'cloze',
  q:'The Industry Scorecard is a ______, not a final answer: it tells you whether a business deserves more of your time.', answers:['filter','screen','first filter'],
  why:'A filter. It is quick and early. A good score earns the business a closer look, not a yes.'},
 {id:'cb-when', type:'concept', node:'card-when', lesson:'card-how', format:'mc',
  q:'When do you usually fill in the Industry Scorecard?',
  options:['Around your first call with the seller','After the LOI is signed','During full due diligence','On closing day'], answer:0,
  why:'Early, around the first call. It decides whether to keep going, before you spend real time and money.'},
 {id:'cb-scale', type:'definition', node:'card-scale', lesson:'card-how', format:'cloze',
  q:'Each check is scored from 1 to 5, where 1 is bad for you and ______ is great for you.', answers:['5','five'],
  why:'5 is great for you, 1 is bad for you, whichever way the check is worded. Low concentration is good, so it scores 5.'},
 {id:'cb-pct2', type:'concept', node:'card-pct2', lesson:'card-how', format:'mc',
  q:'A business totals 48 out of 80 on the Industry Scorecard. What is its Score?',
  options:['60%','48%','64%','75%'], answer:0,
  why:'Score is the Total divided by the 80 points available. 48 ÷ 80 = 60%.'},
 {id:'cb-use', type:'concept', node:'card-use', lesson:'card-how', format:'mc',
  q:'Which is the Industry Scorecard actually for?',
  options:['Deciding whether a business deserves more of your time','Setting the final purchase price','Replacing due diligence','Getting approved for a bank loan'], answer:0,
  why:'It is a quick first filter. Price comes from the deal model, and due diligence comes much later.'},
 {id:'cr-conc', type:'definition', node:'card-custconc-r', lesson:'card-custconc', format:'cloze',
  q:'When one customer brings in most of the revenue, the business has high customer ______.', answers:['concentration'],
  why:'Customer concentration. High concentration is risky, so it scores low.'},
 {id:'cr-recur', type:'definition', node:'card-recurring-r', lesson:'card-recurring', format:'cloze',
  q:'Revenue that is billed automatically until the customer cancels is called ______ revenue.', answers:['recurring'],
  why:'Recurring revenue. It is the steadiest kind, so it scores high.'},
 {id:'cr-sfin', type:'definition', node:'card-sellerfin-r', lesson:'card-sellerfin', format:'cloze',
  q:'When the seller lends you part of the price and you pay it back over time, that is seller ______.', answers:['financing','finance','note'],
  why:'Seller financing, usually written as a seller note.'},
 {id:'cr-capex', type:'definition', node:'card-capex-r', lesson:'card-capex', format:'cloze',
  q:'Money a business spends buying or replacing equipment is called ______ (short name).', answers:['capex','cap ex','capital expenditure','capital expenditures'],
  why:'CapEx, short for capital expenditure. Heavy CapEx scores low.'},
 /* ── typed recall for lessons that had no item of their own ───────────── */
 {id:'r-control', type:'concept', node:'control', lesson:'op-control', format:'cloze',
  q:'There is no version of an SBA-financed acquisition where you hold the upside and someone else carries the ______.', answers:['downside','down side','risk'],
  why:'The downside. Anyone owning 20% or more personally guarantees the loan, and the lender expects the buyer to run the business — so control appetite is about whether that accountability energizes or drains you.'},
 {id:'r-operator', type:'concept', node:'operator', lesson:'op-operator', format:'cloze',
  q:'Operator temperament is the willingness to run something that already ______, rather than invent something new.', answers:['exists','exist','is there'],
  why:'Exists. Buying a business means inheriting customers, staff and habits, and most days you serve them rather than change them. It is the capacity buyers most often discover, too late, that they lack.'},
 {id:'r-grit', type:'definition', node:'grit', lesson:'op-grit', format:'cloze',
  q:'Staying power: the median search takes roughly ______ months before an acquisition closes.', answers:['20','twenty'],
  why:'About 20 months, per Stanford\'s search fund studies — and a substantial minority of searches never close at all. The work is long and gives almost no feedback for months at a time.'},
 {id:'r-earnings', type:'definition', node:'earnings', lesson:'field-earnings', format:'cloze',
  q:'At Main Street size, the earnings figure a listing quotes is almost always ______ (three-letter abbreviation), which includes one owner\'s pay and perks.', answers:['sde'],
  why:'SDE — seller\'s discretionary earnings. Everything downstream depends on knowing which figure you typed, which is why the model asks you to say whether it is SDE or EBITDA.'},
 {id:'r-ownercomp', type:'formula', node:'ownerComp', lesson:'field-ownerComp', format:'cloze',
  q:'SDE − market-rate owner salary = real ______.', answers:['ebitda'],
  why:'EBITDA. The salary is what it costs to pay a competent person to do the owner\'s job, and it is the difference between a business that looks like 3× earnings and one that is actually 4×.'},
 {id:'r-entry', type:'formula', node:'entryMultiple', lesson:'field-entryMultiple', format:'cloze',
  q:'A business earning $1,200,000 of EBITDA bought at a 4.0× entry multiple costs $______ million.', answers:['4.8','4.80'],
  why:'$1.2M × 4.0 = $4.8M. The entry multiple is what you pay per dollar of annual earnings, applied to whichever earnings figure you selected.'},
 {id:'r-closing', type:'concept', node:'closingCosts', lesson:'field-closingCosts', format:'cloze',
  q:'Closing costs come out of your ______ on day one and never earn anything back.', answers:['equity','cash','equity cheque','equity check'],
  why:'Your equity. Legal fees, the quality-of-earnings engagement, lender fees and search costs lower your return without buying you any of the business.'},
 {id:'r-sellerpct', type:'definition', node:'sellerPct', lesson:'field-sellerPct', format:'cloze',
  q:'A seller note can count toward your required SBA equity injection only if it is on full ______.', answers:['standby','stand by'],
  why:'Full standby — nothing is paid on it while the bank loan is being repaid. The note is also cheaper than bank debt and keeps the seller interested in the business surviving the handover.'},
 {id:'r-sellerrate', type:'concept', node:'sellerRate', lesson:'field-sellerRate', format:'cloze',
  q:'The rate on a seller note is usually ______ the bank rate (above or below).', answers:['below','lower','lower than','under'],
  why:'Below — because the seller\'s alternative is not lending the money at all.'},
 {id:'r-sellerterm', type:'formula', node:'sellerTerm', lesson:'field-sellerTerm', format:'cloze',
  q:'A five-year seller note with two years of standby repays its balance over ______ years.', answers:['3','three'],
  why:'Three. The term is the total life of the note, standby included, so it amortizes over whatever is left once standby ends.'},
 {id:'r-tax', type:'formula', node:'taxRate', lesson:'field-taxRate', format:'cloze',
  q:'In the model, tax is charged on EBITDA − D&A − ______.', answers:['interest','interest expense'],
  why:'Interest. It is deductible; principal is not — which is why a highly levered small business can look profitable on paper and still be cash-poor.'},
 {id:'r-hold', type:'concept', node:'holdYears', lesson:'field-holdYears', format:'cloze',
  q:'A longer hold gives the debt more time to ______, but discounts the exit proceeds harder.', answers:['amortize','amortise','pay down','paydown','be repaid','be paid down','repay'],
  why:'Amortize. IRR is sensitive to the hold period in both directions, so there is no free lunch in simply owning it longer.'},
 {id:'r-irr', type:'concept', node:'irr', lesson:'out-irr', format:'cloze',
  q:'You triple your money. IRR calls that excellent if it took ______ years and mediocre if it took twelve.', answers:['3','three'],
  why:'Three. IRR is the only common metric that combines how much with how long — which is exactly what MOIC leaves out.'},
 {id:'r-equity', type:'formula', node:'equity', lesson:'out-equity', format:'cloze',
  q:'Equity in = total uses − the bank loan − the ______ ______ (two words).', answers:['seller note','sellers note','seller financing','seller loan'],
  why:'The seller note. Equity is the residual: the cheque you write once everyone else has lent what they will. SBA rules require at least 10% of total project cost as a genuine injection.'},
 {id:'r-bridge', type:'definition', node:'bridge', lesson:'out-bridge', format:'cloze',
  q:'The value bridge splits exit proceeds three ways: earnings growth, multiple change, and debt ______.', answers:['paydown','pay down','repayment','reduction'],
  why:'Debt paydown — leverage working on the balance sheet, not the operation. If the bars are mostly multiple change and paydown, you have modelled a financing structure rather than a business.'}
];

/** Authored multiple-choice items are written with the answer first, which is
 *  easy to proofread and a giveaway to answer. Shuffle each one, stably, so the
 *  right option lands in a different slot per item but never moves between
 *  sessions. */
const AUTHORED_MIXED = AUTHORED.map((it) => {
  if (it.format !== 'mc') return it;
  const right = it.options[it.answer];
  const options = shuffleStable(it.options, it.id + 'opt');
  return { ...it, options, answer: options.indexOf(right) };
});

export const ITEMS = [].concat(criterionScenarioItems(), scorecardItems(), AUTHORED_MIXED);

export function itemsForLesson(id) { return ITEMS.filter((i) => i.lesson === id); }
export function itemsForTrack(track) {
  const ids = new Set(lessonsByTrack(track).map((l) => l.id));
  return ITEMS.filter((i) => ids.has(i.lesson));
}
