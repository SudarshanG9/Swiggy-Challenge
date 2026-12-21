import type { Budget, LedgerEntry, Paise } from "./types.ts";

/** Accounting only: no prescribed number of orders or artificial per-order cap. */
export function periodWindow(period: Budget["period"], day: number) {
  // The offline demo uses a fixed day counter and illustrative 30-day months.
  const length = period === "weekly" ? 7 : 30;
  const currentDay = Math.max(1, Math.floor(day));
  const start = Math.floor((currentDay - 1) / length) * length + 1;
  return { start, end: start + length - 1, length };
}

export function budgetSummary(b: Budget, ledger: LedgerEntry[], day: number) {
  const window = periodWindow(b.period, day);
  const entries = ledger.filter(
    (l) => l.day >= window.start && l.day <= day && l.day <= window.end,
  );
  const spent = entries.reduce((sum, l) => sum + l.total, 0);
  const remaining = b.total - spent;
  return {
    spent,
    remaining,
    available: Math.max(0, remaining),
    entries,
    daysRemaining: Math.max(0, window.end - day),
    state: !b.on
      ? ("off" as const)
      : !b.configured
        ? ("setup" as const)
        : remaining <= 0
          ? ("exhausted" as const)
          : ("active" as const),
  };
}

export const budgetImpact = (
  b: Budget,
  ledger: LedgerEntry[],
  day: number,
  total: Paise,
) => {
  const current = budgetSummary(b, ledger, day);
  const next = budgetSummary(
    b,
    [...ledger, { id: "preview", total, day, restaurant: "Preview" }],
    day,
  );
  return { ...next, over: total > current.available };
};
