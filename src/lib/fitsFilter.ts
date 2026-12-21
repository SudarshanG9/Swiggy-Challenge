import type {
  DeliveryRestaurant,
  Dish,
  DeliveryConfig,
  Filters,
  Paise,
} from "./types.ts";
import { deliveryBill } from "./pricing.ts";
export interface Meal {
  dishes: Dish[];
  total: Paise;
  itemTotal: Paise;
}
const baseCategories = ["main", "rice", "combo"],
  sideCategories = ["side", "drink", "bread", "starter", "dessert"];
export const dishPrice = (d: Dish) => d.deliveryPrice ?? d.price;
export const availableForMeal = (d: Dish, f: Pick<Filters, "mealTime">) =>
  !f.mealTime || d.mealTimes.includes(f.mealTime);
export function completeMeals(
  r: DeliveryRestaurant,
  f: Filters,
  cfg: DeliveryConfig,
  includeIndividual = false,
): Meal[] {
  if (
    f.cuisine &&
    !r.cuisines.some((c) => c.toLowerCase().includes(f.cuisine!.toLowerCase()))
  )
    return [];
  const ok = r.menu.filter(
    (d) => availableForMeal(d, f) && (f.diet !== "veg" || d.diet === "veg"),
  );
  const meals: Meal[] = [];
  for (const m of ok.filter(
    (d) => !d.menuOnly && baseCategories.includes(d.category),
  )) {
    for (const ds of m.category === "combo"
      ? [[m]]
      : [
          ...(includeIndividual ? [[m]] : []),
          ...ok
            .filter((d) => sideCategories.includes(d.category))
            .map((d) => [m, d]),
        ]) {
      if (f.diet === "nonveg" && !ds.some((d) => d.diet !== "veg")) continue;
      if (!f.tags.every((t) => ds.some((d) => d.tags.includes(t)))) continue;
      const itemTotal = ds.reduce((s, d) => s + dishPrice(d), 0);
      const total = deliveryBill(itemTotal, r.packaging, cfg).total;
      meals.push({ dishes: ds, total, itemTotal });
    }
  }
  return meals;
}

export function cheapestCompleteMeal(
  r: DeliveryRestaurant,
  f: Filters,
  cfg: DeliveryConfig,
): Meal | null {
  return completeMeals(r, f, cfg, f.strictCap).reduce<Meal | null>(
    (best, candidate) =>
      !best ||
      (f.capBasis === "menu"
        ? candidate.itemTotal < best.itemTotal
        : candidate.total < best.total)
        ? candidate
        : best,
    null,
  );
}
export const fitStatus = (
  meal: Meal | null,
  cap: Paise,
  basis: "allin" | "menu" = "allin",
) => {
  if (!meal) return { kind: "none" as const };
  const total = basis === "menu" ? meal.itemTotal : meal.total;
  return total <= cap
    ? { kind: "fits" as const, total: meal.total }
    : { kind: "over" as const, by: total - cap };
};
export function rankFeed(
  restaurants: DeliveryRestaurant[],
  filters: Filters,
  cfg: DeliveryConfig,
  cap: Paise | undefined,
) {
  return restaurants
    .map((r) => {
      const meal = cheapestCompleteMeal(r, filters, cfg);
      return {
        r,
        meal,
        status:
          cap === undefined
            ? undefined
            : fitStatus(meal, cap, filters.capBasis),
      };
    })
    .filter(
      (x) =>
        x.meal !== null ||
        (!filters.diet &&
          !filters.tags.length &&
          !filters.cuisine &&
          !filters.mealTime),
    )
    .sort(
      (a, b) =>
        Number(b.status?.kind === "fits") - Number(a.status?.kind === "fits"),
    );
}
