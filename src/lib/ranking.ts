// Affordability ranking for universities a student is already eligible for.
// Rule (decided with the owner): cheapest net tuition first, then the bigger scholarship,
// then the consultancy's own priority, then name. Pure code: no AI, same input gives the same order.
// Money is in the destination's currency, per year.

export type CostCandidate = {
  universityId: string;
  name: string;
  tuitionFee: number | null;          // per year
  scholarshipPercent: number | null;  // 0-100, share of the tuition fee
  scholarshipAmount: number | null;   // fixed amount per year
  priorityRank?: number | null;       // consultancy's own preference, 1 = most preferred
};

export type RankedCandidate = CostCandidate & {
  costKnown: boolean;
  netTuition: number | null;          // fee after scholarship, never below 0
  scholarshipValue: number | null;    // how much the scholarship is worth
  withinBudget: boolean | null;       // null when there is no budget or the cost is unknown
};

const money = (n: number) => Math.round(n * 100) / 100;
const cleanNumber = (n: number | null | undefined) =>
  typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : null;

export function netTuition(
  fee: number | null,
  scholarshipPercent: number | null = null,
  scholarshipAmount: number | null = null
): number | null {
  const f = cleanNumber(fee);
  if (f === null) return null;
  const pct = Math.min(100, cleanNumber(scholarshipPercent) ?? 0);
  const amount = cleanNumber(scholarshipAmount) ?? 0;
  return money(Math.max(0, f * (1 - pct / 100) - amount));
}

function byAffordability(a: RankedCandidate, b: RankedCandidate): number {
  if (a.costKnown !== b.costKnown) return a.costKnown ? -1 : 1; // unknown costs go last
  if (a.costKnown && b.costKnown && a.netTuition !== b.netTuition) return (a.netTuition as number) - (b.netTuition as number);
  if (a.costKnown && b.costKnown) {
    const bigger = (b.scholarshipValue ?? 0) - (a.scholarshipValue ?? 0);
    if (bigger !== 0) return bigger;
  }
  const pa = a.priorityRank ?? Infinity;
  const pb = b.priorityRank ?? Infinity;
  if (pa !== pb) return pa - pb;
  return a.name.localeCompare(b.name);
}

export function rankByAffordability(
  candidates: CostCandidate[],
  options: { budget?: number | null } = {}
): RankedCandidate[] {
  const budget = cleanNumber(options.budget ?? null);
  const ranked = candidates.map((c): RankedCandidate => {
    const fee = cleanNumber(c.tuitionFee);
    const net = netTuition(c.tuitionFee, c.scholarshipPercent, c.scholarshipAmount);
    const scholarshipValue =
      fee !== null && net !== null ? money(fee - net) : cleanNumber(c.scholarshipAmount);
    return {
      ...c,
      costKnown: net !== null,
      netTuition: net,
      scholarshipValue,
      withinBudget: budget !== null && net !== null ? net <= budget : null,
    };
  });
  return ranked.sort(byAffordability);
}

// Research (web search, flyers, agent inquiries) costs money, so only look into the cheapest few:
// the ones to present plus a small reserve in case a course turns out not to exist or the fee is higher.
export function shortlistForResearch(ranked: RankedCandidate[], needed = 3, spare = 2): RankedCandidate[] {
  return ranked.slice(0, Math.max(0, needed) + Math.max(0, spare));
}