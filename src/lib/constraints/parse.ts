import { CUISINES, PEOPLE_WORDS } from "../../data/lexicon.ts";
import { constraintSchema } from "../../data/schemas.ts";
import { rupees } from "../money.ts";
import type { ConstraintSet } from "../types.ts";
import { route } from "./route.ts";
export function parse(input: string): ConstraintSet {
  const text = input
    .toLowerCase()
    .replace(/[()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const c: ConstraintSet = { intent: "UNKNOWN", tags: [] };
  const people = text.match(
    /\b(\d+|one|two|three|four|five|six|seven|eight)\s*(?:friends?|people|guests?|persons?)\b/,
  );
  if (people) {
    const n = Number(people[1]) || PEOPLE_WORDS[people[1]];
    if (n < 1 || n > 8 || !Number.isInteger(n))
      throw new Error("Group size must be from 1 to 8");
    c.people = n;
  }
  if (/\bmixed\b/.test(text)) c.diet = "mixed";
  else if (/\bnon[ -]?veg(?:etarian)?\b/.test(text)) c.diet = "nonveg";
  else if (/\bveg(?:etarian)?\b/.test(text)) c.diet = "veg";
  if (/\bhigh[ -]?protein\b/.test(text)) c.tags.push("high_protein");
  if (/\blight\b/.test(text)) c.tags.push("light");
  c.cuisine = CUISINES.find((x) => text.includes(x));
  const meal = text.match(/\b(breakfast|lunch|dinner|snack)\b/);
  if (meal) c.mealTime = meal[1] as ConstraintSet["mealTime"];
  const match = text.match(
    /(?:under|below|within|max(?:imum)?|up to|budget(?: of)?)[\s:]*?(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k)?\b/i,
  );
  if (match) {
    const value = Number(match[1].replace(/,/g, "")) * (match[2] ? 1000 : 1);
    if (value > 0 && Number.isFinite(value)) {
      c.capAllIn = rupees(value);
      c.capBasis = /before tax|menu price/.test(text) ? "menu" : "allin";
    }
  }
  if (
    /on track|allowance|pacing|within my budget|inside my budget|budget picks/.test(
      text,
    )
  )
    c.useBudget = true;
  c.intent = route(text, c);
  if (c.intent === "DINEOUT_GROUP") {
    c.budget = c.capAllIn;
    delete c.capAllIn;
    delete c.capBasis;
  }
  return constraintSchema.parse(c);
}
