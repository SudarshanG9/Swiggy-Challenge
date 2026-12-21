import type { ConstraintSet, Filters } from "../types.ts";
export function apply(c: ConstraintSet): Filters {
  return {
    diet: c.diet,
    tags: c.tags,
    cuisine: c.cuisine,
    mealTime: c.mealTime,
    cap: c.capAllIn,
    capBasis: c.capBasis,
    useBudget: c.useBudget,
  };
}
