/**
 * The Double Diamond, as taught in class and laid out in the course spreadsheet.
 *
 * Four groups the business depends on — Customers, Competitors, Team, Suppliers —
 * each asked the same four questions: Concentration, Sustainability, Power and
 * Plan Z. Sixteen boxes, each scored 0 to 10 (halves allowed). 10 is always the
 * best case for the buyer.
 *
 * The arithmetic is the spreadsheet's, formula for formula:
 *   group score  = sum of its four boxes              (out of 40)
 *   percentage   = group score / 40
 *   grade        = A ≥ 90%, B ≥ 80%, C ≥ 70%, D ≥ 60%, otherwise F
 *   Total        = sum of all sixteen / 160
 *   Lowest       = the smallest group percentage
 *   Go Forward   = YES when Total ≥ 80% AND Lowest ≥ 60%
 *
 * The sheet names the boxes but does not define them. The question, the 0 and 10
 * descriptions, the teaching note and the practice scenario for each box are
 * written here.
 */
export const GO_TOTAL = 0.8;
export const GO_LOWEST = 0.6;
export const MAX_BOX = 10;

export const ROWS = [
  { k: 'conc',  n: 'Concentration',  d: 'How spread out is it? Depending on one is the risk.' },
  { k: 'sust',  n: 'Sustainability', d: 'Will it last for years, not months?' },
  { k: 'power', n: 'Power',          d: 'Who holds the leverage, you or them?' },
  { k: 'planz', n: 'Plan Z',         d: 'If the worst happens here, what is your fallback?' }
];

export const GROUPS = [
  { k: 'cust', n: 'Customers',   d: 'The people who pay the business.' },
  { k: 'comp', n: 'Competitors', d: 'Everyone else going after the same customers.' },
  { k: 'team', n: 'Team',        d: 'The people who do the work, including the owner.' },
  { k: 'supp', n: 'Suppliers',   d: 'Whoever the business has to buy from to operate.' }
];

const C = (g, r, q, lo, hi, teach, scenario) => ({ k: g + '_' + r, g, r, q, lo, hi, teach, scenario });

