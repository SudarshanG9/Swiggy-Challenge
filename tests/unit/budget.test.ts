import { it } from "node:test";
import assert from "node:assert/strict";
import {
  budgetSummary,
  budgetImpact,
  periodWindow,
} from "../../src/lib/budgetPlan.ts";
import type { Budget, LedgerEntry } from "../../src/lib/types.ts";
const b: Budget = {
  on: true,
  configured: true,
  total: 150000,
  period: "monthly",
  preference: "medium",
};
const l: LedgerEntry[] = [
  { id: "1", total: 19400, day: 2, restaurant: "A" },
  { id: "2", total: 17400, day: 5, restaurant: "B" },
];
it("tracks actual monetary spend without quotas or dividing by order counts", () => {
  const summary = budgetSummary(b, l, 6);
  assert.equal(summary.spent, 36800);
  assert.equal(summary.remaining, 113200);
  assert.equal(summary.daysRemaining, 24);
  assert.equal("ordersLeft" in summary, false);
  assert.equal("cap" in summary, false);
  assert.equal(
    budgetSummary({ ...b, preference: "high" }, l, 6).available,
    113200,
  );
  const next = budgetImpact(b, l, 6, 17403);
  assert.equal(next.remaining, 95797);
  assert.equal(next.over, false);
  const more = budgetImpact(b, l, 6, 22600);
  assert.equal(more.remaining, 90600);
  assert.equal(more.over, false);
  const over = budgetImpact(b, l, 6, 120000);
  assert.equal(over.remaining, -6800);
  assert.equal(over.available, 0);
  assert.equal(over.over, true);
  assert.equal(over.state, "exhausted");
});
it("accounts for only actual orders within the selected period", () => {
  assert.deepEqual(periodWindow("weekly", 8), { start: 8, end: 14, length: 7 });
  const ledger = [
    ...l,
    { id: "3", total: 10000, day: 8, restaurant: "C" },
    { id: "4", total: 6000, day: 10, restaurant: "D" },
  ];
  assert.equal(
    budgetSummary({ ...b, period: "weekly" }, ledger, 8).spent,
    10000,
  );
  assert.equal(budgetSummary(b, ledger, 8).spent, 46800);
  assert.equal(budgetSummary(b, ledger, 31).spent, 0);
});
