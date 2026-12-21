import { useState, useEffect } from "react";
import { CheckCircle2, Wallet } from "lucide-react";
import { Sheet } from "../common/Sheet";
import { useAppStore, selectBudget } from "../../store/index.ts";
import { formatINR, rupees, approximateINR } from "../../lib/money.ts";
import { planFor, budgetSummary } from "../../lib/budgetPlan.ts";
import type { Style, Period } from "../../lib/types.ts";
export function SpendPlanSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const s = useAppStore(),
    live = selectBudget(s);
  const [amount, setAmount] = useState(String(s.budget.total / 100)),
    [period, setPeriod] = useState<Period>(s.budget.period),
    [style, setStyle] = useState<Style>(s.budget.plan);
  useEffect(() => {
    if (open) {
      setAmount(String(s.budget.total / 100));
      setPeriod(s.budget.period);
      setStyle(s.budget.plan);
    }
  }, [open, s.budget.total, s.budget.period, s.budget.plan]);
  const total = rupees(Number(amount) || 0),
    valid = total > 0 && total <= 100000000;
  const draft = {
    ...s.budget,
    total,
    period,
    plan: style,
    on: true,
    configured: true,
  };
  const plan = planFor(draft),
    summary = budgetSummary(draft, s.ledger, s.clockToday);
  const styles: { id: Style; title: string; desc: string }[] = [
    {
      id: "standard",
      title: "Standard pacing",
      desc: "A balanced allowance across your plan.",
    },
    {
      id: "many_small",
      title: "Many small orders",
      desc: "More frequent, lower-price orders.",
    },
    {
      id: "fewer_bigger",
      title: "Fewer bigger orders",
      desc: "More room for each order.",
    },
    {
      id: "weekend_splurge",
      title: "Weekend splurge",
      desc: "Different weekday and weekend caps.",
    },
  ];
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Your Spend Plan"
      description="Set a food-ordering budget. All amounts are illustrative."
    >
      <div className="spend-form">
        <div className="segmented">
          {(["weekly", "monthly"] as Period[]).map((p) => (
            <button
              key={p}
              className={p === period ? "selected" : ""}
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
            inputMode="numeric"
            type="number"
            min="1"
            max="1000000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="chips">
          {(period === "monthly"
            ? [1000, 1500, 2000, 3000]
            : [300, 500, 750, 1000]
          ).map((v) => (
            <button
              key={v}
              onClick={() => setAmount(String(v))}
              className={Number(amount) === v ? "selected" : ""}
            >
              {formatINR(v * 100)}
            </button>
          ))}
        </div>
        {valid && (
          <div className="plan-headline">
            <Wallet size={23} />
            <div>
              <b>
                {formatINR(total)} buys about {plan.orders} real order
                {plan.orders === 1 ? "" : "s"}
              </b>
              <p>
                after estimated taxes & fees · {formatINR(plan.cap)} average cap
              </p>
            </div>
          </div>
        )}
        {total >= 18800 && (
          <>
            <h3>Choose your pacing style</h3>
            <div className="style-grid">
              {styles.map((x) => {
                const p = planFor({ ...draft, plan: x.id });
                return (
                  <button
                    key={x.id}
                    className={
                      "style-card " + (style === x.id ? "selected" : "")
                    }
                    onClick={() => setStyle(x.id)}
                  >
                    <span>
                      {x.title}
                      {style === x.id && <CheckCircle2 size={17} />}
                    </span>
                    <b>{p.orders} orders</b>
                    <small>{x.desc}</small>
                  </button>
                );
              })}
            </div>
          </>
        )}
        {valid && (
          <div className="pacing-dashboard">
            <div className="flex-between">
              <h3>Budget snapshot</h3>
              <span className="pill success">{summary.pace}</span>
            </div>
            <div className="flex-between">
              <b>{approximateINR(summary.spent)} spent</b>
              <b>{approximateINR(summary.remaining)} left</b>
            </div>
            <div className="wallet-progress">
              <i
                style={{
                  width: Math.min(100, (summary.spent / total) * 100) + "%",
                }}
              />
            </div>
            <p>
              {summary.ordersLeft} planned orders remaining ·{" "}
              {formatINR(summary.cap)} current cap
            </p>
            {s.ledger.map((l) => (
              <div className="ledger-line" key={l.id}>
                <span>
                  Day {l.day} · {l.restaurant}
                </span>
                <b>{formatINR(l.total)}</b>
              </div>
            ))}
          </div>
        )}
        <button
          className="primary-button full"
          disabled={!valid}
          onClick={() => {
            s.saveBudget(total, period, style);
            onClose();
          }}
        >
          Confirm Spend Plan
        </button>
        {s.budget.on && (
          <button
            className="text-button full"
            onClick={() => {
              s.setBudgetOn(false);
              onClose();
            }}
          >
            Turn Budget Mode off
          </button>
        )}
        {s.budget.on && live.state === "exhausted" && (
          <p className="warning">
            Your planned budget is exhausted. You can change the plan or browse
            normally.
          </p>
        )}
      </div>
    </Sheet>
  );
}