export const CELLS = [
  C('cust', 'conc', 'How spread out is revenue across customers?',
    'One customer is most of the revenue', 'No customer is more than a few percent',
    'If one customer is a big share of revenue, the business is one phone call away from trouble, and that call happens with a new owner the customer never chose. The more customers it takes to add up to the revenue, the safer the revenue is.',
    'A landscaping company bills $2.1M a year, and one property manager accounts for $780k of it.'),
  C('cust', 'sust', 'Will customers keep buying, year after year?',
    'Every job is won from scratch', 'Contracts or plans that renew on their own',
    'Revenue that comes back without being re-sold is what lets you plan, borrow and sleep. Look for contracts, service plans, routes and repeat behavior, and ask whether the need itself will still exist in ten years.',
    'A pest-control company has 1,150 of its 1,400 homes on quarterly plans that renew automatically and bill a card on file.'),
  C('cust', 'power', 'Can customers push your price down or leave easily?',
    'They set the price and can switch tomorrow', 'You can raise prices and they stay',
    'Customers have power when what you sell is easy to compare and easy to replace. You have power when switching is a hassle, the service matters to them, and no single customer is big enough to dictate terms.',
    'A bakery passes a price increase to every customer each January and has not lost an account over it in three years.'),
  C('cust', 'planz', 'If your biggest customers left, how would you replace them?',
    'No idea where new revenue would come from', 'A proven way to win new customers fast',
    'Plan Z is the answer to the worst case. For customers it means a working way to find new ones: a sales process, a waiting list, steady inbound demand. If the plan is hope, score it low.',
    'A cleaning company gets twenty inbound requests a month it has to turn away, and keeps a waiting list of offices that want service.'),

  C('comp', 'conc', 'Is the competition many small players, or a few giants?',
    'One or two giants own the market', 'Many small local players, none dominant',
    'A fragmented market of small operators leaves room for a well-run business to win. A market owned by one or two large companies means they set the prices and you live on what they leave.',
    'In its metro area a septic company competes with about forty owner-operators, none with more than five trucks.'),
  C('comp', 'sust', 'Can the business keep its edge against competitors over time?',
    'Anyone could copy it next month', 'Licenses, reputation or routes that take years to match',
    'An edge lasts when it is hard to copy: a license that is slow to get, a reputation built over decades, routes dense enough that a newcomer loses money serving them.',
    'A medical-waste hauler holds one of only four state permits issued in its region.'),
  C('comp', 'power', 'Can competitors take your customers with a price cut?',
    'You must match every price cut or lose the work', 'Customers choose you for reasons other than price',
    'Competitors hold power over you when customers shop on price alone. You hold it when customers stay for service, speed, trust or convenience even when someone else is cheaper.',
    'A competitor priced 8% lower for a quarter and the business lost a third of its accounts.'),
  C('comp', 'planz', 'If a strong competitor moved in, what would you do?',
    'Nothing would stop them taking the market', 'A clear response and customers already locked in',
    'Assume a well-funded competitor opens across the street. Plan Z is what protects you: contracts already signed, a niche they will not bother with, or a service they cannot match.',
    'A national chain is opening nearby; the business has already moved its top sixty accounts onto three-year agreements.'),

  C('team', 'conc', 'Does the business depend on one or two people?',
    'It all lives in the owner’s head', 'Know-how and relationships spread across the team',
    'If one person holds the pricing, the key relationships or the license, the business leaves when they do. This includes the seller. Score how many people would have to leave before the work stopped.',
    'The owner personally prices every bid over $15k from judgment he has never written down.'),
  C('team', 'sust', 'Will the team stay after the sale?',
    'Key people plan to leave with the owner', 'Long-tenured team with reasons to stay',
    'You are buying the people who do the work. Ask how long they have been there, whether they know about the sale, and what would keep them: pay, a retention bonus, a future.',
    'The foreman of eleven years has signed a two-year retention bonus that starts at closing.'),
  C('team', 'power', 'Could a key employee hold the business hostage?',
    'One person could walk out with the customers', 'Roles are replaceable and agreements are in place',
    'An employee has power over you when they are the only one who can do something, or when customers follow them. Cross-training, documentation and non-solicit agreements shift that power back.',
    'The lead salesperson has no agreement in place and the three largest accounts call her cell directly.'),
  C('team', 'planz', 'If a key person quit, how would the work get done?',
    'Work stops until someone is hired', 'A trained backup for every key role',
    'Someone important will quit eventually. Plan Z is whether a trained backup, written procedures, or you yourself could cover the role the next morning.',
    'Every route has two drivers trained on it, and the office manager’s tasks are written down step by step.'),

  C('supp', 'conc', 'How many suppliers could you buy from?',
    'One supplier and no alternative', 'Many interchangeable suppliers',
    'A single source is a single point of failure. If the business can buy the same thing from several places, no one supplier can stop it from operating.',
    'The business buys one patented chemical from a single manufacturer that has no licensed alternative.'),
  C('supp', 'sust', 'Will supply stay available and affordable?',
    'Shortages or price spikes are already common', 'Stable supply and stable prices for years',
    'Look at the history: have inputs been short, late or suddenly expensive? A business that depends on something scarce or volatile inherits that risk no matter how well it is run.',
    'Its main material has had three shortages in two years, each one doubling the price for months.'),
  C('supp', 'power', 'Can suppliers raise prices or change terms on you?',
    'They dictate price and terms', 'You negotiate, and they need your business',
    'Suppliers have power when you need them more than they need you. Being a meaningful customer to a supplier with real competitors is what lets you negotiate.',
    'The business is its distributor’s largest account in the state and renegotiates pricing every year.'),
  C('supp', 'planz', 'If your main supplier cut you off, how fast could you replace them?',
    'No replacement exists', 'A second supplier is already set up',
    'Plan Z for suppliers is a second source you have already tested. Finding one in the middle of a crisis takes far longer than customers will wait.',
    'A second supplier is already approved and receives ten percent of orders so the account stays active.')
];

/* The scoring pop-up on the Double Diamond page: one plain "how" question per
   box, and what a 0 and a 10 look like. Deckard's wording, kept simple; the
   course keeps its own q / lo / hi above. */
