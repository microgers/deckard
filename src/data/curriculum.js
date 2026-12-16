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
   "Two honest caveats. IRR is a property of the cash flow equation, not a forecast of what you will do with the cash: your total **wealth** only compounds at that rate if every distribution is reinvested at it. And if money ever goes out again mid-hold, the equation can have two valid IRRs, or none."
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
   "Approximating a year's interest as opening balance × rate overstates it by about the interest on half a year's principal paydown, because the balance falls month by month. This model runs a true monthly schedule instead."
  ]},
 {id:'core-leverage', track:'core', title:'What leverage does to a return', short:'It amplifies both directions, and only one is in the model',
  body:[
   "Debt raises the return on equity when the business earns more than the debt costs, because a smaller cheque claims the same upside. That is the entire reason an SBA-financed acquisition can show a 60% IRR on a business growing 3% a year.",
   "The value bridge in the model makes this visible: it splits the value created (what you sell your stake for, minus the cheque you wrote) into earnings growth, multiple change, debt paydown, and fees at close. When most of it is debt paydown, what you have modelled is a financing structure rather than an operating improvement.",
   "The asymmetry is the part models hide. Leverage takes your equity before it touches the bank's. A 15%-equity deal is wiped out by a 15% fall in enterprise value — and the loan payment does not adjust.",
   "So a high modelled IRR is usually a statement about leverage rather than about skill. Read it beside MOIC and DSCR, and always run the downside case."
  ]},
 {id:'core-basrates', track:'core', title:'Base rates', short:'What actually happens to searchers',
  body:[
   "Stanford's search fund studies report a strong **aggregate** return for the asset class, but the distribution is brutal: a substantial share of completed acquisitions lose money outright.",
   "For funded search funds in those studies, median time to acquisition runs around 20 months, and a substantial minority never close at all. Self-funded SBA buyers are a different population, and those figures are not measured for them.",
   "Any model that assumes nothing goes wrong — including this one, unless you make it — is not a model of the asset class. It is a model of the good outcome.",
   "The practical discipline: before you believe a base case, run growth at −5%, push the exit multiple a full turn below entry, and add a year to the hold. If it still clears debt service, you have a deal. If it needs growth and expansion to work, you have a hope."
  ]}
];

