import { it } from "node:test";
import assert from "node:assert/strict";
import {
  allowance,
  budgetSummary,
  budgetImpact,
  standardPlan,
  stylePlan,
} from "../../src/lib/budgetPlan.ts";
import type { Budget, LedgerEntry } from "../../src/lib/types.ts";
const b: Budget = {
  on: true,
  configured: true,
  total: 150000,
  period: "monthly",
  plan: "standard",
};
const l: LedgerEntry[] = [
  { id: "1", total: 19400, day: 2, restaurant: "A" },
  { id: "2", total: 17400, day: 5, restaurant: "B" },
];
it("matches standard, alternative and pacing numbers", () => {
  assert.deepEqual(standardPlan(150000, 18800), { orders: 8, cap: 18700 });
  assert.deepEqual(stylePlan(150000, 18800, 4, "many_small"), {
    orders: 10,
    cap: 15000,
  });
  assert.deepEqual(stylePlan(150000, 18800, 4, "fewer_bigger"), {
    orders: 5,
    cap: 30000,
  });
  assert.deepEqual(stylePlan(150000, 18800, 4, "weekend_splurge"), {
    orders: 6,
    weekend: 4,
    weekday: 2,
    c1: 13100,
    c2: 28200,
    cap: 13100,
  });
  const summary = budgetSummary(b, l, 6);
  assert.equal(summary.remaining, 113200);
  assert.equal(summary.ordersLeft, 6);
  assert.equal(summary.cap, 18800);
  assert.equal(summary.pace, "On Track");
  assert.equal(budgetSummary(b, l, 12).pace, "Room to Spare");
  const next = budgetImpact(b, l, 6, 17403);
  assert.equal(next.remaining, 95797);
  assert.equal(next.ordersLeft, 5);
  assert.equal(next.cap, 19100);
  assert.equal(next.over, false);
  const over = budgetImpact(b, l, 6, 22600);
  assert.equal(over.remaining, 90600);
  assert.equal(over.cap, 18100);
  assert.equal(over.over, true);
  assert.equal(allowance(-100, 5), 0);
});
