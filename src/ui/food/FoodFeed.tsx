import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Search,
  ArrowUpRight,
  CheckCircle2,
  SlidersHorizontal,
  X,
  Sparkles,
  Clock3,
} from "lucide-react";
import { useAppStore, selectFoodFeed } from "../../store/index.ts";
import { formatINR } from "../../lib/money.ts";
import { FoodPhoto, Rating, Shimmer, StatusPanel } from "../common/Primitives";
import { useSheet } from "../common/useSheet";
import { FoodFiltersSheet } from "./FoodFiltersSheet";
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
      remove: () =>
        s.updateFilter({
          cap: undefined,
          capBasis: undefined,
          strictCap: undefined,
        }),
    });
  if (f.minRating !== undefined)
    pills.push({
      label: `${f.minRating.toFixed(1)}+ rating`,
      remove: () => s.updateFilter({ minRating: undefined }),
    });
  if (f.useBudget)
    pills.push({
      label: "Budget-aware",
      remove: () => s.updateFilter({ useBudget: undefined }),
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
    { sheet, openSheet, closeSheet } = useSheet(),
    [searchParams, setSearchParams] = useSearchParams(),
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
  const budgetAware = s.budget.on && s.budget.configured;
  const constrained = budgetAware || s.filters.cap !== undefined;
  const results = selectFoodFeed(s).filter(
    ({ r }) =>
      !query ||
      [r.name, ...r.cuisines, ...r.menu.map((d) => d.name)].some((t) =>
        t.toLowerCase().includes(query.toLowerCase()),
      ),
  );
  const visibleFitOnly = constrained && fitOnly;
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
      <div className="filter-row">
        <button
          className="chip"
          aria-haspopup="dialog"
          onClick={() => openSheet("filters")}
        >
          <SlidersHorizontal size={16} /> Filters
        </button>
        <button
          className={"chip " + (s.filters.diet === "veg" ? "selected" : "")}
          aria-pressed={s.filters.diet === "veg"}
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
          aria-pressed={s.filters.tags.includes("high_protein")}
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
        {constrained && (
          <button
            className={"chip " + (fitOnly ? "selected" : "")}
            aria-pressed={fitOnly}
            onClick={() => setFitOnly((v) => !v)}
          >
            Budget picks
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
        <h2>{constrained ? "Recommended near you" : "Restaurants near you"}</h2>
        {constrained && <span className="muted small">{fitting} matching</span>}
      </div>
      {s.catalogStatus === "loading" || s.catalogStatus === "idle" ? (
        <Shimmer />
      ) : s.catalogStatus === "error" ? (
        <StatusPanel
          title="Menus couldn't load"
          description={s.catalogError}
          onRetry={s.loadCatalog}
        />
      ) : results.length === 0 || (visibleFitOnly && fitting === 0) ? (
        <StatusPanel
          title="No matching restaurants"
          description="Try clearing a search filter or browse all restaurants."
          actionLabel="Clear filters"
          onRetry={() => {
            s.clearFilters();
            setQuery("");
            setFitOnly(false);
          }}
        />
      ) : (
        <div className="restaurant-list">
          {results
            .filter((x) => !visibleFitOnly || x.status?.kind === "fits")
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
                {constrained && status?.kind === "fits" && meal && (
                  <button
                    className="fit-footer"
                    onClick={() => nav("/food/" + r.id)}
                  >
                    <CheckCircle2 size={19} />
                    <span>
                      <b>
                        {formatINR(meal.total)}{" "}
                        <span className="budget-fit-label">
                          · {budgetAware ? "Within budget" : "Within request"}
                        </span>
                      </b>
                      <small>
                        {meal.dishes.map((d) => d.name).join(" + ")}
                      </small>
                    </span>
                  </button>
                )}
                {status?.kind === "over" && meal && (
                  <div className="over-footer">
                    <span>
                      Outside{" "}
                      {budgetAware
                        ? "current budget or filters"
                        : "your request"}
                    </span>
                    <small>
                      {formatINR(meal.total)} ·{" "}
                      {meal.dishes.map((d) => d.name).join(" + ")}
                    </small>
                  </div>
                )}
                {!constrained && r.offer && (
                  <div className="offer-footer">
                    <Sparkles size={14} />
                    {r.offer.label}
                  </div>
                )}
              </article>
            ))}
        </div>
      )}
      {sheet === "filters" && <FoodFiltersSheet onClose={closeSheet} />}
    </div>
  );
}
function UtensilIcon() {
  return <Sparkles size={24} />;
}
