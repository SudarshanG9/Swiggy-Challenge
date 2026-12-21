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
  PROFILES,
  evaluateEdit,
  solveTable,
  type TableOption,
} from "../../lib/tableSolver.ts";
import { dietAllowed, discountNudge } from "../../lib/pricing.ts";
import type { Dish, Diet3, DineoutVenue, Line } from "../../lib/types.ts";
import {
  BackTitle,
  DietMark,
  Stepper,
  PriceRow,
  Shimmer,
  StatusPanel,
} from "../common/Primitives";
import { Sheet } from "../common/Sheet";
import { ReservationSheet } from "../dineout/ReservationSheet";
import TableSolverWorker from "../../lib/tableSolver.worker.ts?worker&inline";
export default function TableBudget() {
  const { venueId } = useParams(),
    nav = useNavigate(),
    s = useAppStore(),
    v = s.venues.find((v) => v.id === venueId);
  if (!v)
    return s.catalogStatus === "loading" || s.catalogStatus === "idle" ? (
      <Shimmer />
    ) : (
      <StatusPanel
        title="Venue unavailable"
        description="Choose another venue."
        onRetry={() => nav("/dineout")}
      />
    );
  const booking = s.lastBooking;
  if (
    !booking ||
    booking.venueId !== v.id ||
    (s.table.venueId === v.id && s.table.people !== booking.guests)
  )
    return (
      <TableReservation key={v.id} venue={v} initialGuests={s.table.people} />
    );
  return <TableMealPlanner key={booking.id} venue={v} booking={booking} />;
}

function TableReservation({
  venue,
  initialGuests,
}: {
  venue: DineoutVenue;
  initialGuests: number;
}) {
  const [guests, setGuests] = useState(initialGuests);
  const [bookingOpen, setBookingOpen] = useState(false);
  return (
    <div className="table-content">
      <BackTitle title="Table Budget" to={"/dineout/" + venue.id} />
      <div className="table-heading">
        <h1>{venue.name}</h1>
        <p>Reserve your table to start choosing dishes.</p>
      </div>
      <section className="card table-controls">
        <div className="flex-between people-control">
          <span>
            <Users size={18} /> <b>Guests</b>
          </span>
          <div className="stepper">
            <button
              aria-label="Fewer guests"
              disabled={guests <= 1}
              onClick={() => setGuests((n) => n - 1)}
            >
              <Minus size={16} />
            </button>
            <span>{guests}</span>
            <button
              aria-label="More guests"
              disabled={guests >= 8}
              onClick={() => setGuests((n) => n + 1)}
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
        <button
          className="primary-button full"
          onClick={() => setBookingOpen(true)}
        >
          <CalendarDays size={19} /> Book Table <ArrowRight size={18} />
        </button>
      </section>
      <ReservationSheet
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        venueId={venue.id}
        venueName={venue.name}
        guests={guests}
      />
    </div>
  );
}