const ASK = {
  cust_conc: ['How spread out is revenue across customers?', 'Losing one customer would sink the business', 'Losing any one customer would barely be noticed'],
  cust_sust: ['How likely are customers to keep buying year after year?', 'Every sale has to be won again', 'Customers keep coming back on their own'],
  cust_power: ['How much say do customers have over your prices?', 'Customers set the price', 'You set the price'],
  cust_planz: ['How well could you recover if your biggest customers left?', 'The business would not survive', 'You could replace them quickly'],
  comp_conc: ['How spread out is the competition?', 'One or two giants control the market', 'Many small rivals, none of them dominant'],
  comp_sust: ['How well can the business hold its edge over competitors?', 'Anyone could copy it next month', 'Rivals would need years to catch up'],
  comp_power: ['How much pressure do competitors put on the business?', 'Rivals set the terms', 'Rivals barely affect it'],
  comp_planz: ['How well could you respond if a strong competitor moved in?', 'You would have no answer', 'You have a clear plan to hold your ground'],
  team_conc: ['How spread out is the know-how across the team?', 'It all lives in one person', 'It is shared across the whole team'],
  team_sust: ['How likely is the team to stay after the sale?', 'Key people plan to leave', 'The team plans to stay'],
  team_power: ['How much leverage does any one employee have?', 'One person could hold the business hostage', 'No one person could'],
  team_planz: ['How well could you cover if a key person left?', 'Work would stop', 'Someone could step in right away'],
  supp_conc: ['How spread out are the suppliers?', 'One supplier provides everything', 'Many suppliers to choose from'],
  supp_sust: ['How reliable will the suppliers be over the long run?', 'Supply could dry up', 'Supply will stay steady for years'],
  supp_power: ['How much say do suppliers have over your costs?', 'Suppliers set your costs', 'You negotiate your costs'],
  supp_planz: ['How well could you recover if a key supplier failed?', 'The business would stop', 'You could switch with barely a pause'],
};
// Only the question is used. The 0/10 descriptions everywhere are the course's
// own wording (c.lo / c.hi); the paraphrases in ASK[k][1..2] are kept for
// reference but never shown, so no screen can describe a 0 two different ways.
CELLS.forEach((c) => { const a = ASK[c.k]; if (a) c.ask = a[0]; });

export const CELL_KEYS = CELLS.map((c) => c.k);
export const cellsOf = (g) => CELLS.filter((c) => c.g === g);
export const groupOf = (k) => GROUPS.find((g) => g.k === k);
export const rowOf = (k) => ROWS.find((r) => r.k === k);
export const cellName = (c) => groupOf(c.g).n + ' · ' + rowOf(c.r).n;

/** The course spreadsheet's worked example ("V2"): 83.13% total, 72.50% lowest, YES. */
export const DG_SAMPLE = {
  cust_conc: 9, cust_sust: 9.5, cust_power: 9.5, cust_planz: 9.5,
  comp_conc: 9, comp_sust: 8,   comp_power: 8,   comp_planz: 10,
  team_conc: 7, team_sust: 7,   team_power: 8,   team_planz: 9.5,
  supp_conc: 8, supp_sust: 6,   supp_power: 6,   supp_planz: 9
};

/** The class table's worked example: 32 / 24 / 38 / 36, grades B D A A, Go Forward YES. */
export const DG_CLASS = {
  cust_conc: 9, cust_sust: 7,  cust_power: 6.5, cust_planz: 9.5,
  comp_conc: 6, comp_sust: 5,  comp_power: 5,   comp_planz: 8,
  team_conc: 9, team_sust: 10, team_power: 10,  team_planz: 9,
  supp_conc: 9, supp_sust: 9,  supp_power: 9,   supp_planz: 9
};

/** =IF(p>=90%,"A",IF(p>=80%,"B",IF(p>=70%,"C",IF(p>=60%,"D","F")))) */
export function grade(p) { return p >= 0.9 ? 'A' : p >= 0.8 ? 'B' : p >= 0.7 ? 'C' : p >= 0.6 ? 'D' : 'F'; }

const val = (scores, k) => {
  const v = scores && scores[k];
  return typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(MAX_BOX, v)) : null;
};

/**
 * Everything the sheet computes. `complete` is false until all sixteen boxes
 * hold a score; the per-group figures are still returned for groups that are
 * finished, so a half-scored company can show the grades it has earned.
 */
export function scoreDiamond(scores) {
  let sum = 0, n = 0;
  const groups = GROUPS.map((g) => {
    const vs = cellsOf(g.k).map((c) => val(scores, c.k));
    const done = vs.filter((v) => v != null).length;
    const s = vs.reduce((a, v) => a + (v || 0), 0);
    sum += s; n += done;
    const pct = s / 40;
    return { k: g.k, n: g.n, scored: done, done: done === 4, sum: s, pct, grade: done === 4 ? grade(pct) : null };
  });
  const complete = n === CELLS.length;
  const total = sum / 160;
  const lowestG = groups.slice().sort((a, b) => a.pct - b.pct)[0];
  return {
    n, of: CELLS.length, complete, groups, total,
    lowest: lowestG.pct, lowestGroup: lowestG.n,
    go: complete ? (total >= GO_TOTAL && lowestG.pct >= GO_LOWEST) : null
  };
}
