/**
 * The Industry Scorecard, from the course spreadsheet: sixteen criteria, each
 * scored 1 (low) to 5 (high), where 5 is the best case for the buyer.
 *
 *   Total = sum of the sixteen            (out of 80)
 *   Score = Total / (5 × 16)
 *
 * `ask` is the sheet's "Ask the Owner" question and `find` its "Find out
 * yourself" question, word for word where the sheet has one. The sheet leaves
 * four criteria without a question (Franchiseable, Permitting/License, Barriers
 * to Entry, CapEx); those, and every lo/hi description and teaching note, are
 * written here.
 */
export const SC_MAX = 5;
// `one` and `five` are the short "what a 1 / a 5 looks like" shown in the
// pop-up on the Scorecard page. They are Deckard's wording, not the course
// sheet's, and the numbers in them are rules of thumb.

export const SC = [
  { k: 'custconc', q: 'How much of the revenue depends on the biggest customer?', one: 'Top customer is over 25% of revenue', five: 'Top customer is under 5% of revenue', n: 'Customer Concentration',
    ask: 'What customer holds the highest amount of revenue %? What % is it?',
    lo: 'One customer is most of the revenue', hi: 'No customer is more than a few percent',
    teach: 'How much of the revenue depends on the largest customer. A high score means revenue is spread across many customers, so losing any one of them would not sink the business.' },
  { k: 'growth', q: 'How likely is this industry to grow over the next 10 years?', one: 'The industry is set to shrink over the next 10 years', five: 'Set to grow faster than the economy (about 2–3% a year) for 10 years', n: 'Industry Growth',
    find: 'What does AI say about the growth of this industry over the next 10 years?',
    lo: 'Shrinking, or growing slower than the economy', hi: 'Set to grow at least as fast as the economy (GDP) for the next 10 years',
    teach: 'Whether the industry as a whole is set to grow over the next 10 years. Growing at least as fast as the economy (GDP) scores high. You will own this for years, so a growing industry lifts even an average operator, and a shrinking one drags on a great one.' },
  { k: 'team', q: 'Could the team run the business without the owner?', one: 'The owner does the core work; no one else could run a day', five: 'A manager and trained staff run it; the owner works under 10 hours a week', n: 'Team',
    ask: 'How many employees do you currently have?',
    lo: 'It is just the owner', hi: 'A full team that runs the week without the owner',
    teach: 'Whether there are people in place to run the business once the seller leaves. A capable team that stays is the difference between buying a business and buying yourself a job.' },
  { k: 'skill', q: 'How well do your skills match what it takes to run this?', one: 'Needs a license or trade skill that would take you years to get', five: 'You have done this work, or managed this kind of team, before', n: 'Skill Set Alignment',
    ask: 'What skills, licenses, or experience does a new owner need to run the business?',
    lo: 'Needs skills or licenses you do not have', hi: 'Matches what you already know how to do',
    teach: 'How well what the business needs from its owner matches what you can actually do. If it needs a license or trade skill you lack, you depend on someone else from day one.' },
  { k: 'supplier', q: 'How easily could you replace a key supplier?', one: 'One supplier provides over half of what you buy, with no substitute', five: 'Three or more suppliers for everything; switching takes days', n: 'Supplier Power',
    ask: 'If you lost your main supplier, how easily could you replace them?',
    lo: 'One supplier, impossible to replace', hi: 'Many suppliers, easy to switch',
    teach: 'How much control suppliers have over the business. A high score means suppliers are easy to replace, so they cannot dictate prices or terms.' },
  { k: 'compete', q: 'How tough is the competition for customers?', one: 'Many rivals, and customers mostly pick on price', five: 'Few local rivals, and customers rarely shop around', n: 'Competitive Landscape',
    ask: 'Who are your top competitors?',
    lo: 'Crowded: many rivals fighting over every customer', hi: 'Little competition: few rivals, none of them strong',
    teach: 'Who the top competitors are and how crowded the market is. Less intense competition scores higher: you can win customers without a price war.' },
  { k: 'disrupt', q: 'How safe is demand from new technology or new rules?', one: 'A new technology or rule could cut demand within 5 years', five: 'Demand is physical or required by law; no realistic replacement in 10+ years', n: 'Threat of Disruption',
    ask: 'What could realistically make customers stop needing your service?',
    lo: 'Technology or regulation could replace it soon', hi: 'Hard to imagine customers not needing this',
    teach: 'Whether something could make the service unnecessary. A high score means the need is durable: pipes still clog and lawns still grow no matter what software does.' },
  { k: 'earnings', q: 'How easily could you grow profit about 5% a year?', one: 'No clear way to add 5% to profit a year', five: 'Easy levers: raise prices, add a service, or market more', n: '5% Earnings Growth Prospects',
    ask: 'How easily could a new owner grow profits by 5% a year?',
    lo: 'No obvious way to grow', hi: 'Several clear, easy ways to grow',
    teach: 'Whether a new owner could realistically grow profit by about five percent a year. Look for simple levers the seller never pulled: raising prices, basic marketing, adding a service.' },
  { k: 'integrity', q: 'How open and consistent is the seller?', one: 'Numbers and stories change between calls', five: 'Shares documents quickly, and answers match what you check', n: 'Seller Integrity',
    find: 'What are the vibes of the seller from the initial call? Are they somebody who will be honest with us and easy to work with based off what you have seen?',
    lo: 'Evasive, stories keep changing', hi: 'Open, consistent, easy to work with',
    teach: 'Whether you can trust the seller. Everything you know about the business comes from them at first, and you will depend on them through the handover.' },
  { k: 'sellerfin', q: 'How willing is the seller to finance part of the price?', one: 'Wants all cash at closing', five: 'Will carry 10% or more of the price as a seller note', n: 'Seller Financing',
    find: 'Are they willing to seller finance? Do they have any concerns or expectations?',
    lo: 'All cash at close, no exceptions', hi: 'Happy to finance part of the price',
    teach: 'Whether the seller will let you pay part of the price over time. It lowers the cash you need, and a seller who agrees is showing they believe the business will keep performing.' },
  { k: 'fragment', q: 'How spread out is the industry across small owners?', one: 'A few big companies hold most of the market', five: 'Thousands of small owners, none with more than a few percent', n: 'Industry Fragmentation',
    find: 'How many of these types of businesses exist around the country?',
    lo: 'A handful of large companies', hi: 'Thousands of small independent businesses',
    teach: 'Whether the industry is made of many small businesses or a few big ones. Fragmented industries have more businesses to buy, less powerful competitors, and room to grow by acquiring others.' },
  { k: 'franchise', q: 'Could this business be copied into a second location?', one: 'Only works because of this owner in this location', five: 'Written processes that could run a second location', n: 'Franchiseable',
    find: 'Could this business be copied into a new location or territory with a playbook?',
    lo: 'Only works because of this owner in this place', hi: 'A repeatable system that could open anywhere',
    teach: 'Whether the business runs on a repeatable system instead of one person’s talent. If it could be copied to a new location, it can scale, and it is easier to hand to a new owner.' },
  { k: 'recurring', q: 'How much revenue comes back on its own each year?', one: 'One-time jobs; every sale is new', five: 'Contracts or repeat visits bring most revenue back every year', n: 'Recurring Revenue',
    ask: 'Is there additional action needed by current customers to keep using your services?',
    lo: 'Every sale has to be won again', hi: 'Customers keep coming back without being sold again',
    teach: 'Whether revenue repeats on its own or takes extra work to keep. A high score means customers keep paying, through contracts, subscriptions or a need that keeps returning, without being sold again.' },
  { k: 'permit', q: 'How light are the licenses and permits needed?', one: 'Licenses take years or big costs to get and keep', five: 'A basic business license, or none', n: 'Permitting/License',
    find: 'What permits or licenses does the business need, and how hard are they to get, keep current and move to a new owner?',
    lo: 'Heavy: costly, slow or hard-to-get licenses you must hold', hi: 'Light: few permits, easy to get and keep',
    teach: 'How heavy the permits and licenses the business needs are: the cost, time and paperwork to get them, keep them current and move them to you. Manageable requirements score higher.' },
  { k: 'barriers', q: 'How hard would it be for someone new to compete?', one: 'Anyone with a truck and a few thousand dollars could compete next month', five: 'Takes years, licenses or $1M+ to enter', n: 'Barriers to Entry',
    find: 'How hard would it be for someone new to start competing with this business tomorrow?',
    lo: 'Anyone with a truck could start tomorrow', hi: 'Takes years, licenses or big money to enter',
    teach: 'How hard it is for a newcomer to start competing. High barriers such as licenses, equipment, reputation and route density protect the profits you are paying for.' },
  { k: 'capex', q: 'How little does it spend on equipment each year?', one: 'Equipment spending eats over 10% of revenue each year', five: 'Under 2% of revenue goes to equipment each year', n: 'CapEx',
    ask: 'What equipment will need replacing in the next few years, and what will it cost?',
    lo: 'Heavy, constant spending on equipment', hi: 'Little equipment to buy or replace',
    teach: 'How much money has to go back into equipment, vehicles and buildings. CapEx is profit that never reaches you, so lighter is better.',
    term: ['CapEx', 'Capital expenditures: money spent on long-lasting things like trucks and machines.'] }
];

export const SC_KEYS = SC.map((c) => c.k);

/** A plausible finished scorecard for the worked example. 63 of 80, 78.75%. */
export const SC_SAMPLE = {
  custconc: 4, growth: 4, team: 3, skill: 4, supplier: 4, compete: 4, disrupt: 5, earnings: 4,
  integrity: 4, sellerfin: 4, fragment: 5, franchise: 3, recurring: 4, permit: 4, barriers: 4, capex: 3
};

/** =SUM(B2:B17) and =B18/(5*16). */
export function scoreCard(scores) {
  let total = 0, n = 0;
  SC.forEach((c) => {
    const v = scores && scores[c.k];
    if (typeof v === 'number' && isFinite(v)) { total += Math.max(1, Math.min(SC_MAX, v)); n += 1; }
  });
  return { n, of: SC.length, complete: n === SC.length, total, max: SC_MAX * SC.length, pct: total / (SC_MAX * SC.length) };
}
