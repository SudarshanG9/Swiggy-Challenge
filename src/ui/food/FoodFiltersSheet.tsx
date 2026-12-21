import { useState } from "react";
import { useAppStore } from "../../store/index.ts";
import { rupees } from "../../lib/money.ts";
import type { Diet3, Filters, MealTime } from "../../lib/types.ts";
import { Sheet } from "../common/Sheet";

export function FoodFiltersSheet({ onClose }: { onClose: () => void }) {
  const { filters, restaurants, setFilters } = useAppStore();
  const [draft, setDraft] = useState<Filters>(filters);
  const [price, setPrice] = useState(
    filters.cap === undefined ? "" : String(filters.cap / 100),
  );
  const cuisines = [
    ...new Set(restaurants.flatMap(({ cuisines }) => cuisines)),
  ].sort((a, b) => a.localeCompare(b));
  const activeCuisine =
    cuisines.find(
      (cuisine) => cuisine.toLowerCase() === draft.cuisine?.toLowerCase(),
    ) ??
    draft.cuisine ??
    "";
  const cap = price === "" ? undefined : rupees(Number(price));
  const validPrice =
    cap === undefined || (Number.isSafeInteger(cap) && cap > 0);
  const basis = draft.capBasis === "menu" ? "menu" : "allin";
  function apply() {
    if (!validPrice) return;
    setFilters({
      ...draft,
      cap,
      capBasis: cap === undefined ? undefined : basis,
      strictCap: cap !== undefined,
    });
    onClose();
  }
  return (
    <Sheet
      open
      onClose={onClose}
      title="Filters"
      description="Refine your restaurant and menu results."
      footer={
        <div className="food-filter-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => {
              setDraft({ tags: [] });
              setPrice("");
            }}
          >
            Clear all
          </button>
          <button
            className="primary-button"
            type="submit"
            form="food-filter-form"
            disabled={!validPrice}
          >
            Apply filters
          </button>
        </div>
      }
    >
      <form
        id="food-filter-form"
        className="food-filter-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          apply();
        }}
      >
        <label>
          Cuisine
          <select
            value={activeCuisine}
            onChange={({ target }) =>
              setDraft({ ...draft, cuisine: target.value || undefined })
            }
          >
            <option value="">All cuisines</option>
            {activeCuisine && !cuisines.includes(activeCuisine) && (
              <option>{activeCuisine}</option>
            )}
            {cuisines.map((cuisine) => (
              <option key={cuisine}>{cuisine}</option>
            ))}
          </select>
        </label>
        <label>
          Food preference
          <select
            value={draft.diet ?? ""}
            onChange={({ target }) =>
              setDraft({
                ...draft,
                diet: (target.value || undefined) as Diet3 | undefined,
              })
            }
          >
            <option value="">Any</option>
            <option value="veg">Vegetarian</option>
            <option value="nonveg">Includes non-vegetarian items</option>
            {draft.diet === "mixed" && <option value="mixed">Mixed</option>}
          </select>
        </label>
        <div className="food-filter-grid">
          <label>
            Meal time
            <select
              value={draft.mealTime ?? ""}
              onChange={({ target }) =>
                setDraft({
                  ...draft,
                  mealTime: (target.value || undefined) as MealTime | undefined,
                })
              }
            >
              <option value="">Any time</option>
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snack">Snack</option>
            </select>
          </label>
          <label>
            Minimum rating
            <select
              value={draft.minRating ?? ""}
              onChange={({ target }) =>
                setDraft({
                  ...draft,
                  minRating: target.value ? Number(target.value) : undefined,
                })
              }
            >
              <option value="">Any rating</option>
              <option value="4">4.0 or higher</option>
              <option value="4.5">4.5 or higher</option>
            </select>
          </label>
        </div>
        <label>
          {basis === "menu"
            ? "Maximum menu subtotal (₹)"
            : "Maximum total including fees (₹)"}
          <input
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            placeholder="No limit"
            aria-invalid={!validPrice}
            aria-describedby={!validPrice ? "food-price-error" : undefined}
            value={price}
            onChange={({ target }) => setPrice(target.value)}
          />
        </label>
        {!validPrice && (
          <p className="warning small" id="food-price-error">
            Enter a price above ₹0.
          </p>
        )}
        {draft.tags.length > 0 && (
          <fieldset className="food-filter-tags">
            <legend>Menu tags</legend>
            <div className="filter-row">
              {draft.tags.map((tag) => (
                <button
                  className="chip selected"
                  type="button"
                  key={tag}
                  aria-label={"Remove " + tag.replaceAll("_", " ")}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      tags: draft.tags.filter((item) => item !== tag),
                    })
                  }
                >
                  {tag.replaceAll("_", " ")} ×
                </button>
              ))}
            </div>
          </fieldset>
        )}
      </form>
    </Sheet>
  );
}
