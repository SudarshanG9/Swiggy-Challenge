import { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Search, CheckCircle2, ArrowRight, Clock3 } from "lucide-react";
import {
  useAppStore,
  selectBudget,
  selectDeliveryConfig,
} from "../../store/index.ts";
import {
  availableForMeal,
  cheapestCompleteMeal,
  dishPrice,
} from "../../lib/fitsFilter.ts";
import { formatINR } from "../../lib/money.ts";
import { effectiveCap } from "../../lib/constraints/apply.ts";
import {
  BackTitle,
  FoodPhoto,
  Rating,
  DietMark,
  Stepper,
  Shimmer,
  StatusPanel,
} from "../common/Primitives";
export default function MenuScreen() {
  const { restaurantId } = useParams(),
    s = useAppStore(),
    nav = useNavigate(),
    [search, setSearch] = useState(""),
    [vegOnly, setVegOnly] = useState(false);
  const r = s.restaurants.find((r) => r.id === restaurantId),
    summary = selectBudget(s);
  const meal = useMemo(
    () =>
      r ? cheapestCompleteMeal(r, s.filters, selectDeliveryConfig(s)) : null,
    [r, s.filters, s.studentRewards],
  );
  const cap = effectiveCap(s.filters, s.budget.on ? summary.cap : undefined);
  if (!r)
    return s.catalogStatus === "loading" || s.catalogStatus === "idle" ? (
      <Shimmer />
    ) : (
      <StatusPanel
        title="Restaurant not found"
        description="Return to the food feed."
        onRetry={() => nav("/food")}
      />
    );
  const otherCart = s.cart && s.cart.restaurantId !== r.id;
  function add(id: string, delta: number) {
    if (
      otherCart &&
      delta > 0 &&
      !window.confirm(
        "Start a new cart for " +
          r!.name +
          "? This replaces the current demo cart.",
      )
    )
      return;
    s.addDish(r!.id, id, delta);
  }
  function addMeal() {
    if (!meal) return;
    if (
      otherCart &&
      !window.confirm("Replace the current demo cart with this meal?")
    )
      return;
    s.setMeal(
      r!.id,
      meal.dishes.map((d) => d.id),
    );
  }
  const list = r.menu.filter(
    (d) =>
      availableForMeal(d, s.filters) &&
      (!vegOnly || d.diet === "veg") &&
      d.name.toLowerCase().includes(search.toLowerCase()),
  );
  const categories = [...new Set(list.map((d) => d.category))];
  return (
    <div className="menu-content">
      <BackTitle title="Restaurant menu" to="/food" />
      <section className="menu-hero">
        <FoodPhoto image={r.image} />
        <div className="menu-heading">
          <div className="flex-between">
            <h1>{r.name}</h1>
            <Rating rating={r.rating} />
          </div>
          <p>{r.cuisines.join(" · ")}</p>
          <small>
            <Clock3 size={14} /> {r.etaMin.join("–")} min · {r.area}
          </small>
        </div>
      </section>
      {meal && cap !== undefined && (
        <section className="meal-suggestion">
          <div className="flex-between">
            <span className="pill success">
              <CheckCircle2 size={14} /> Suggested complete meal
            </span>
            <b>{formatINR(meal.total)} all-in</b>
          </div>
          <h3>{meal.dishes.map((d) => d.name).join(" + ")}</h3>
          <p>Includes delivery, packaging, GST and platform fees.</p>
          <button className="primary-button" onClick={addMeal}>
            Add suggested meal <ArrowRight size={16} />
          </button>
        </section>
      )}
      {otherCart && (
        <p className="warning">
          You have a cart from another restaurant. Adding here will replace it
          after confirmation.
        </p>
      )}
      <div className="search-field">
        <Search size={18} />
        <input
          placeholder="Search menu"
          aria-label="Search menu"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {s.filters.mealTime && (
        <div className="flex-between">
          <p className="small muted">Showing {s.filters.mealTime} menu items</p>
          <button
            className="text-button"
            onClick={() => s.updateFilter({ mealTime: undefined })}
          >
            Show full menu
          </button>
        </div>
      )}
      <button
        className={"chip " + (vegOnly ? "selected" : "")}
        onClick={() => setVegOnly((v) => !v)}
      >
        Veg only
      </button>
      {list.length === 0 ? (
        <StatusPanel
          title="No dishes found"
          description="Try another search or show the full menu."
        />
      ) : (
        categories.map((cat) => (
          <section className="menu-section" key={cat}>
            <h2>{cat[0].toUpperCase() + cat.slice(1)}s</h2>
            {list
              .filter((d) => d.category === cat)
              .map((d) => {
                const qty =
                  s.cart?.restaurantId === r.id
                    ? (s.cart.items.find((i) => i.dishId === d.id)?.qty ?? 0)
                    : 0;
                return (
                  <article className="dish-row" key={d.id}>
                    <div>
                      <div className="dish-flags">
                        <DietMark diet={d.diet} />
                        {d.tags.includes("bestseller") && (
                          <span className="bestseller">Bestseller</span>
                        )}
                      </div>
                      <h3>{d.name}</h3>
                      <b>{formatINR(dishPrice(d))}</b>
                      {d.tags.includes("high_protein") && (
                        <small className="muted block">
                          High protein · menu estimate
                        </small>
                      )}
                    </div>
                    <Stepper
                      qty={qty}
                      max={d.maxQty}
                      label={d.name}
                      onChange={(delta) => add(d.id, delta)}
                      disabled={!!s.pending}
                    />
                  </article>
                );
              })}
          </section>
        ))
      )}
    </div>
  );
}