/* ── Every UI node becomes a lesson, so nothing is left unexplained ───────── */
function criterionLessons() {
  const how = {
    id: 'dd-how', track: 'diamond', node: 'dd-how', title: 'How the Double Diamond works',
    short: 'Four pillars, four questions, one Go Forward answer',
    body: [
      'The Double Diamond looks at the four pillars a business depends on: **Customers, Competitors, Team and Suppliers**.',
      'Each pillar is asked the same four questions. **Concentration**: does it depend on just one? **Sustainability**: will it last? **Power**: who has the leverage? **Plan Z**: what is the fallback if the worst happens?',
      'That makes sixteen boxes. Score each from **0 to 10**, half points allowed, where 10 is the best case for you as the buyer.',
      'Each pillar adds up to a score out of 40, a percentage, and a letter grade: **A** at 90% or more, **B** at 80%, **C** at 70%, **D** at 60%, and **F** below that.',
      '**Total** is all sixteen boxes added together, divided by 160. **Lowest** is the weakest pillar\'s percentage.',
      '**Go Forward is YES only when Total is at least 80% and Lowest is at least 60%.** One failing pillar stops the deal even when the average looks strong, because a business can be sunk by its weakest side.'
    ]
  };
  const rows = ROWS.map((r) => ({
    id: 'row-' + r.k, track: 'diamond', node: 'row-' + r.k, title: r.n,
    short: 'One of the four questions asked of every pillar',
    body: [
      '**' + r.n + '.** ' + r.d,
      'The same question is asked four times, once for each pillar: ' + GROUPS.map((g) => g.n.toLowerCase()).join(', ') + '.'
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

const AUTHORED = [
 /* ── core finance ─────────────────────────────────────────────────────── */
 {id:'a-sde1', type:'concept', node:'sde', lesson:'core-sde', format:'mc',
  q:'A business lists at 3.0× its $600,000 SDE, so $1,800,000. A general manager for the owner\'s role costs $150,000. What multiple of EBITDA are you actually paying?',
  options:['4.0×','3.0×','3.3×','2.4×'], answer:0,
  why:'Real EBITDA is $600k − $150k = $450k. $1,800,000 ÷ $450,000 = 4.0×. The listing price does not change — what changes is what you are getting for it. This is the most expensive arithmetic error at Main Street size.'},
 {id:'a-sde2', type:'definition', node:'sde', lesson:'core-sde', format:'mc',
  q:'SDE stands for seller\'s discretionary ______.', options:['earnings', 'expenses', 'equity', 'estimate'], answer:0,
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
  options:['Your total wealth only compounds at 60% if every distribution is reinvested at 60%','It is mathematically impossible','It means the business grows 60% a year','It guarantees the lender is repaid'], answer:0,
  why:'IRR is a property of the cash flow equation, not a forecast of what you will do with the cash. A high figure is usually telling you about leverage rather than about skill — which is why you read it beside MOIC and the value bridge.'},
 {id:'a-dscr1', type:'formula', node:'dscr', lesson:'out-dscr', format:'mc',
  q:'DSCR = earnings ÷ ______ (what the loan costs each year)', options:['debt service', 'net income', 'the purchase price', 'owner salary'], answer:0,
  why:'Debt service — interest plus principal. Under SBA\'s SOP 50 10 8.1 (effective October 1, 2026), most change-of-ownership loans need at least 1.25×, measured on historical earnings, not projections; below 1.0× the business cannot pay its own loan out of its own earnings.'},
 {id:'a-dscr2', type:'concept', node:'dscr', lesson:'out-dscr', format:'mc',
  q:'A deal shows DSCR of 1.10×. What does that mean in practice?',
  options:['Earnings cover the loan but with almost no margin, and most SBA lenders would decline','The loan cannot be repaid at all','The lender is fully protected','The business is 10% more profitable than last year'], answer:0,
  why:'1.10× means earnings exceed debt service by 10% — real but thin. Under SBA\'s SOP 50 10 8.1 (effective October 1, 2026), most change-of-ownership loans need at least 1.25×, measured on historical earnings, not projections. Below 1.0× the business genuinely cannot pay its own loan. And note DSCR here is struck after a market salary for the owner\'s job, before any distributions to you.'},
 {id:'a-interest', type:'concept', node:'taxRate', lesson:'core-amort', format:'mc',
  q:'Why does a levered small business often report a profit and still have no cash?',
  options:['Principal repayment is not deductible and never appears on the income statement','Interest is not deductible','Depreciation consumes cash','Revenue is recognised late'], answer:0,
  why:'Interest is deductible and shows up as an expense. Principal is neither — it leaves the bank account without ever reducing taxable income. So you pay tax on a profit you did not keep.'},
 {id:'a-moic', type:'definition', node:'moic', lesson:'out-moic', format:'mc',
  q:'MOIC stands for…',
  options:['Multiple on invested capital','Margin on invested cash','Multiple of internal capital','Measure of implied coverage'], answer:0,
  why:'Total cash back ÷ cash in. It ignores time entirely, which is precisely the dimension IRR over-weights.'},
 {id:'a-lever', type:'concept', node:'bridge', lesson:'core-leverage', format:'mc',
  q:'The value bridge shows 71% of the value created came from debt paydown. What does that tell you?',
  options:['The return is mostly a financing structure, and leverage takes your equity first in a bad year','The business grew 71%','The lender earned most of the return','The exit multiple expanded'], answer:0,
  why:'Debt paydown means the business repaid the loan from its own cash flow — the balance sheet, not the operation. It works, right up until a bad year, when the same leverage takes your equity before it touches the bank\'s.'},
 {id:'a-baserate', type:'concept', node:'basrates', lesson:'core-basrates', format:'mc',
  q:'In Stanford\'s studies of funded search funds, roughly how long does the median search take before an acquisition closes?',
  options:['About 20 months','About 3 months','About 5 years','It closes within weeks for most searchers'], answer:0,
  why:'Stanford\'s studies of funded search funds put median time to acquisition at roughly 20 months, and a substantial minority of searches never close at all. Self-funded SBA buyers are not in that data, so treat it as a rough guide, not a forecast. This is why staying power is one of the four capacities in the Operator Assessment.'},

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
 {id:'a-sbacap', type:'definition', node:'sbaPct', lesson:'field-sbaPct', format:'mc',
  q:'The maximum SBA 7(a) loan size is $______ million.', options:['5', '2', '10', '25'], answer:0,
  why:'$5,000,000. Above that you need a second lender or a larger equity cheque — which is a real ceiling on how big a business a single SBA-financed buyer can acquire.'},
 {id:'a-sbaterm', type:'definition', node:'sbaTerm', lesson:'field-sbaTerm', format:'mc',
  q:'What is the maximum amortization for an SBA loan against business goodwill?',
  options:['10 years','25 years','7 years','15 years'], answer:0,
  why:'Ten years for the business; real estate can carry a longer, blended term. A ten-year SBA loan also carries no prepayment penalty.'},
 {id:'a-sbarate', type:'definition', node:'sbaRate', lesson:'field-sbaRate', format:'mc',
  q:'SBA 7(a) variable rates on loans over $350,000 are capped at…',
  options:['Prime + 3.00%','Prime + 6.00%','a flat 9.75%','Prime + 1.00%'], answer:0,
  why:'Prime + 3.00%. The rate typically adjusts quarterly, though the lender sets the schedule. Acquisition paper typically prices at Prime + 2.50–3.00%. The model holds it fixed, which understates your real risk — run it a point higher as a stress case.'},
 {id:'a-197', type:'definition', node:'da', lesson:'field-da', format:'mc',
  q:'In an asset purchase, goodwill amortizes over ______ years under IRC §197.', options:['15', '5', '7', '30'], answer:0,
  why:'Fifteen years. On an all-goodwill deal that is roughly the purchase price ÷ 15 of deduction every year, which saves that amount × your tax rate in tax — a real and frequently forgotten benefit of structuring as an asset purchase.'},

 /* ── model behaviour ──────────────────────────────────────────────────── */
 {id:'a-exit1', type:'concept', node:'exitMultiple', lesson:'field-exitMultiple', format:'mc',
  q:'What is the honest default for the exit multiple?',
  options:['Equal to the entry multiple','Half a turn above entry','Whatever the broker quotes','The highest comparable transaction'], answer:0,
  why:'Any expansion you assume is a bet on the future buyer pool rather than on anything you did. Setting exit equal to entry keeps the return attributable to growth and debt paydown, which are the parts you control.'},
 {id:'a-exit2', type:'concept', node:'sens', lesson:'out-sens', format:'mc',
  q:'With the model\'s default deal, which moves IRR the most?',
  options:['Half a turn on the exit multiple','One point of annual earnings growth','One point on the bank loan rate','One point on the seller note rate'], answer:0,
  why:'On the default deal, half a turn on the exit multiple moves IRR about 4 points; a point of annual growth for the whole hold moves it about 3; a point on the bank rate under 2; a point on the seller note well under 1. The exit multiple is a big lever you have little control over, which is why it is the riskiest line in the model and the reason for the sensitivity grid.'},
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
 /* ── Double Diamond: score the situation ─────────────────────────────── */
 {id:'dd-cust_conc', type:'criterion', node:'dd-cust_conc', lesson:'cell-cust_conc', format:'mc',
  q:'A landscaping company bills $2.1M a year, and one property manager accounts for $780k of it.\n\nWhich box does this affect, and how would you score it?',
  options:['Customers · Concentration · low score', 'Customers · Concentration · high score', 'Customers · Plan Z · high score', 'Suppliers · Concentration · low score'], answer:0,
  why:'More than a third of revenue from one customer means revenue is stuck in a few hands, so Customers · Concentration scores low.'},
 {id:'dd-cust_sust', type:'criterion', node:'dd-cust_sust', lesson:'cell-cust_sust', format:'mc',
  q:'A pest-control company has 1,150 of its 1,400 homes on quarterly plans that renew automatically and bill a card on file.\n\nWhich box does this affect, and how would you score it?',
  options:['Customers · Sustainability · high score', 'Customers · Sustainability · low score', 'Customers · Concentration · low score', 'Team · Sustainability · high score'], answer:0,
  why:'Plans that renew on their own keep customers buying year after year, so Customers · Sustainability scores high.'},
 {id:'dd-cust_power', type:'criterion', node:'dd-cust_power', lesson:'cell-cust_power', format:'mc',
  q:'A bakery raises prices for every customer each January and has not lost an account over it in three years.\n\nWhich box does this affect, and how would you score it?',
  options:['Customers · Power · high score', 'Customers · Power · low score', 'Suppliers · Power · high score', 'Competitors · Concentration · high score'], answer:0,
  why:'Customers accept price increases and stay, so you hold the leverage: Customers · Power scores high.'},
 {id:'dd-cust_planz', type:'criterion', node:'dd-cust_planz', lesson:'cell-cust_planz', format:'mc',
  q:'A cleaning company turns away twenty inbound requests a month and keeps a waiting list of offices that want service.\n\nWhich box does this affect, and how would you score it?',
  options:['Customers · Plan Z · high score', 'Customers · Plan Z · low score', 'Team · Plan Z · high score', 'Competitors · Power · low score'], answer:0,
  why:'If big customers left, the waiting list could replace them fast. That is a strong fallback, so Customers · Plan Z scores high.'},
 {id:'dd-comp_conc', type:'criterion', node:'dd-comp_conc', lesson:'cell-comp_conc', format:'mc',
  q:'In its metro area a septic company competes with about forty owner-operators, none with more than five trucks.\n\nWhich box does this affect, and how would you score it?',
  options:['Competitors · Concentration · high score', 'Competitors · Concentration · low score', 'Customers · Concentration · low score', 'Team · Concentration · high score'], answer:0,
  why:'Competition spread across many small players, with no giant, means Competitors · Concentration scores high.'},
 {id:'dd-comp_sust', type:'criterion', node:'dd-comp_sust', lesson:'cell-comp_sust', format:'mc',
  q:'A medical-waste hauler holds one of only four state permits issued in its region.\n\nWhich box does this affect, and how would you score it?',
  options:['Competitors · Sustainability · high score', 'Competitors · Sustainability · low score', 'Suppliers · Sustainability · low score', 'Customers · Power · low score'], answer:0,
  why:'A permit that is hard to get keeps competitors at bay for years, so Competitors · Sustainability scores high.'},
 {id:'dd-comp_power', type:'criterion', node:'dd-comp_power', lesson:'cell-comp_power', format:'mc',
  q:'A competitor priced 8% lower for one quarter, and the business lost a third of its accounts.\n\nWhich box does this affect, and how would you score it?',
  options:['Competitors · Power · low score', 'Competitors · Power · high score', 'Suppliers · Power · low score', 'Team · Sustainability · low score'], answer:0,
  why:'Customers left over a small price cut, so competitors hold the leverage: Competitors · Power scores low.'},
 {id:'dd-comp_planz', type:'criterion', node:'dd-comp_planz', lesson:'cell-comp_planz', format:'mc',
  q:'A national chain is opening nearby, and the business has already moved its top sixty accounts onto three-year agreements.\n\nWhich box does this affect, and how would you score it?',
  options:['Competitors · Plan Z · high score', 'Competitors · Plan Z · low score', 'Suppliers · Plan Z · high score', 'Team · Concentration · low score'], answer:0,
  why:'The best customers are locked in before the new competitor arrives. That is a ready fallback, so Competitors · Plan Z scores high.'},
 {id:'dd-team_conc', type:'criterion', node:'dd-team_conc', lesson:'cell-team_conc', format:'mc',
  q:'The owner personally prices every bid over $15k from judgment he has never written down.\n\nWhich box does this affect, and how would you score it?',
  options:['Team · Concentration · low score', 'Team · Concentration · high score', 'Customers · Concentration · low score', 'Suppliers · Power · low score'], answer:0,
  why:'Key know-how lives in one person, which is key person risk, so Team · Concentration scores low.'},
 {id:'dd-team_sust', type:'criterion', node:'dd-team_sust', lesson:'cell-team_sust', format:'mc',
  q:'The foreman of eleven years has signed a two-year retention bonus that starts at closing.\n\nWhich box does this affect, and how would you score it?',
  options:['Team · Sustainability · high score', 'Team · Sustainability · low score', 'Customers · Sustainability · high score', 'Competitors · Plan Z · low score'], answer:0,
  why:'A long-tenured key person with a reason to stay after the sale makes the team durable, so Team · Sustainability scores high.'},
 {id:'dd-team_power', type:'criterion', node:'dd-team_power', lesson:'cell-team_power', format:'mc',
  q:'The lead salesperson has no agreement in place, and the three largest accounts call her cell directly.\n\nWhich box does this affect, and how would you score it?',
  options:['Team · Power · low score', 'Team · Power · high score', 'Suppliers · Power · low score', 'Competitors · Concentration · high score'], answer:0,
  why:'She could walk out with the biggest customers, so she holds the leverage: Team · Power scores low.'},
 {id:'dd-team_planz', type:'criterion', node:'dd-team_planz', lesson:'cell-team_planz', format:'mc',
  q:'Every route has two drivers trained on it, and the office manager’s tasks are written down step by step.\n\nWhich box does this affect, and how would you score it?',
  options:['Team · Plan Z · high score', 'Team · Plan Z · low score', 'Customers · Plan Z · high score', 'Suppliers · Concentration · low score'], answer:0,
  why:'If someone quit, a trained backup or written steps could cover the work next morning, so Team · Plan Z scores high.'},
 {id:'dd-supp_conc', type:'criterion', node:'dd-supp_conc', lesson:'cell-supp_conc', format:'mc',
  q:'The business buys one patented chemical from a single manufacturer, and there is no licensed alternative.\n\nWhich box does this affect, and how would you score it?',
  options:['Suppliers · Concentration · low score', 'Suppliers · Concentration · high score', 'Customers · Concentration · low score', 'Team · Power · low score'], answer:0,
  why:'Depending on a single source with no alternative is a single point of failure, so Suppliers · Concentration scores low.'},
 {id:'dd-supp_sust', type:'criterion', node:'dd-supp_sust', lesson:'cell-supp_sust', format:'mc',
  q:'Its main material has had three shortages in two years, each one doubling the price for months.\n\nWhich box does this affect, and how would you score it?',
  options:['Suppliers · Sustainability · low score', 'Suppliers · Sustainability · high score', 'Competitors · Sustainability · low score', 'Customers · Power · high score'], answer:0,
  why:'Supply that keeps running short or spiking in price will not hold up over time, so Suppliers · Sustainability scores low.'},
 {id:'dd-supp_power', type:'criterion', node:'dd-supp_power', lesson:'cell-supp_power', format:'mc',
  q:'The business is its distributor’s largest account in the state and renegotiates pricing every year.\n\nWhich box does this affect, and how would you score it?',
  options:['Suppliers · Power · high score', 'Suppliers · Power · low score', 'Customers · Power · low score', 'Team · Plan Z · high score'], answer:0,
  why:'The supplier needs this account, so the business holds the leverage: Suppliers · Power scores high.'},
 {id:'dd-supp_planz', type:'criterion', node:'dd-supp_planz', lesson:'cell-supp_planz', format:'mc',
  q:'A second supplier is already approved and gets ten percent of orders so the account stays active.\n\nWhich box does this affect, and how would you score it?',
  options:['Suppliers · Plan Z · high score', 'Suppliers · Plan Z · low score', 'Team · Plan Z · high score', 'Competitors · Power · low score'], answer:0,
  why:'If the main supplier cut you off, the backup is already set up, so Suppliers · Plan Z scores high.'},
 /* ── Double Diamond: the big picture ─────────────────────────────────── */
 {id:'dd-what', type:'concept', node:'dd-what', lesson:'dd-how', format:'mc',
  q:'How is the Double Diamond different from the Industry Scorecard?',
  options:['It is the deeper grade of one target, looking for the pillar that could break the deal', 'It is the quick filter you use to compare industries', 'It replaces the deal model and sets the price', 'It only scores the industry, not the business'], answer:0,
  why:'The scorecard is the quick, early filter. The Double Diamond is the deeper evaluation of a target you are serious about, pillar by pillar.'},
 {id:'dd-go', type:'concept', node:'dd-go', lesson:'dd-how', format:'mc',
  q:'When is Go Forward YES?',
  options:['When the Total is 80%+ and the lowest pillar is 60%+', 'When the Total is 80%+, whatever the pillars score', 'When the lowest pillar is 60%+, whatever the Total', 'When the Total is 60%+ and no pillar gets an F'], answer:0,
  why:'Both tests must pass: Total at least 80% and the Lowest pillar at least 60%. One weak pillar can sink a deal even when the average looks strong.'},
 {id:'a-go-case', type:'concept', node:'a-go-case', lesson:'dd-how', format:'mc',
  q:'Customers 95%, Competitors 90%, Team 90%, Suppliers 55%. The Total is 82.5%. Go Forward?',
  options:['NO: Suppliers is below 60%', 'YES: the Total is above 80%', 'YES: three of four pillars are A grades', 'NO: the Total has to be above 90%'], answer:0,
  why:'The Total clears 80%, but the Lowest pillar, Suppliers at 55%, is under 60%. So the answer is NO until that pillar is fixed or explained.'},
 {id:'dd-conc', type:'concept', node:'dd-conc', lesson:'row-conc', format:'mc',
  q:'In the Double Diamond, what earns a high Concentration score?',
  options:['The pillar is spread out: no single customer, person or supplier it depends on', 'The business focuses on one strong partner', 'Most revenue comes from your best customers', 'One or two giants lead the market'], answer:0,
  why:'More spread means safer, and a higher score. Concentration is the risk of depending on one customer, one person or one supplier.'},
 {id:'dd-sust', type:'concept', node:'dd-sust', lesson:'row-sust', format:'mc',
  q:'Sustainability asks whether a pillar will hold up over time. Which fact supports a high Team · Sustainability score?',
  options:['Key employees average nine years at the company and have retention bonuses', 'The work is spread across twelve people', 'Employees cannot take customers with them', 'Every role has a trained backup'], answer:0,
  why:'Sustainability is about lasting: a long-tenured team with reasons to stay after the sale. The other facts answer Concentration, Power and Plan Z.'},
 {id:'dd-power', type:'concept', node:'dd-power', lesson:'row-power', format:'mc',
  q:'When do you hold the Power over a supplier?',
  options:['When you are an important account to a supplier that has real competitors', 'When the supplier is the only one that makes what you need', 'When the supplier sets prices once a year', 'When you buy from the supplier every week'], answer:0,
  why:'Power goes to the side that needs the other less. Being a meaningful customer to a supplier with competitors lets you negotiate.'},
 {id:'dd-planz', type:'concept', node:'dd-planz', lesson:'row-planz', format:'mc',
  q:'Why does the Double Diamond score Plan Z for every pillar?',
  options:['Diligence can turn up a bad surprise, so you need a fallback ready for each pillar', 'To estimate what you could sell the business for', 'To decide how big the bank loan can be', 'To grade whether the seller is honest'], answer:0,
  why:'Plan Z is your worst-case fallback. Diligence can force you to rethink a deal, so you plan for it, and a strong Plan Z is part of your downside protection.'},
 /* ── Industry Scorecard: score the situation ───────────────────────────── */
 {id:'cs-custconc', type:'criterion', node:'card-custconc-s', lesson:'card-custconc', format:'mc',
  q:'A landscaping company does 45% of its sales with one property manager.\n\nWhich check does this affect, and how would you score it?',
  options:['Customer Concentration · low score', 'Recurring Revenue · low score', 'Supplier Power · low score', 'Customer Concentration · high score'], answer:0,
  why:'45% from one customer is high concentration, which is bad for you, so it scores low. Lose that one customer and almost half the business goes with them.'},
 {id:'cs-growth', type:'criterion', node:'card-growth-s', lesson:'card-growth', format:'mc',
  q:'Forecasts say industry sales will shrink about 3% a year over the next decade, well behind the economy.\n\nWhich check does this affect, and how would you score it?',
  options:['Industry Growth · low score', '5% Earnings Growth Prospects · low score', 'Threat of Disruption · high score', 'Industry Growth · high score'], answer:0,
  why:'A shrinking industry scores low on Industry Growth. You would be fighting the tide just to stand still.'},
 {id:'cs-team', type:'criterion', node:'card-team-s', lesson:'card-team', format:'mc',
  q:'The owner does every estimate, schedules every job, and is the only person customers ever call.\n\nWhich check does this affect, and how would you score it?',
  options:['Team · low score', 'Skill Set Alignment · low score', 'Customer Concentration · low score', 'Franchiseable · high score'], answer:0,
  why:'If it is just the owner, Team scores low. When the owner leaves, so does everything they did.'},
 {id:'cs-skill', type:'criterion', node:'card-skill-s', lesson:'card-skill', format:'mc',
  q:'The business does custom machining. Your whole career has been in sales, and you have never run a shop or managed machinists.\n\nWhich check does this affect, and how would you score it?',
  options:['Skill Set Alignment · low score', 'Team · low score', 'Barriers to Entry · low score', 'Skill Set Alignment · high score'], answer:0,
  why:'The business needs skills you do not have, so Skill Set Alignment scores low. You would depend on others from day one.'},
 {id:'cs-supplier', type:'criterion', node:'card-supplier-s', lesson:'card-supplier', format:'mc',
  q:'Every part comes from one manufacturer that raises prices 12% a year, and nobody else makes them.\n\nWhich check does this affect, and how would you score it?',
  options:['Supplier Power · low score', 'Supplier Power · high score', 'CapEx · low score', 'Barriers to Entry · high score'], answer:0,
  why:'One supplier you cannot replace holds the power, which is bad for you, so Supplier Power scores low.'},
 {id:'cs-compete', type:'criterion', node:'card-compete-s', lesson:'card-compete', format:'mc',
  q:'Eleven other companies offer the same service in town, and they undercut each other on every bid.\n\nWhich check does this affect, and how would you score it?',
  options:['Competitive Landscape · low score', 'Industry Fragmentation · high score', 'Competitive Landscape · high score', 'Industry Growth · low score'], answer:0,
  why:'A crowded market where rivals fight on every price is intense competition, so Competitive Landscape scores low.'},
 {id:'cs-disrupt', type:'criterion', node:'card-disrupt-s', lesson:'card-disrupt', format:'mc',
  q:'A new app lets customers do the job themselves for free, and its users double every year.\n\nWhich check does this affect, and how would you score it?',
  options:['Threat of Disruption · low score', 'Industry Growth · high score', 'Threat of Disruption · high score', '5% Earnings Growth Prospects · high score'], answer:0,
  why:'Technology that could replace the service soon means a big threat, so Threat of Disruption scores low.'},
 {id:'cs-earnings', type:'criterion', node:'card-earnings-s', lesson:'card-earnings', format:'mc',
  q:'The business has never raised its prices, has no website, and turns away weekend work.\n\nWhich check does this affect, and how would you score it?',
  options:['5% Earnings Growth Prospects · high score', '5% Earnings Growth Prospects · low score', 'Industry Growth · low score', 'Competitive Landscape · low score'], answer:0,
  why:'Easy, obvious ways to grow (raise prices, get found online, take the weekend jobs) make 5% Earnings Growth Prospects score high.'},
 {id:'cs-integrity', type:'criterion', node:'card-integrity-s', lesson:'card-integrity', format:'mc',
  q:'The seller explains a sales dip differently each time you ask, and the tax returns do not match the listing.\n\nWhich check does this affect, and how would you score it?',
  options:['Seller Integrity · low score', 'Seller Financing · low score', 'Seller Integrity · high score', 'Industry Growth · low score'], answer:0,
  why:'A story that keeps changing and numbers that do not match are warning signs, so Seller Integrity scores low.'},
 {id:'cs-sellerfin', type:'criterion', node:'card-sellerfin-s', lesson:'card-sellerfin', format:'mc',
  q:'The seller offers to lend you 15% of the price, paid back over five years.\n\nWhich check does this affect, and how would you score it?',
  options:['Seller Financing · high score', 'Seller Financing · low score', 'Seller Integrity · low score', 'Seller Integrity · high score'], answer:0,
  why:'A seller who will finance part of the price scores high. It lowers your cash at close and keeps the seller invested in your success.'},
 {id:'cs-fragment', type:'criterion', node:'card-fragment-s', lesson:'card-fragment', format:'mc',
  q:'About 9,000 small independent companies do this across the country, and none has more than 1% of the market.\n\nWhich check does this affect, and how would you score it?',
  options:['Industry Fragmentation · high score', 'Industry Fragmentation · low score', 'Competitive Landscape · low score', 'Barriers to Entry · high score'], answer:0,
  why:'Thousands of small independents means a fragmented industry, which scores high: lots of businesses to buy, and no giant to crush you.'},
 {id:'cs-franchise', type:'criterion', node:'card-franchise-s', lesson:'card-franchise', format:'mc',
  q:'The bakery is famous for the owner\'s own recipes and personality, and none of it is written down.\n\nWhich check does this affect, and how would you score it?',
  options:['Franchiseable · low score', 'Franchiseable · high score', 'Skill Set Alignment · high score', 'Barriers to Entry · high score'], answer:0,
  why:'If it only works because of this owner in this place, it is not a repeatable system, so Franchiseable scores low.'},
 {id:'cs-recurring', type:'criterion', node:'card-recurring-s', lesson:'card-recurring', format:'mc',
  q:'Customers pay for a monthly service plan that renews automatically until they cancel.\n\nWhich check does this affect, and how would you score it?',
  options:['Recurring Revenue · high score', 'Recurring Revenue · low score', 'Customer Concentration · low score', '5% Earnings Growth Prospects · high score'], answer:0,
  why:'Billing that repeats until the customer cancels is recurring revenue, which scores high. Each month starts with money already coming in.'},
 {id:'cs-permit', type:'criterion', node:'card-permit-s', lesson:'card-permit', format:'mc',
  q:'To operate, the owner must hold three state licenses that take two years of supervised work to earn, each renewed yearly with inspections.\n\nWhich check does this affect, and how would you score it?',
  options:['Permitting/License · low score', 'Permitting/License · high score', 'Barriers to Entry · low score', 'Skill Set Alignment · high score'], answer:0,
  why:'Licenses that are slow, costly and hard to keep are a heavy burden for you, so Permitting/License scores low. (The same licenses keep newcomers out, which helps Barriers to Entry.)'},
 {id:'cs-barriers', type:'criterion', node:'card-barriers-s', lesson:'card-barriers', format:'mc',
  q:'Anyone with a pickup truck and a $200 tool kit could start competing next week.\n\nWhich check does this affect, and how would you score it?',
  options:['Barriers to Entry · low score', 'Barriers to Entry · high score', 'Industry Fragmentation · low score', 'Competitive Landscape · high score'], answer:0,
  why:'If anyone can start tomorrow, there is no barrier to entry, so it scores low. New competitors can show up at any time.'},
 {id:'cs-capex', type:'criterion', node:'card-capex-s', lesson:'card-capex', format:'mc',
  q:'The trucks and machines wear out fast, and the business spends about 20% of revenue every year replacing them.\n\nWhich check does this affect, and how would you score it?',
  options:['CapEx · low score', 'CapEx · high score', 'Supplier Power · low score', 'Threat of Disruption · low score'], answer:0,
  why:'Heavy, constant spending on equipment eats the cash you would otherwise keep, so CapEx scores low.'},
 /* ── Industry Scorecard: the big picture ───────────────────────────────── */
 {id:'cb-filter', type:'definition', node:'card-filter', lesson:'card-how', format:'mc',
  q:'The Industry Scorecard is a ______, not a final answer: it tells you whether a business deserves more of your time.', options:['quick filter', 'full valuation', 'legal review', 'loan application'], answer:0,
  why:'A filter. It is quick and early. A good score earns the business a closer look, not a yes.'},
 {id:'cb-when', type:'concept', node:'card-when', lesson:'card-how', format:'mc',
  q:'When do you use the Industry Scorecard?',
  options:['Early: to compare industries and size up targets before going deep','After the LOI is signed','During full due diligence','On closing day'], answer:0,
  why:'Early. Searchers use it to compare industries and size up targets before going deep, so weak options get dropped before real time and money go in.'},
 /* ── typed recall for lessons that had no item of their own ───────────── */
 {id:'r-control', type:'concept', node:'control', lesson:'op-control', format:'mc',
  q:'There is no version of an SBA-financed acquisition where you hold the upside and someone else carries the ______.', options:['downside', 'payroll', 'taxes', 'inventory'], answer:0,
  why:'The downside. Anyone owning 20% or more personally guarantees the loan, and the lender expects the buyer to run the business — so control appetite is about whether that accountability energizes or drains you.'},
 {id:'r-operator', type:'concept', node:'operator', lesson:'op-operator', format:'mc',
  q:'Operator temperament is the willingness to run something that already ______, rather than invent something new.', options:['exists', 'is failing', 'belongs to a franchise', 'has no customers'], answer:0,
  why:'Exists. Buying a business means inheriting customers, staff and habits, and most days you serve them rather than change them. It is the capacity buyers most often discover, too late, that they lack.'},
 {id:'r-grit', type:'definition', node:'grit', lesson:'op-grit', format:'mc',
  q:'Staying power: in Stanford\'s studies of funded search funds, the median search takes roughly ______ months before an acquisition closes.', options:['20', '3', '6', '60'], answer:0,
  why:'About 20 months, per Stanford\'s studies of funded search funds (self-funded SBA buyers are not in that data) — and a substantial minority of searches never close at all. The work is long and gives almost no feedback for months at a time.'},
 {id:'r-earnings', type:'definition', node:'earnings', lesson:'field-earnings', format:'mc',
  q:'At Main Street size, the earnings figure a listing quotes is almost always ______, which includes one owner\'s pay and perks.', options:['SDE', 'EBITDA', 'EBIT', 'Net income'], answer:0,
  why:'SDE — seller\'s discretionary earnings. Everything downstream depends on knowing which figure you typed, which is why the model asks you to say whether it is SDE or EBITDA.'},
 {id:'r-ownercomp', type:'formula', node:'ownerComp', lesson:'field-ownerComp', format:'mc',
  q:'SDE − market-rate owner salary = real ______.', options:['EBITDA', 'revenue', 'free cash flow', 'SDE'], answer:0,
  why:'EBITDA. The salary is what it costs to pay a competent person to do the owner\'s job, and it is the difference between a business that looks like 3× earnings and one that is actually 4×.'},
 {id:'r-entry', type:'formula', node:'entryMultiple', lesson:'field-entryMultiple', format:'mc',
  q:'A business earning $1,200,000 of EBITDA bought at a 4.0× entry multiple costs $______ million.', options:['4.8', '1.2', '3.0', '5.2'], answer:0,
  why:'$1.2M × 4.0 = $4.8M. The entry multiple is what you pay per dollar of annual earnings, applied to whichever earnings figure you selected.'},
 {id:'r-closing', type:'concept', node:'closingCosts', lesson:'field-closingCosts', format:'mc',
  q:'Closing costs come out of your ______ on day one and never earn anything back.', options:['equity', 'bank loan', 'seller note', 'first-year profit'], answer:0,
  why:'Your equity. Legal fees, the quality-of-earnings engagement, lender fees and search costs lower your return without buying you any of the business.'},
 {id:'r-sellerpct', type:'definition', node:'sellerPct', lesson:'field-sellerPct', format:'mc',
  q:'A seller note can count toward your required SBA equity injection only if it is on full ______.', options:['standby', 'interest-only', 'amortization', 'default'], answer:0,
  why:'Full standby — nothing is paid on it while the bank loan is being repaid. The note is often cheaper than bank debt and keeps the seller interested in the business surviving the handover.'},
 {id:'r-sellerrate', type:'concept', node:'sellerRate', lesson:'field-sellerRate', format:'mc',
  q:'The rate on a seller note is often ______ the bank rate.', options:['below', 'above', 'equal to', 'double'], answer:0,
  why:'Below, often, because the seller\'s alternative is not lending the money at all. It varies by deal, so negotiate it rather than assume it.'},
 {id:'r-sellerterm', type:'formula', node:'sellerTerm', lesson:'field-sellerTerm', format:'mc',
  q:'A five-year seller note with two years of standby repays its balance over ______ years.', options:['3', '2', '5', '7'], answer:0,
  why:'Three. The term is the total life of the note, standby included, so it amortizes over whatever is left once standby ends.'},
 {id:'r-tax', type:'formula', node:'taxRate', lesson:'field-taxRate', format:'mc',
  q:'In the model, tax is charged on EBITDA − D&A − ______.', options:['interest', 'owner salary', 'capital spending', 'loan principal'], answer:0,
  why:'Interest. It is deductible; principal is not — which is why a highly levered small business can look profitable on paper and still be cash-poor.'},
 {id:'r-hold', type:'concept', node:'holdYears', lesson:'field-holdYears', format:'mc',
  q:'A longer hold gives the debt more time to ______, but discounts the exit proceeds harder.', options:['be paid down', 'pile up interest', 'be refinanced', 'come due'], answer:0,
  why:'Amortize. IRR is sensitive to the hold period in both directions, so there is no free lunch in simply owning it longer.'},
 {id:'r-irr', type:'concept', node:'irr', lesson:'out-irr', format:'mc',
  q:'You triple your money. IRR calls that excellent if it took ______ years and mediocre if it took twelve.', options:['3', '10', '12', '20'], answer:0,
  why:'Three. IRR is the only common metric that combines how much with how long — which is exactly what MOIC leaves out.'},
 {id:'r-equity', type:'formula', node:'equity', lesson:'out-equity', format:'mc',
  q:'Equity in = total uses − the bank loan − the ______.', options:['seller note', 'closing costs', 'working capital', 'exit value'], answer:0,
  why:'The seller note. Equity is the residual: the cheque you write once everyone else has lent what they will. SBA rules require an injection of at least 10% of total project cost, of which at least half must be cash.'},
 {id:'r-bridge', type:'definition', node:'bridge', lesson:'out-bridge', format:'mc',
  q:'The value bridge splits the value created (sale proceeds minus your cheque) into earnings growth, multiple change, fees at close, and debt ______.', options:['paydown', 'interest', 'taxes', 'refinancing'], answer:0,
  why:'Debt paydown — leverage working on the balance sheet, not the operation. If the bars are mostly debt paydown, you have modelled a financing structure; if mostly multiple change, a bet on the future buyer pool. Either way, not a better business.'}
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

export const ITEMS = AUTHORED_MIXED.slice();

export function itemsForLesson(id) { return ITEMS.filter((i) => i.lesson === id); }
export function itemsForTrack(track) {
  const ids = new Set(lessonsByTrack(track).map((l) => l.id));
  return ITEMS.filter((i) => ids.has(i.lesson));
}
