import type { ConstraintSet } from "../types.ts";
export const route = (
  text: string,
  c: ConstraintSet,
): ConstraintSet["intent"] =>
  /\bdine\s*out\b|\btable\b|\beat out\b/.test(text) ||
  (c.people !== undefined && /\bfriends\b|\bpeople\b|\bguests\b/.test(text))
    ? "DINEOUT_GROUP"
    : c.capAllIn ||
        c.diet ||
        c.tags.length ||
        c.cuisine ||
        c.mealTime ||
        c.useAllowance
      ? "FOOD_FILTER"
      : "UNKNOWN";
