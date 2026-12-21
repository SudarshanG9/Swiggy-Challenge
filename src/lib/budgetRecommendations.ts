import { CONFIG } from "../data/config.ts";
import { completeMeals, fitStatus, type Meal } from "./fitsFilter.ts";
import type {
  BudgetPreference,
  DeliveryConfig,
  DeliveryRestaurant,
  Filters,
  Paise,
} from "./types.ts";

export const PREFERENCE_LABELS: Record<BudgetPreference, string> = {
  simple: "Simple",
  medium: "Medium",
  high: "High",
};

export type BudgetResult = {
  r: DeliveryRestaurant;
  meal: Meal | null;
  status: ReturnType<typeof fitStatus>;
  preferred: boolean;
  alternatives: Meal[];
};

const stableMealKey = (meal: Meal) => meal.dishes.map((d) => d.id).join("|");
const byPrice = (a: Meal, b: Meal) =>
  a.total - b.total || stableMealKey(a).localeCompare(stableMealKey(b));
const popularity = (meal: Meal) =>
  meal.dishes.reduce((sum, d) => sum + d.popularity, 0) / meal.dishes.length;

function overage(meal: Meal, balance: Paise, f: Filters) {
  const requested =
    f.cap === undefined
      ? 0
      : (f.capBasis === "menu" ? meal.itemTotal : meal.total) - f.cap;
  // Even menu-price requests must respect the remaining all-in budget.
  return Math.max(0, meal.total - balance, requested);
}

/** Rank actual catalog bundles; the preference controls price flexibility, not order frequency.
 * The only hard spending constraints in the recommendation are available balance
 * and an explicitly requested cap. Browsing and checkout are never blocked.
 */
export function recommendBudget(
  restaurants: DeliveryRestaurant[],
  f: Filters,
  cfg: DeliveryConfig,
  available: Paise,
  preference: BudgetPreference,
) {
  const balance = Math.max(0, available);
  const groups = restaurants.map((r) => ({
    r,
    meals: completeMeals(r, f, cfg, true),
  }));
  const prices = groups
    .flatMap((g) =>
      g.meals.filter((m) => overage(m, balance, f) === 0).map((m) => m.total),
    )
    .sort((a, b) => a - b);
  const band = prices.length
    ? prices[Math.ceil(CONFIG.preferences[preference] * prices.length) - 1]
    : null;
  // Reward popular menu combinations; do not reward a higher price by itself.
  const compare = (a: Meal, b: Meal) => {
    if (preference === "simple") return byPrice(a, b);
    const score = (m: Meal) =>
      popularity(m) -
      ((preference === "medium" ? 0.22 : 0.04) * m.total) /
        Math.max(1, band ?? balance);
    return score(b) - score(a) || byPrice(a, b);
  };
  const rows = groups.flatMap<BudgetResult>(({ r, meals }) => {
    if (!meals.length) {
      return f.diet || f.tags.length || f.cuisine || f.mealTime
        ? []
        : [
            {
              r,
              meal: null,
              status: { kind: "none" as const },
              preferred: false,
              alternatives: [],
            },
          ];
    }
    const affordable = meals.filter((m) => overage(m, balance, f) === 0);
    const preferred =
      band === null ? [] : affordable.filter((m) => m.total <= band);
    const pool = preferred.length ? preferred : affordable;
    if (pool.length) {
      const ranked = [...pool].sort(compare);
      const meal = ranked[0];
      return [
        {
          r,
          meal,
          status: { kind: "fits" as const, total: meal.total },
          preferred: preferred.length > 0,
          alternatives: ranked.slice(1, 4),
        },
      ];
    }
    const meal = [...meals].sort(
      (a, b) =>
        overage(a, balance, f) - overage(b, balance, f) || byPrice(a, b),
    )[0];
    return [
      {
        r,
        meal,
        status: { kind: "over" as const, by: overage(meal, balance, f) },
        preferred: false,
        alternatives: [],
      },
    ];
  });
  rows.sort((a, b) => {
    const fit =
      Number(b.status.kind === "fits") - Number(a.status.kind === "fits");
    if (fit) return fit;
    const preferred = Number(b.preferred) - Number(a.preferred);
    if (preferred) return preferred;
    if (!a.meal || !b.meal) return Number(!!b.meal) - Number(!!a.meal);
    if (a.status.kind === "over" && b.status.kind === "over")
      return a.status.by - b.status.by || byPrice(a.meal, b.meal);
    return (
      compare(a.meal, b.meal) ||
      b.r.rating - a.r.rating ||
      a.r.id.localeCompare(b.r.id)
    );
  });
  return {
    rows,
    band,
    candidateCount: prices.length,
    preferredCount: band === null ? 0 : prices.filter((p) => p <= band).length,
  };
}
