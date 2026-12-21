import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Search,
  ArrowUpRight,
  CheckCircle2,
  SlidersHorizontal,
  X,
  Wallet,
  Sparkles,
  Clock3,
} from "lucide-react";
import {
  useAppStore,
  selectBudget,
  selectDeliveryConfig,
} from "../../store/index.ts";
import { rankFeed } from "../../lib/fitsFilter.ts";
import { effectiveCap } from "../../lib/constraints/apply.ts";
import { formatINR } from "../../lib/money.ts";
import { FoodPhoto, Rating, Shimmer, StatusPanel } from "../common/Primitives";
import { useSheet } from "../common/useSheet";
export function ConstraintPills() {
  const s = useAppStore(),
    f = s.filters;
  const pills: { label: string; remove: () => void }[] = [];
  if (f.diet)
    pills.push({
      label:
        f.diet === "veg" ? "Veg" : f.diet === "nonveg" ? "Non-veg" : "Mixed",
      remove: () => s.updateFilter({ diet: undefined }),
    });
  if (f.cuisine)
    pills.push({
      label: f.cuisine,
      remove: () => s.updateFilter({ cuisine: undefined }),
    });
  for (const tag of f.tags)
    pills.push({
      label:
        tag === "high_protein"
          ? "High Protein"
          : tag === "light"
            ? "Light"
            : tag,
      remove: () => s.updateFilter({ tags: f.tags.filter((t) => t !== tag) }),
    });
  if (f.mealTime)
    pills.push({
      label: f.mealTime,
      remove: () => s.updateFilter({ mealTime: undefined }),
    });
  if (f.cap !== undefined)
    pills.push({
      label:
        "Cap: " + formatINR(f.cap) + (f.capBasis === "menu" ? " menu" : ""),
      remove: () => s.updateFilter({ cap: undefined, capBasis: undefined }),
    });
  if (f.useAllowance)
    pills.push({
      label: "Pacing allowance",
      remove: () => s.updateFilter({ useAllowance: undefined }),
    });
  return pills.length > 0 ? (
    <div className="constraint-pills" aria-label="Applied constraints">
      {pills.map((p) => (
        <button
          key={p.label}
          className="pill removable"
          onClick={p.remove}
          aria-label={"Remove " + p.label}
        >
          {p.label}
          <X size={13} />
        </button>
      ))}
      <button className="text-button" onClick={s.clearFilters}>
        Clear all
      </button>
    </div>
  ) : null;
}
export default function FoodFeed() {
  const s = useAppStore(),
    nav = useNavigate(),
    { openSheet } = useSheet(),
    [searchParams, setSearchParams] = useSearchParams(),
    summary = selectBudget(s),
    [fitOnly, setFitOnly] = useState(false);
  const query = searchParams.get("q") ?? "";
  const setQuery = (value: string) =>
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params);
        if (value) next.set("q", value);
        else next.delete("q");
        return next;
      },
      { replace: true },
    );
  const cap = effectiveCap(s.filters, s.budget.on ? summary.cap : undefined);
  const results = useMemo(
    () =>
      rankFeed(
        s.restaurants.filter(
          (r) =>
            !query ||
            [r.name, ...r.cuisines, ...r.menu.map((d) => d.name)].some((t) =>
              t.toLowerCase().includes(query.toLowerCase()),
            ),
        ),
        s.filters,
        selectDeliveryConfig(s),
        cap,
      ),
    [s.restaurants, s.filters, s.studentRewards, query, cap],
  ); // derived from the shared catalog and current constraints
  const fitting = results.filter((r) => r.status?.kind === "fits").length;
  return (
    <div className="food-content">
      <div className="page-heading">
        <div>
          <span className="eyebrow">FOOD DELIVERY</span>
          <h1>Find your next meal</h1>
        </div>
        <span className="page-heading-icon">
          <UtensilIcon />
        </span>
      </div>
      <div className="search-field">
        <Search size={19} />
        <input
          aria-label="Search restaurants or dishes"
          placeholder="Search restaurants or dishes"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {s.budget.on && s.budget.configured && (
        <section className="budget-strip">
          <div>
            <Wallet size={18} />
            <b>
              {summary.capType} Cap: {formatINR(summary.cap)} all-in
            </b>
          </div>
          <p>
            {summary.ordersLeft} orders left · {summary.pace}
          </p>
          {summary.state === "exhausted" && (
            <p className="warning">
              Budget exhausted.{" "}
              <button
                className="text-button"
                onClick={() => openSheet("spend")}
              >
                Change plan
              </button>
            </p>
          )}
        </section>
      )}
      <div className="filter-row">
        <button className="chip" onClick={() => openSheet("assistant")}>
          <SlidersHorizontal size={16} /> Filters
        </button>
        <button
          className={"chip " + (s.filters.diet === "veg" ? "selected" : "")}
          onClick={() =>
            s.updateFilter({
              diet: s.filters.diet === "veg" ? undefined : "veg",
            })
          }
        >
          Veg
        </button>
        <button
          className={
            "chip " +
            (s.filters.tags.includes("high_protein") ? "selected" : "")
          }
          onClick={() =>
            s.updateFilter({
              tags: s.filters.tags.includes("high_protein")
                ? s.filters.tags.filter((t) => t !== "high_protein")
                : [...s.filters.tags, "high_protein"],
            })
          }
        >
          High protein
        </button>
        {cap !== undefined && (
          <button
            className={"chip " + (fitOnly ? "selected" : "")}
            onClick={() => setFitOnly((v) => !v)}
          >
            Under cap
          </button>
        )}
      </div>
      <div className="filter-row" aria-label="Meal categories">
        {(["breakfast", "lunch", "dinner", "snack"] as const).map(
          (mealTime) => (
            <button
              key={mealTime}
              className={
                "chip " + (s.filters.mealTime === mealTime ? "selected" : "")
              }
              aria-pressed={s.filters.mealTime === mealTime}
              onClick={() =>
                s.updateFilter({
                  mealTime:
                    s.filters.mealTime === mealTime ? undefined : mealTime,
                })
              }
            >
              {mealTime[0].toUpperCase() + mealTime.slice(1)}
            </button>
          ),
        )}
      </div>
      <ConstraintPills />
      <div className="section-heading">
        <h2>
          {cap !== undefined
            ? fitting + " places fit your cap"
            : "Restaurants near you"}
        </h2>
        {cap !== undefined && (
          <span className="muted small">All-in estimates</span>
        )}
      </div>
      {s.catalogStatus === "loading" || s.catalogStatus === "idle" ? (
        <Shimmer />
      ) : s.catalogStatus === "error" ? (
        <StatusPanel
          title="Menus couldn't load"
          description={s.catalogError}
          onRetry={s.loadCatalog}
        />
      ) : results.length === 0 || (fitOnly && fitting === 0) ? (
        <StatusPanel
          title="No matching restaurants"
          description="Try clearing a constraint or increasing your spending cap."
          onRetry={() => {
            s.clearFilters();
            setQuery("");
            setFitOnly(false);
          }}
        />
      ) : (
        <div className="restaurant-list">
          {results
            .filter((x) => !fitOnly || x.status?.kind === "fits")
            .map(({ r, meal, status }) => (
              <article className="restaurant-card" key={r.id}>
                <button
                  className="restaurant-link"
                  onClick={() => nav("/food/" + r.id)}
                >
                  <FoodPhoto image={r.image} />
                  <div className="restaurant-details">
                    <div className="flex-between">
                      <h3>{r.name}</h3>
                      <Rating rating={r.rating} />
                    </div>
                    <div className="restaurant-meta">
                      <Clock3 size={12} /> {r.etaMin.join("–")} min{" "}
                      <span>·</span> {r.area}
                    </div>
                    <p>
                      {r.cuisines.join(" · ")} <span>·</span>{" "}
                      {formatINR(r.costForOne)} for one
                    </p>
                    <span className="restaurant-open">
                      Explore menu <ArrowUpRight size={15} />
                    </span>
                  </div>
                </button>
                {cap !== undefined && status?.kind === "fits" && meal && (
                  <button
                    className="fit-footer"
                    onClick={() => nav("/food/" + r.id)}
                  >
                    <CheckCircle2 size={19} />
                    <span>
                      <b>
                        Fits your {formatINR(cap)} cap · {formatINR(meal.total)}{" "}
                        all-in
                      </b>
                      <small>
                        {meal.dishes.map((d) => d.name).join(" + ")}
                      </small>
                    </span>
                  </button>
                )}
                {status?.kind === "over" && meal && (
                  <div className="over-footer">
                    <span>{formatINR(status.by)} over current cap</span>
                    <small>
                      {formatINR(meal.total)} all-in ·{" "}
                      {meal.dishes.map((d) => d.name).join(" + ")}
                    </small>
                  </div>
                )}
                {cap === undefined && r.offer && (
                  <div className="offer-footer">
                    <Sparkles size={14} />
                    {r.offer.label}
                  </div>
                )}
              </article>
            ))}
        </div>
      )}
    </div>
  );
}
function UtensilIcon() {
  return <Sparkles size={24} />;
}
