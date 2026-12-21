import { CONFIG } from "../data/config.ts";
import {
  forecastRemainingSpend,
  type SpendingHistory,
} from "./budgetForecast.ts";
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

const RANKING_WEIGHTS = {
  simple: { price: 0.65, rating: 0.25, popularity: 0.1 },
  medium: { price: 0.4, rating: 0.4, popularity: 0.2 },
  high: { price: 0.2, rating: 0.55, popularity: 0.25 },
} satisfies Record<
  BudgetPreference,
  { price: number; rating: number; popularity: number }
>;

const FORECAST_WEIGHT = 0.1;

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
  history?: SpendingHistory,
) {
  const balance = Math.max(0, available);
  const groups = restaurants.map((r) => ({
    r,
    candidates: completeMeals(r, f, cfg, true).map((meal) => ({
      meal,
      overBy: overage(meal, balance, f),
    })),
  }));
  const prices = groups
    .flatMap((g) =>
      g.candidates
        .filter((candidate) => candidate.overBy === 0)
        .map(({ meal }) => meal.total),
    )
    .sort((a, b) => a - b);
  const band = prices.length
    ? prices[Math.ceil(CONFIG.preferences[preference] * prices.length) - 1]
    : null;
  const weights = RANKING_WEIGHTS[preference];
  const priceReference = Math.max(1, band ?? balance);
  const forecast = history && forecastRemainingSpend(history);
  const expectedSpend = forecast?.expectedSpend ?? 0;
  const score = (restaurant: DeliveryRestaurant, meal: Meal) => {
    const forecastOverrun = forecast
      ? Math.max(0, expectedSpend + meal.total - balance) -
        Math.max(0, expectedSpend - balance)
      : 0;
    return (
      weights.rating * (restaurant.rating / 5) +
      weights.popularity * popularity(meal) -
      weights.price * (meal.total / priceReference) -
      FORECAST_WEIGHT * Math.min(1, forecastOverrun / Math.max(1, balance))
    );
  };
  const rows = groups.flatMap<BudgetResult>(({ r, candidates }) => {
    if (!candidates.length) {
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
    const affordable = candidates.filter((candidate) => candidate.overBy === 0);
    const preferred =
      band === null ? [] : affordable.filter(({ meal }) => meal.total <= band);
    const pool = preferred.length ? preferred : affordable;
    if (pool.length) {
      const ranked = pool
        .map(({ meal }) => ({ meal, score: score(r, meal) }))
        .sort((a, b) => b.score - a.score || byPrice(a.meal, b.meal))
        .map(({ meal }) => meal);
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
    const { meal, overBy } = [...candidates].sort(
      (a, b) =>
        a.overBy - b.overBy ||
        score(r, b.meal) - score(r, a.meal) ||
        byPrice(a.meal, b.meal),
    )[0];
    return [
      {
        r,
        meal,
        status: { kind: "over" as const, by: overBy },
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
    if (
      a.status.kind === "over" &&
      b.status.kind === "over" &&
      a.status.by !== b.status.by
    )
      return a.status.by - b.status.by;
    return (
      score(b.r, b.meal) - score(a.r, a.meal) ||
      a.meal.total - b.meal.total ||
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
