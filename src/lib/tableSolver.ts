import { CONFIG } from "../data/config.ts";
import { dineInBill, dietAllowed, subtotalOf } from "./pricing.ts";
import type { Dish, Line, Profile, TableParams } from "./types.ts";
export const PROFILES: Profile[] = [
  "Balanced",
  "More Variety",
  "Budget-Friendly",
];
export interface EditResult {
  bill: ReturnType<typeof dineInBill>;
  valid: boolean;
  messages: string[];
  staples: number;
  mains: number;
}
export const isStaple = (d: Dish) =>
  d.category === "rice" || d.category === "bread";
export function evaluateEdit(lines: Line[], p: TableParams): EditResult {
  const bill = dineInBill(subtotalOf(lines), p.cfg),
    messages: string[] = [];
  const total = lines.reduce((s, l) => s + l.qty, 0);
  const staples = lines
    .filter((l) => isStaple(l.dish))
    .reduce((s, l) => s + l.qty * l.dish.serves, 0);
  const mainLines = lines.filter(
    (l) => l.dish.category === "main" && l.qty > 0,
  );
  const mains = mainLines.reduce((s, l) => s + l.qty, 0);
  const starters = lines
    .filter((l) => l.dish.category === "starter")
    .reduce((s, l) => s + l.qty * l.dish.serves, 0);
  if (staples < p.people)
    messages.push(
      "Needs " +
        (p.people - staples) +
        " more staple serving(s) to feed " +
        p.people +
        " comfortably",
    );
  if (mains < Math.ceil(p.people / 2))
    messages.push(
      "Needs " +
        (Math.ceil(p.people / 2) - mains) +
        " more main dish(es) to feed " +
        p.people +
        " comfortably",
    );
  if (
    p.diet === "mixed" &&
    (!mainLines.some((l) => l.dish.diet === "veg") ||
      !mainLines.some((l) => l.dish.diet !== "veg"))
  )
    messages.push("Mixed groups need a vegetarian and non-vegetarian main");
  if (p.diet === "nonveg" && !mainLines.some((l) => l.dish.diet !== "veg"))
    messages.push("Choose at least one non-vegetarian main");
  if (starters > p.people) messages.push("Too many starter portions");
  if (total > Math.ceil(p.people * 2.5) || lines.length > p.people + 3)
    messages.push("Too many dishes for this plan");
  if (
    lines.some(
      (l) =>
        !Number.isInteger(l.qty) ||
        l.qty <= 0 ||
        l.qty > l.dish.maxQty ||
        !dietAllowed(l.dish, p.diet),
    ) ||
    new Set(lines.map((l) => l.dish.id)).size !== lines.length
  )
    messages.push("Check diet and item quantity limits");
  if (bill.total > p.budget)
    messages.push("This plan exceeds the table budget");
  return { bill, valid: messages.length === 0, messages, staples, mains };
}
export interface TableOption {
  profile: Profile;
  lines: Line[];
  bill: ReturnType<typeof dineInBill>;
  reasons: string[];
  score: number;
}
const similarity = (a: Line[], b: Line[]) => {
  const aa = new Set(a.map((l) => l.dish.id)),
    bb = new Set(b.map((l) => l.dish.id));
  return (
    [...aa].filter((id) => bb.has(id)).length / new Set([...aa, ...bb]).size
  );
};
type Candidate = {
  lines: Line[];
  score: number;
  bill: ReturnType<typeof dineInBill>;
  reasons: string[];
};
export function solveTable(menu: Dish[], p: TableParams): TableOption[] {
  if (p.people < 1 || p.people > CONFIG.solver.maxPeople || p.budget <= 0)
    return [];
  const pool = menu
    .filter((d) => dietAllowed(d, p.diet))
    .sort((a, b) => b.popularity - a.popularity || a.id.localeCompare(b.id))
    .slice(0, p.people > 6 ? CONFIG.solver.largePool : CONFIG.solver.pool);
  const stacks: Record<Profile, Candidate[]> = {
    Balanced: [],
    "More Variety": [],
    "Budget-Friendly": [],
  };
  const minCoef =
    (1 + (p.cfg.serviceChargeBps - (p.cfg.studentDiscount?.bps ?? 0)) / 10000) *
    (1 + p.cfg.gstBps / 10000);
  const qty = new Int16Array(pool.length),
    maxItems = Math.ceil(p.people * 2.5),
    minMains = Math.ceil(p.people / 2);
  function keep(
    profile: Profile,
    score: number,
    bill: ReturnType<typeof dineInBill>,
    staples: number,
    mains: number,
    distinct: number,
  ) {
    const list = stacks[profile];
    if (
      list.length >= CONFIG.solver.retain &&
      score <= list[list.length - 1].score
    )
      return;
    const lines = pool.flatMap((dish, i) =>
      qty[i] > 0 ? [{ dish, qty: qty[i] }] : [],
    );
    const c = {
      lines,
      score,
      bill,
      reasons: [
        staples + " staple servings and " + mains + " main dishes",
        distinct +
          " distinct dishes · " +
          Math.round((bill.total / p.budget) * 100) +
          "% of table budget",
      ],
    };
    list.push(c);
    list.sort((a, b) => b.score - a.score || a.bill.total - b.bill.total);
    if (list.length > CONFIG.solver.retain) list.pop();
  }
  function dfs(
    i: number,
    subtotal: number,
    items: number,
    distinct: number,
    staples: number,
    mains: number,
    starters: number,
    vegMain: number,
    nonVegMain: number,
    pop: number,
  ) {
    if (
      subtotal * minCoef > p.budget + 4 ||
      items > maxItems ||
      distinct > p.people + 3 ||
      starters > p.people
    )
      return;
    if (i === pool.length) {
      if (
        staples < p.people ||
        mains < minMains ||
        (p.diet === "mixed" && (!vegMain || !nonVegMain)) ||
        (p.diet === "nonveg" && !nonVegMain)
      )
        return;
      const bill = dineInBill(subtotal, p.cfg);
      if (bill.total > p.budget) return;
      const fit = bill.total / p.budget,
        variety = Math.min(1, distinct / (p.people + 3)),
        balance =
          Math.min(1, staples / p.people) * 0.5 +
          Math.min(1, mains / minMains) * 0.5,
        popularity = pop / Math.max(1, items);
      if (fit >= 0.8)
        keep(
          "Balanced",
          0.4 * popularity + 0.4 * balance + 0.2 * variety,
          bill,
          staples,
          mains,
          distinct,
        );
      keep(
        "More Variety",
        0.6 * variety + 0.2 * balance + 0.2 * popularity,
        bill,
        staples,
        mains,
        distinct,
      );
      if (fit <= 0.85)
        keep(
          "Budget-Friendly",
          0.2 * balance + 0.8 * (1 - fit),
          bill,
          staples,
          mains,
          distinct,
        );
      return;
    }
    const d = pool[i],
      max = Math.min(d.maxQty, maxItems - items);
    for (let q = 0; q <= max; q++) {
      if ((subtotal + q * d.price) * minCoef > p.budget + 4) break;
      qty[i] = q;
      dfs(
        i + 1,
        subtotal + q * d.price,
        items + q,
        distinct + (q > 0 ? 1 : 0),
        staples + (isStaple(d) ? q * d.serves : 0),
        mains + (d.category === "main" ? q : 0),
        starters + (d.category === "starter" ? q * d.serves : 0),
        vegMain + (d.category === "main" && d.diet === "veg" ? q : 0),
        nonVegMain + (d.category === "main" && d.diet !== "veg" ? q : 0),
        pop + q * d.popularity,
      );
    }
    qty[i] = 0;
  }
  dfs(0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  const out: TableOption[] = [];
  for (const profile of PROFILES) {
    const poolCandidates = stacks[profile];
    const found = poolCandidates.find((c) =>
      out.every((o) => similarity(o.lines, c.lines) < CONFIG.solver.diversity),
    );
    if (found) out.push({ ...found, profile });
  }
  return out;
}
export function changeLine(lines: Line[], dish: Dish, delta: number): Line[] {
  const existing = lines.find((l) => l.dish.id === dish.id),
    qty = Math.max(0, Math.min(dish.maxQty, (existing?.qty ?? 0) + delta));
  return [
    ...lines.filter((l) => l.dish.id !== dish.id),
    ...(qty ? [{ dish, qty }] : []),
  ];
}
