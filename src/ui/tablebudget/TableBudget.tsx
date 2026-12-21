import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Users,
  Plus,
  Minus,
  Shuffle,
  CheckCircle2,
  TriangleAlert,
  Sparkles,
  ArrowRight,
  CalendarDays,
} from "lucide-react";
import { useAppStore } from "../../store/index.ts";
import { formatINR, rupees } from "../../lib/money.ts";
import {
  changeLine,
  evaluateEdit,
  solveTable,
  type TableOption,
} from "../../lib/tableSolver.ts";
import { dietAllowed, discountNudge } from "../../lib/pricing.ts";
import type { Dish, Diet3, Line } from "../../lib/types.ts";
import {
  BackTitle,
  DietMark,
  Stepper,
  PriceRow,
  Shimmer,
  StatusPanel,
} from "../common/Primitives";
import { Sheet } from "../common/Sheet";
import TableSolverWorker from "../../lib/tableSolver.worker.ts?worker&inline";
export default function TableBudget() {
  const { venueId } = useParams(),
    nav = useNavigate(),
    s = useAppStore(),
    t = s.table,
    v = s.venues.find((v) => v.id === venueId);
  const [options, setOptions] = useState<TableOption[]>([]),
    [loading, setLoading] = useState(true),
    [custom, setCustom] = useState(false),
    [swapId, setSwapId] = useState<string | null>(null),
    [addOpen, setAddOpen] = useState(false),
    [bookingOpen, setBookingOpen] = useState(false),
    [slot, setSlot] = useState("19:30");
  const [amount, setAmount] = useState(String(t.budget / 100));
  useEffect(() => setAmount(String(t.budget / 100)), [t.budget]);
  useEffect(() => {
    if (v && t.venueId !== v.id)
      s.setTable({ venueId: v.id, lines: [], profile: null });
  }, [v, t.venueId, s.setTable]);
  const params = useMemo(
    () =>
      v
        ? { budget: t.budget, people: t.people, diet: t.diet, cfg: v.dineIn }
        : null,
    [v, t.budget, t.people, t.diet],
  );
  useEffect(() => {
    if (!v || !params || t.venueId !== v.id) return;
    setLoading(true);
    setOptions([]);
    setCustom(false);
    let cancelled = false;
    let worker: Worker | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (results: TableOption[]) => {
      if (cancelled) return;
      timer = setTimeout(() => {
        if (cancelled) return;
        setOptions(results);
        setLoading(false);
        const first = results[0];
        s.setTable({
          profile: first?.profile ?? null,
          lines: first?.lines ?? [],
        });
      }, 350);
    };
    try {
      worker = new TableSolverWorker();
      worker.onmessage = (e: MessageEvent<TableOption[]>) => finish(e.data);
      worker.onerror = () => {
        worker?.terminate();
        finish(solveTable(v.menu, params));
      };
      worker.postMessage({ menu: v.menu, params });
    } catch {
      finish(solveTable(v.menu, params));
    }
    return () => {
      cancelled = true;
      worker?.terminate();
      if (timer) clearTimeout(timer);
    };
  }, [v, params, t.venueId, s.setTable]);
  if (!v || !params)
    return s.catalogStatus === "loading" || s.catalogStatus === "idle" ? (
      <Shimmer />
    ) : (
      <StatusPanel
        title="Venue unavailable"
        description="Choose another venue."
        onRetry={() => nav("/dineout")}
      />
    );
  const result = evaluateEdit(t.lines, params),
    nudge = discountNudge(t.lines, v.menu, params);
  const canNudge =
    nudge && evaluateEdit(changeLine(t.lines, nudge.dish, 1), params).valid;
  const selected = t.lines.find((l) => l.dish.id === swapId);
  const allowed = v.menu.filter((d) => dietAllowed(d, t.diet));
  const edit = (dish: Dish, delta: number) =>
    s.setTable({ lines: changeLine(t.lines, dish, delta) });
  function swap(dish: Dish) {
    if (!selected) return;
    const others = t.lines.filter((l) => l.dish.id !== selected!.dish.id);
    const old = others.find((l) => l.dish.id === dish.id)?.qty ?? 0;
    if (old + selected.qty > dish.maxQty) return;
    s.setTable({ lines: changeLine(others, dish, selected.qty) });
    setSwapId(null);
  }
  function setBudget(value: number) {
    if (Number.isSafeInteger(value) && value >= 100 && value <= 100000000)
      s.setTable({ budget: value });
  }
  const choose = (o: TableOption) => {
    setCustom(false);
    s.setTable({ profile: o.profile, lines: structuredClone(o.lines) });
  };
  const lines: Line[] = t.lines;
  return (
    <div className="table-content">
      <BackTitle title="Table Budget" to="/dineout" />
      <div className="table-heading">
        <span className="eyebrow">GROUP PLAN</span>
        <h1>{v.name}</h1>
        <p>Build a shared meal within your table budget.</p>
      </div>
      <section className="card table-controls">
        <label className="field-label" htmlFor="table-budget">
          Table budget
        </label>
        <div className="money-input">
          <span>₹</span>
          <input
            id="table-budget"
            type="number"
            min="1"
            max="1000000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onBlur={() => {
              const n = rupees(Number(amount));
              if (n !== t.budget) setBudget(n);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
        </div>
        <div className="chips">
          {[800, 1200, 1500, 2000].map((x) => (
            <button
              className={t.budget === rupees(x) ? "selected" : ""}
              key={x}
              onClick={() => setBudget(rupees(x))}
            >
              {formatINR(rupees(x))}
            </button>
          ))}
        </div>
        <div className="flex-between people-control">
          <span>
            <Users size={18} /> <b>Guests</b>
          </span>
          <div className="stepper">
            <button
              aria-label="Fewer guests"
              disabled={t.people <= 1}
              onClick={() => s.setTable({ people: t.people - 1 })}
            >
              <Minus size={16} />
            </button>
            <span>{t.people}</span>
            <button
              aria-label="More guests"
              disabled={t.people >= 8}
              onClick={() => s.setTable({ people: t.people + 1 })}
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
        <p className="field-label">Food preferences</p>
        <div className="segmented">
          {(["veg", "nonveg", "mixed"] as Diet3[]).map((d) => (
            <button
              key={d}
              className={t.diet === d ? "selected" : ""}
              onClick={() => s.setTable({ diet: d })}
            >
              {d === "veg" ? "Veg" : d === "nonveg" ? "Non-veg" : "Mixed"}
            </button>
          ))}
        </div>
      </section>
      <div className="section-heading">
        <h2>Smart combinations</h2>
        <span className="small muted">Calculated locally</span>
      </div>
      {loading ? (
        <Shimmer count={2} />
      ) : (
        <>
          <div className="combo-tabs">
            {options.map((o) => (
              <button
                className={!custom && t.profile === o.profile ? "selected" : ""}
                key={o.profile}
                onClick={() => choose(o)}
              >
                {o.profile}
              </button>
            ))}
            <button
              className={custom ? "selected" : ""}
              onClick={() => {
                setCustom(true);
                s.setTable({ profile: null, lines: [] });
              }}
            >
              Custom
            </button>
          </div>
          {!options.length && !custom && (
            <StatusPanel
              title="No complete plan within this budget"
              description="Increase the budget, change food preferences, reduce group size, or build a custom basket."
            />
          )}
          {options.length > 0 && options.length < 3 && !custom && (
            <p className="small muted">
              Only {options.length} genuinely distinct option
              {options.length === 1 ? "" : "s"} fit these constraints.
            </p>
          )}
          {(options.length > 0 || custom) && (
            <>
              <section className="table-total">
                <div>
                  <small>Estimated final bill</small>
                  <b>{formatINR(result.bill.total)}</b>
                </div>
                <span>
                  <small>Per person</small>
                  <b>{formatINR(Math.round(result.bill.total / t.people))}</b>
                </span>
              </section>
              {!custom &&
                options
                  .find((o) => o.profile === t.profile)
                  ?.reasons.map((reason) => (
                    <p className="reason" key={reason}>
                      <CheckCircle2 size={16} />
                      {reason}
                    </p>
                  ))}
              <section className="card group-menu">
                <div className="flex-between">
                  <h2>Your table order</h2>
                  <button
                    className="text-button"
                    onClick={() => setAddOpen(true)}
                  >
                    <Plus size={15} /> Add dish
                  </button>
                </div>
                {lines.length === 0 && (
                  <p className="muted">
                    Add dishes to create your custom plan.
                  </p>
                )}
                {lines.map((l) => (
                  <div className="table-dish" key={l.dish.id}>
                    <div>
                      <DietMark diet={l.dish.diet} />
                      <h3>{l.dish.name}</h3>
                      <small>
                        {formatINR(l.dish.price * l.qty)} · serves{" "}
                        {l.dish.serves * l.qty}
                      </small>
                    </div>
                    <div>
                      <Stepper
                        qty={l.qty}
                        max={l.dish.maxQty}
                        label={l.dish.name}
                        onChange={(delta) => edit(l.dish, delta)}
                        disabled={!!s.pending}
                      />
                      <button
                        className="text-button swap"
                        onClick={() => setSwapId(l.dish.id)}
                      >
                        <Shuffle size={14} /> Swap
                      </button>
                    </div>
                  </div>
                ))}
              </section>
              {result.valid ? (
                <div className="coverage success">
                  <CheckCircle2 size={18} /> Plan covers the group and fits the
                  budget.
                </div>
              ) : (
                <div className="coverage warning" role="status">
                  <TriangleAlert size={18} />
                  <div>
                    {result.messages.map((m) => (
                      <p key={m}>{m}</p>
                    ))}
                  </div>
                </div>
              )}
              {canNudge && nudge && (
                <section className="smart-save">
                  <div className="smart-save-head">
                    <Sparkles size={22} />
                    <h3>Smart Save</h3>
                    <span>Save {formatINR(nudge.saving)}</span>
                  </div>
                  <p>
                    Add {nudge.dish.name} ({formatINR(nudge.add)}) to unlock the
                    student discount. The final bill drops from{" "}
                    <b>{formatINR(nudge.from)}</b> to{" "}
                    <b>{formatINR(nudge.to)}</b>.
                  </p>
                  <button
                    className="primary-button full"
                    onClick={() => edit(nudge.dish, 1)}
                  >
                    + Add to Save {formatINR(nudge.saving)}
                  </button>
                </section>
              )}
              <section className="card bill-breakdown">
                <h2>Shared bill</h2>
                <PriceRow label="Subtotal" amount={result.bill.subtotal} />
                <PriceRow label="Service charge" amount={result.bill.service} />
                <PriceRow
                  label="Student discount"
                  amount={-result.bill.discount}
                  green
                />
                <PriceRow
                  label="GST on discounted amount"
                  amount={result.bill.gst}
                />
                <PriceRow
                  label="Final bill"
                  amount={result.bill.total}
                  strong
                />
                <PriceRow
                  label="Per person (estimate)"
                  amount={Math.round(result.bill.total / t.people)}
                />
              </section>
              {s.error && (
                <p className="warning" role="alert">
                  {s.error}
                </p>
              )}
              <button
                className="primary-button full"
                disabled={!result.valid || !!s.pending}
                onClick={() => setBookingOpen(true)}
              >
                <CalendarDays size={19} /> Reserve Table with This Plan{" "}
                <ArrowRight size={18} />
              </button>
            </>
          )}
        </>
      )}
      <Sheet
        open={!!swapId}
        onClose={() => setSwapId(null)}
        title="Swap dish"
        description="Choose another dish in the same category."
      >
        {selected &&
          allowed
            .filter(
              (d) =>
                d.category === selected.dish.category &&
                d.id !== selected.dish.id,
            )
            .map((d) => (
              <button
                className="dish-choice"
                key={d.id}
                onClick={() => swap(d)}
              >
                <DietMark diet={d.diet} />
                <span>{d.name}</span>
                <b>{formatINR(d.price)}</b>
                <Shuffle size={15} />
              </button>
            ))}
      </Sheet>
      <Sheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add to the table"
        description="Choose dishes from the sample menu."
      >
        {allowed.map((d) => (
          <div className="dish-choice" key={d.id}>
            <DietMark diet={d.diet} />
            <span>
              {d.name}
              <small>{formatINR(d.price)}</small>
            </span>
            <Stepper
              label={d.name}
              qty={lines.find((l) => l.dish.id === d.id)?.qty ?? 0}
              max={d.maxQty}
              onChange={(delta) => edit(d, delta)}
            />
          </div>
        ))}
      </Sheet>
      <Sheet
        open={bookingOpen}
        onClose={() => {
          if (!s.pending) setBookingOpen(false);
        }}
        title="Confirm mock reservation"
        description="Select an illustrative slot. No real booking will be made."
      >
        <h3>
          {v.name} · {t.people} guests
        </h3>
        <p className="muted">Estimated bill: {formatINR(result.bill.total)}</p>
        <div className="chips">
          {[
            ["18:30", "6:30 PM"],
            ["19:30", "7:30 PM"],
            ["20:00", "8:00 PM"],
          ].map(([id, label]) => (
            <button
              disabled={!!s.pending}
              className={slot === id ? "selected" : ""}
              key={id}
              onClick={() => setSlot(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {s.error && (
          <p className="warning" role="alert">
            {s.error}
          </p>
        )}
        <button
          className="primary-button full"
          disabled={!!s.pending}
          onClick={async () => {
            if (await s.reserve(slot)) {
              setBookingOpen(false);
              nav("/dineout/confirmation");
            }
          }}
        >
          {s.pending ? "Reserving…" : "Confirm reservation (demo)"}
        </button>
      </Sheet>
    </div>
  );
}
export function TableConfirmation() {
  const s = useAppStore(),
    nav = useNavigate(),
    b = s.lastBooking;
  return (
    <div className="confirmation">
      <div className="confirmation-icon">
        <CheckCircle2 size={46} />
      </div>
      <h1>Table reserved!</h1>
      <p>
        Mock reservation successful. No real booking or charge has occurred.
      </p>
      {b && (
        <section className="card">
          <h2>{b.venue}</h2>
          <p>
            {b.guests} guests · {b.slot}
          </p>
          <b className="display-amount">{formatINR(b.total)}</b>
          <p>Estimated table bill</p>
          <div className="confirmation-code">{b.id}</div>
        </section>
      )}
      <button className="primary-button full" onClick={() => nav("/dineout")}>
        Back to Dineout <ArrowRight size={17} />
      </button>
    </div>
  );
}