function TableMealPlanner({
  venue: v,
  booking,
}: {
  venue: DineoutVenue;
  booking: { id: string; guests: number; slot: string };
}) {
  const nav = useNavigate(),
    s = useAppStore(),
    t = s.table;
  const [options, setOptions] = useState<TableOption[]>([]),
    [loading, setLoading] = useState(true),
    [custom, setCustom] = useState(false),
    [selectedId, setSelectedId] = useState<string | null>(null),
    [alternativesOpen, setAlternativesOpen] = useState(false),
    [swapId, setSwapId] = useState<string | null>(null),
    [addOpen, setAddOpen] = useState(false);
  const [amount, setAmount] = useState(String(t.budget / 100));
  const [budgetError, setBudgetError] = useState("");
  useEffect(() => setAmount(String(t.budget / 100)), [t.budget]);
  useEffect(() => {
    if (t.venueId !== v.id)
      s.setTable({
        venueId: v.id,
        people: booking.guests,
        lines: [],
        profile: null,
      });
  }, [v.id, t.venueId, booking.guests, s.setTable]);
  const params = useMemo(
    () => ({
      budget: t.budget,
      people: booking.guests,
      diet: t.diet,
      cfg: v.dineIn,
    }),
    [v.dineIn, t.budget, booking.guests, t.diet],
  );
  useEffect(() => {
    if (t.venueId !== v.id) return;
    const savedTable = useAppStore.getState().table;
    const keepCustom =
      savedTable.profile === null && savedTable.lines.length > 0;
    setLoading(true);
    setOptions([]);
    setCustom(keepCustom);
    setSelectedId(null);
    setAlternativesOpen(false);
    let cancelled = false;
    let worker: Worker | undefined;
    const finish = (results: TableOption[]) => {
      if (cancelled) return;
      setOptions(results);
      setLoading(false);
      if (keepCustom) return;
      const first = results[0];
      setSelectedId(first?.id ?? null);
      s.setTable({
        profile: first?.profile ?? null,
        lines: first?.lines ?? [],
      });
    };
    try {
      worker = new TableSolverWorker();
      worker.onmessage = (e: MessageEvent<TableOption[]>) => {
        worker?.terminate();
        finish(e.data);
      };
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
    };
  }, [v, params, t.venueId, s.setTable]);
  if (t.venueId !== v.id) return <Shimmer />;
  const result = evaluateEdit(t.lines, params),
    nudge = discountNudge(t.lines, v.menu, params);
  const canNudge =
    nudge && evaluateEdit(changeLine(t.lines, nudge.dish, 1), params).valid;
  const selected = t.lines.find((l) => l.dish.id === swapId);
  const allowed = v.menu.filter((d) => dietAllowed(d, t.diet));
  const replacements = selected
    ? allowed.filter(
        (dish) =>
          dish.category === selected.dish.category &&
          dish.id !== selected.dish.id &&
          (t.lines.find((line) => line.dish.id === dish.id)?.qty ?? 0) +
            selected.qty <=
            dish.maxQty,
      )
    : [];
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
    if (!Number.isSafeInteger(value) || value < 100 || value > 100000000) {
      setAmount(String(t.budget / 100));
      setBudgetError("Enter a budget from ₹1 to ₹10,00,000.");
      return;
    }
    setAmount(String(value / 100));
    setBudgetError("");
    if (value !== t.budget) s.setTable({ budget: value });
  }
  const choose = (o: TableOption) => {
    setCustom(false);
    setSelectedId(o.id);
    setAlternativesOpen(false);
    s.setTable({ profile: o.profile, lines: structuredClone(o.lines) });
  };
  const lines: Line[] = t.lines;
  const profiles = PROFILES.filter((profile) =>
    options.some((o) => o.profile === profile),
  );
  const alternatives = options.filter((o) => o.profile === t.profile);
  const selectedOption = alternatives.find((o) => o.id === selectedId);
  const edited =
    !!selectedOption &&
    (lines.length !== selectedOption.lines.length ||
      lines.some(
        (l) =>
          !selectedOption.lines.some(
            (o) => o.dish.id === l.dish.id && o.qty === l.qty,
          ),
      ));
  return (
    <div className="table-content">
      <BackTitle title="Table Budget" to={"/dineout/" + v.id} />
      <div className="table-heading">
        <span className="eyebrow">GROUP PLAN</span>
        <h1>{v.name}</h1>
        <p>
          Table reserved for {booking.guests} guests at {booking.slot}.
        </p>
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
            inputMode="decimal"
            min="1"
            max="1000000"
            step="0.01"
            value={amount}
            aria-describedby={budgetError ? "table-budget-error" : undefined}
            onChange={(e) => {
              setAmount(e.target.value);
              setBudgetError("");
            }}
            onBlur={() => setBudget(rupees(Number(amount)))}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
        </div>
        {budgetError && (
          <p id="table-budget-error" className="warning small" role="status">
            {budgetError}
          </p>
        )}
        <div className="chips">
          {[800, 1200, 1500, 2000].map((x) => (
            <button
              className={t.budget === rupees(x) ? "selected" : ""}
              aria-pressed={t.budget === rupees(x)}
              key={x}
              onClick={() => setBudget(rupees(x))}
            >
              {formatINR(rupees(x))}
            </button>
          ))}
        </div>
        <p className="field-label">Food preferences</p>
        <div className="segmented">
          {(["veg", "nonveg", "mixed"] as Diet3[]).map((d) => (
            <button
              key={d}
              className={t.diet === d ? "selected" : ""}
              aria-pressed={t.diet === d}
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
            {profiles.map((profile) => (
              <button
                className={!custom && t.profile === profile ? "selected" : ""}
                key={profile}
                aria-pressed={!custom && t.profile === profile}
                onClick={() =>
                  choose(options.find((o) => o.profile === profile)!)
                }
              >
                {profile}
              </button>
            ))}
            <button
              className={custom ? "selected" : ""}
              aria-pressed={custom}
              onClick={() => {
                if (custom) return;
                setCustom(true);
                setSelectedId(null);
                setAlternativesOpen(false);
                s.setTable({ profile: null, lines: [] });
              }}
            >
              Custom
            </button>
          </div>
          {!options.length && !custom && (
            <StatusPanel
              title="No complete plan within this budget"
              description="Increase the budget, change food preferences, or build a custom basket."
            />
          )}
          {profiles.length > 0 && profiles.length < 3 && !custom && (
            <p className="small muted">
              Only {profiles.length} recommendation{" "}
              {profiles.length === 1 ? "category has" : "categories have"}{" "}
              genuinely distinct plans within these constraints.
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
              {!custom && selectedOption && (
                <>
                  {edited ? (
                    <p className="small muted">
                      Edited recommendation · coverage and totals recalculated.
                    </p>
                  ) : (
                    selectedOption.reasons.map((reason) => (
                      <p className="reason" key={reason}>
                        <CheckCircle2 size={16} />
                        {reason}
                      </p>
                    ))
                  )}
                  <section className="alternative-section">
                    <div className="flex-between">
                      <span className="small muted">
                        Option{" "}
                        {alternatives.findIndex((o) => o.id === selectedId) + 1}{" "}
                        of {alternatives.length}
                      </span>
                      {alternatives.length > 1 && (
                        <button
                          className="text-button"
                          aria-expanded={alternativesOpen}
                          onClick={() => setAlternativesOpen((x) => !x)}
                        >
                          {alternativesOpen
                            ? "Hide alternatives"
                            : "View alternatives"}{" "}
                          ({alternatives.length - 1})
                        </button>
                      )}
                    </div>
                    {alternativesOpen && (
                      <div className="alternative-list">
                        {alternatives.map((o, i) => (
                          <button
                            key={o.id}
                            className={
                              "alternative-card " +
                              (o.id === selectedId ? "selected" : "")
                            }
                            aria-label={
                              "Choose option " +
                              (i + 1) +
                              " · " +
                              formatINR(o.bill.total)
                            }
                            aria-pressed={o.id === selectedId}
                            onClick={() => choose(o)}
                          >
                            <div className="flex-between">
                              <b>
                                Option {i + 1}
                                {o.id === selectedId ? " · selected" : ""}
                              </b>
                              <strong>{formatINR(o.bill.total)}</strong>
                            </div>
                            <small>
                              {formatINR(Math.round(o.bill.total / t.people))}{" "}
                              per person
                            </small>
                            <p>
                              {o.lines
                                .map((l) => l.qty + " × " + l.dish.name)
                                .join(" · ")}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}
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
                onClick={() => {
                  if (s.confirmTableMeal(booking.id))
                    nav("/dineout/confirmation");
                }}
              >
                <CheckCircle2 size={19} /> Confirm meal selection{" "}
                <ArrowRight size={18} />
              </button>
            </>
          )}
        </>
      )}
      <Sheet
        open={!!selected}
        onClose={() => setSwapId(null)}
        title="Swap dish"
        description="Choose another dish in the same category."
      >
        {replacements.length === 0 && (
          <p className="small muted">
            No replacements are available for this quantity.
          </p>
        )}
        {replacements.map((d) => (
          <button className="dish-choice" key={d.id} onClick={() => swap(d)}>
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
    </div>
  );
}
export function TableConfirmation() {
  const s = useAppStore(),
    nav = useNavigate(),
    b = s.lastBooking;
  if (!b)
    return (
      <StatusPanel
        title="No reservation to confirm"
        description="Your reservation will appear here after booking."
        actionLabel="Back to Dineout"
        onRetry={() => nav("/dineout")}
      />
    );
  return (
    <div className="confirmation">
      <div className="confirmation-icon">
        <CheckCircle2 size={46} />
      </div>
      <h1>Table reserved!</h1>
      <p>
        Mock reservation successful. No real booking or charge has occurred.
      </p>
      <section className="card">
        <h2>{b.venue}</h2>
        <p>
          {b.guests} guests · {b.slot}
        </p>
        {b.meal && (
          <div>
            <h3>Meal selection saved</h3>
            <ul>
              {b.meal.map(({ dishId, name, qty }) => (
                <li key={dishId}>
                  {qty} × {name}
                </li>
              ))}
            </ul>
          </div>
        )}
        {b.total !== null ? (
          <>
            <b className="display-amount">{formatINR(b.total)}</b>
            <p>Estimated table bill</p>
            {b.meal && (
              <p>{formatINR(Math.round(b.total / b.guests))} per person</p>
            )}
          </>
        ) : (
          <p>
            Your table is reserved. You can choose dishes now or at the
            restaurant.
          </p>
        )}
        <div className="confirmation-code">{b.id}</div>
      </section>
      {b.venueId && !b.meal && (
        <button
          className="primary-button full"
          onClick={() => {
            if (s.table.venueId !== b.venueId || s.table.people !== b.guests)
              s.setTable({
                venueId: b.venueId,
                people: b.guests,
                lines: [],
                profile: null,
              });
            nav("/dineout/table/" + b.venueId);
          }}
        >
          Choose dishes <ArrowRight size={17} />
        </button>
      )}
      <button
        className={
          b.venueId && !b.meal ? "secondary-button full" : "primary-button full"
        }
        onClick={() => nav("/dineout")}
      >
        Done
      </button>
    </div>
  );
}
