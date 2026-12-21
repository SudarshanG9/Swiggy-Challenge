import type { ConstraintSet, Filters } from "../types.ts";
export function apply(c: ConstraintSet): Filters {
  return {
    diet: c.diet,
    tags: c.tags,
    cuisine: c.cuisine,
    mealTime: c.mealTime,
    cap: c.capAllIn,
    capBasis: c.capBasis,
    useAllowance: c.useAllowance,
  };
}
export const effectiveCap = (
  filters: Filters,
  allowance: number | undefined,
) =>
  filters.cap === undefined
    ? filters.useAllowance || allowance !== undefined
      ? allowance
      : undefined
    : filters.capBasis === "menu"
      ? filters.cap
      : Math.min(filters.cap, allowance ?? Infinity);
