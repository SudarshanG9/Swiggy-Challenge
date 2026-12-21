import { CONFIG } from "../data/config.ts";
import { floorRupee, type Paise } from "./money.ts";
import type { Budget, LedgerEntry, Style } from "./types.ts";
export const standardPlan = (B: Paise, M: Paise) => {
  const orders = Math.max(1, Math.round(B / M));
  return { orders, cap: floorRupee(B / orders) };
};
export const allowance = (remaining: Paise, ordersLeft: number) =>
  ordersLeft > 0
    ? floorRupee(Math.max(0, remaining) / ordersLeft)
    : Math.max(0, remaining);
export function stylePlan(
  B: Paise,
  M: Paise,
  W: number,
  style: Exclude<Style, "standard">,
) {
  if (style === "weekend_splurge") {
    const c1 = floorRupee(CONFIG.styles.weekend_splurge.weekdayMult * M),
      c2 = floorRupee(CONFIG.styles.weekend_splurge.weekendMult * M);
    const weekend = Math.min(W, Math.floor(B / c2)),
      weekday = Math.max(0, Math.floor((B - weekend * c2) / c1));
    return { orders: weekend + weekday, cap: c1, weekend, weekday, c1, c2 };
  }
  const cap = floorRupee(CONFIG.styles[style].capMult * M);
  return { orders: Math.floor(B / cap), cap };
}
export type Pace = "On Track" | "Spending Fast" | "Room to Spare";
export const pacing = (actual: Paise, expected: Paise): Pace =>
  actual > expected * CONFIG.pacing.fastAbove
    ? "Spending Fast"
    : actual < expected * CONFIG.pacing.slowBelow
      ? "Room to Spare"
      : "On Track";
export const expectedSpent = (
  planned: { week: number; cap: Paise }[],
  day: number,
) =>
  planned
    .filter((o) => o.week <= Math.floor((day - 1) / 7))
    .reduce((s, o) => s + o.cap, 0);
export function planFor(b: Budget) {
  const M = CONFIG.plan.typicalOrder,
    W = b.period === "weekly" ? 1 : CONFIG.plan.weeksPerMonth;
  return b.plan === "standard" || b.total < M
    ? standardPlan(b.total, M)
    : stylePlan(b.total, M, W, b.plan);
}
export function budgetSummary(
  b: Budget,
  ledger: LedgerEntry[],
  day: number,
  cheapest = 0,
) {
  const plan = planFor(b),
    spent = ledger.reduce((s, l) => s + l.total, 0),
    remaining = b.total - spent,
    ordersLeft = Math.max(0, plan.orders - ledger.length);
  const W = b.period === "weekly" ? 1 : CONFIG.plan.weeksPerMonth;
  const schedule = Array.from({ length: plan.orders }, (_, i) => ({
    week: Math.floor((i * W) / Math.max(1, plan.orders)),
    cap: plan.cap,
  }));
  if (
    b.plan === "weekend_splurge" &&
    "weekend" in plan &&
    typeof plan.weekend === "number" &&
    "c2" in plan &&
    typeof plan.c2 === "number" &&
    "weekday" in plan &&
    typeof plan.weekday === "number"
  ) {
    schedule.splice(
      0,
      schedule.length,
      ...Array.from({ length: plan.weekend }, (_, i) => ({
        week: i,
        cap: plan.c2 as number,
      })),
      ...Array.from({ length: plan.weekday }, (_, i) => ({
        week: Math.floor((i * W) / Math.max(1, plan.weekday as number)),
        cap: plan.cap,
      })),
    );
  }
  const weekendCap =
    b.plan === "weekend_splurge" && "c2" in plan && typeof plan.c2 === "number"
      ? plan.c2
      : undefined;
  const weekend = weekendCap !== undefined;
  const capType = weekend
    ? day % 7 === 6 || day % 7 === 0
      ? "Weekend"
      : "Weekday"
    : "Active";
  const cap = weekend
    ? Math.min(
        Math.max(0, remaining),
        capType === "Weekend" ? weekendCap : plan.cap,
      )
    : allowance(remaining, ordersLeft);
  return {
    spent,
    remaining,
    ordersLeft,
    cap,
    capType,
    plannedOrders: plan.orders,
    pace: pacing(spent, expectedSpent(schedule, day)),
    state: !b.on
      ? "off"
      : !b.configured
        ? "setup"
        : remaining <= 0 || ordersLeft <= 0 || remaining < cheapest
          ? "exhausted"
          : b.total < CONFIG.plan.typicalOrder
            ? "small"
            : "active",
  };
}
export const budgetImpact = (
  b: Budget,
  ledger: LedgerEntry[],
  day: number,
  total: Paise,
) => {
  const current = budgetSummary(b, ledger, day),
    next = budgetSummary(
      b,
      [...ledger, { id: "preview", total, day, restaurant: "Preview" }],
      day,
    );
  return { ...next, over: total > current.cap };
};
