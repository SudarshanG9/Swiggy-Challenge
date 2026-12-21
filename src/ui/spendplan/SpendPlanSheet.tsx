import { useState, useEffect, type RefObject } from "react";
import { Wallet, ChevronDown } from "lucide-react";
import { Sheet } from "../common/Sheet";
import { useAppStore, selectDeliveryConfig } from "../../store/index.ts";
import { formatINR, rupees } from "../../lib/money.ts";
import { budgetSummary } from "../../lib/budgetPlan.ts";
import {
  PREFERENCE_LABELS,
  recommendBudget,
} from "../../lib/budgetRecommendations.ts";
import type { BudgetPreference, Period } from "../../lib/types.ts";

const preferences: { id: BudgetPreference; description: string }[] = [
  { id: "simple", description: "Prioritize lower total prices." },
  { id: "medium", description: "Balance menu popularity and price." },
  { id: "high", description: "Include a wider range of menu prices." },
];

export function SpendPlanSheet({
  open,
  onClose,
  returnFocusRef,
}: {
  open: boolean;
  onClose: () => void;
  returnFocusRef: RefObject<HTMLElement | null>;
}) {
  const s = useAppStore();
  const [amount, setAmount] = useState(String(s.budget.total / 100));
  const [period, setPeriod] = useState<Period>(s.budget.period);
  const [preference, setPreference] = useState<BudgetPreference>(
    s.budget.preference,
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  useEffect(() => {
    if (open) {
      setAmount(String(s.budget.total / 100));
      setPeriod(s.budget.period);
      setPreference(s.budget.preference);
      setHistoryOpen(false);
    }
  }, [open, s.budget.total, s.budget.period, s.budget.preference]);
  const total = rupees(Number(amount) || 0);
  const valid =
    Number.isSafeInteger(total) && total >= 100 && total <= 100000000;
  const summary = budgetSummary(
    { ...s.budget, total, period, preference, on: true, configured: true },
    s.ledger,
    s.clockToday,
  );
  const market =
    open && valid
      ? recommendBudget(
          s.restaurants,
          { tags: [] },
          selectDeliveryConfig(s),
          summary.available,
          preference,
        )
      : null;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      returnFocusRef={returnFocusRef}
      title="Budget settings"
      description="Set a spending budget for delivery orders. Browse and order normally at any time."
      footer={
        <button
          className="primary-button full"
          disabled={!valid}
          onClick={() => {
            s.saveBudget(total, period, preference);
            onClose();
          }}
        >
          Save budget
        </button>
      }
    >
      <div className="spend-form">
        <div className="segmented" aria-label="Budget period">
          {(["weekly", "monthly"] as Period[]).map((p) => (
            <button
              key={p}
              className={p === period ? "selected" : ""}
              aria-pressed={p === period}
              onClick={() => setPeriod(p)}
            >
              {p === "weekly" ? "Weekly" : "Monthly"}
            </button>
          ))}
        </div>
        <label className="field-label" htmlFor="plan-amount">
          Total {period} budget
        </label>
        <div className="money-input">
          <span>₹</span>
          <input
            id="plan-amount"
            inputMode="decimal"
            type="number"
            min="1"
            max="1000000"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-invalid={!valid}
          />
        </div>
        {!valid && (
          <p className="warning small" role="status">
            Enter a budget from ₹1 to ₹10,00,000.
          </p>
        )}
        <div className="chips">
          {(period === "monthly" ? [1000, 1500, 2500] : [300, 500, 1000]).map(
            (v) => (
              <button
                key={v}
                onClick={() => setAmount(String(v))}
                className={Number(amount) === v ? "selected" : ""}
                aria-pressed={Number(amount) === v}
              >
                {formatINR(v * 100)}
              </button>
            ),
          )}
        </div>
        <div className="preference-control">
          <h3>Price preference</h3>
          <div className="segmented" aria-label="Price preference">
            {preferences.map((p) => (
              <button
                key={p.id}
                aria-pressed={p.id === preference}
                className={p.id === preference ? "selected" : ""}
                onClick={() => setPreference(p.id)}
              >
                {PREFERENCE_LABELS[p.id]}
              </button>
            ))}
          </div>
          <p className="muted small">
            {preferences.find((p) => p.id === preference)?.description} Prices
            adapt to the available catalog.
          </p>
        </div>
        {valid && (
          <section className="budget-summary-panel">
            <div className="flex-between">
              <h3>
                <Wallet size={17} /> Your budget
              </h3>
              <span className="small muted">
                {summary.daysRemaining} days left · demo period
              </span>
            </div>
            <b className="budget-summary-amount">
              {formatINR(Math.abs(summary.remaining))}{" "}
              {summary.remaining < 0 ? "over budget" : "left"}
            </b>
            <div className="wallet-progress">
              <i
                style={{
                  width: Math.min(100, (summary.spent / total) * 100) + "%",
                }}
              />
            </div>
            <div className="flex-between small muted">
              <span>{formatINR(summary.spent)} spent</span>
              <span>{formatINR(total)} total</span>
            </div>
            {market &&
              s.catalogStatus === "ready" &&
              market.preferredCount === 0 && (
                <p className="small muted market-description">
                  No matching sample choices within the remaining budget. You
                  can still browse normally.
                </p>
              )}
            <button
              className="text-button history-toggle"
              aria-expanded={historyOpen}
              onClick={() => setHistoryOpen((x) => !x)}
            >
              Spending history <ChevronDown size={15} />
            </button>
            {historyOpen &&
              (summary.entries.length ? (
                summary.entries.map((l) => (
                  <div className="ledger-line" key={l.id}>
                    <span>
                      Day {l.day} · {l.restaurant}
                    </span>
                    <b>{formatINR(l.total)}</b>
                  </div>
                ))
              ) : (
                <p className="small muted">No orders in this period.</p>
              ))}
          </section>
        )}
      </div>
    </Sheet>
  );
}
