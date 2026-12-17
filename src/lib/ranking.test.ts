import test from "node:test";
import assert from "node:assert/strict";
import { netTuition, rankByAffordability, shortlistForResearch, type CostCandidate } from "./ranking";

const c = (id: string, fee: number | null, pct: number | null = null, amt: number | null = null, rank?: number): CostCandidate => ({
  universityId: id, name: id, tuitionFee: fee, scholarshipPercent: pct, scholarshipAmount: amt, priorityRank: rank,
});
const ids = (list: { universityId: string }[]) => list.map((x) => x.universityId);

test("netTuition applies percent then fixed amount and never goes below zero", () => {
  assert.equal(netTuition(10000, 20), 8000);
  assert.equal(netTuition(10000, 10, 500), 8500);
  assert.equal(netTuition(1000, 50, 900), 0);
  assert.equal(netTuition(10000, 150), 0);          // percent is capped at 100
  assert.equal(netTuition(null, 20, 500), null);
  assert.equal(netTuition(10000, Number.NaN, -5), 10000); // bad scholarship values are ignored
  assert.equal(netTuition(-1, 10), null);
});

test("cheapest net tuition first, scholarships included", () => {
  const ranked = rankByAffordability([c("B", 13000), c("A", 15000, 20), c("C", 12500), c("D", null)]);
  assert.deepEqual(ids(ranked), ["A", "C", "B", "D"]);
  assert.equal(ranked[0].netTuition, 12000);
  assert.equal(ranked[0].scholarshipValue, 3000);
});

test("same net cost: the bigger scholarship wins", () => {
  const ranked = rankByAffordability([c("E", 14000), c("F", 15000, null, 1000)]);
  assert.deepEqual(ids(ranked), ["F", "E"]);
});

test("same cost and scholarship: consultancy priority decides, unranked last, then name", () => {
  const ranked = rankByAffordability([c("Z", 10000, null, null, 2), c("Y", 10000), c("X", 10000, null, null, 1), c("W", 10000)]);
  assert.deepEqual(ids(ranked), ["X", "Z", "W", "Y"]);
});

test("unknown costs come last, ordered by priority then name", () => {
  const ranked = rankByAffordability([c("N2", null, null, null, 2), c("K", 20000), c("N1", null, null, null, 1), c("N3", null)]);
  assert.deepEqual(ids(ranked), ["K", "N1", "N2", "N3"]);
  assert.equal(ranked[1].costKnown, false);
  assert.equal(ranked[1].netTuition, null);
});

test("budget only flags, it never removes a university", () => {
  const list = [c("A", 15000, 20), c("B", 13000), c("C", 12500), c("D", null)];
  const flagged = rankByAffordability(list, { budget: 12500 });
  assert.equal(flagged.length, 4);
  assert.deepEqual(flagged.map((r) => r.withinBudget), [true, true, false, null]);
  assert.deepEqual(rankByAffordability(list).map((r) => r.withinBudget), [null, null, null, null]);
});

test("input is not modified and results are deterministic", () => {
  const list = [c("B", 13000), c("A", 15000, 20)];
  const copy = JSON.stringify(list);
  const first = ids(rankByAffordability(list));
  assert.equal(JSON.stringify(list), copy);
  assert.deepEqual(ids(rankByAffordability(list)), first);
});

test("shortlist keeps the cheapest needed + spare", () => {
  const ranked = rankByAffordability([c("A", 1), c("B", 2), c("C", 3), c("D", 4), c("E", 5), c("F", 6)]);
  assert.deepEqual(ids(shortlistForResearch(ranked)), ["A", "B", "C", "D", "E"]);
  assert.deepEqual(ids(shortlistForResearch(ranked, 2, 0)), ["A", "B"]);
  assert.deepEqual(ids(shortlistForResearch(ranked.slice(0, 2))), ["A", "B"]);
});