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
export function cheapestCompleteMeal(
  r: DeliveryRestaurant,
  f: Filters,
  cfg: DeliveryConfig,
): Meal | null {
  if (
    f.cuisine &&
    !r.cuisines.some((c) => c.toLowerCase().includes(f.cuisine!.toLowerCase()))
  )
    return null;
  const ok = r.menu.filter(
    (d) => availableForMeal(d, f) && (f.diet !== "veg" || d.diet === "veg"),
  );
  let best: Meal | null = null;
  for (const m of ok.filter((d) => baseCategories.includes(d.category))) {
    for (const ds of m.category === "combo"
      ? [[m]]
      : ok
          .filter((d) => sideCategories.includes(d.category))
          .map((d) => [m, d])) {
      if (f.diet === "nonveg" && !ds.some((d) => d.diet !== "veg")) continue;
      if (!f.tags.every((t) => ds.some((d) => d.tags.includes(t)))) continue;
      const itemTotal = ds.reduce((s, d) => s + dishPrice(d), 0);
      const total = deliveryBill(itemTotal, r.packaging, cfg).total;
      const candidate = { dishes: ds, total, itemTotal };
      if (
        !best ||
        (f.capBasis === "menu"
          ? itemTotal < best.itemTotal
          : total < best.total)
      )
        best = candidate;
    }
  }
  return best;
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
