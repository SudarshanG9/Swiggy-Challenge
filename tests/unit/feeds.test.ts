import { it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rankFeed, cheapestCompleteMeal } from "../../src/lib/fitsFilter.ts";
import { CONFIG } from "../../src/data/config.ts";
import type { DeliveryRestaurant } from "../../src/lib/types.ts";
const rs: DeliveryRestaurant[] = JSON.parse(
  readFileSync(
    new URL("../../src/data/delivery.json", import.meta.url),
    "utf8",
  ),
);
it("seeds the planned number of delivery restaurants and matches the demo", () => {
  assert.equal(rs.length, 8);
  assert.ok(rs.every((r) => r.menu.length >= 15 && r.menu.length <= 25));
  const cheap = cheapestCompleteMeal(rs[0], { tags: [] }, CONFIG.delivery);
  assert.equal(cheap?.total, 17403);
  const rank = rankFeed(rs, { tags: [] }, CONFIG.delivery, 18800);
  assert.ok(rank.filter((x) => x.status?.kind === "fits").length >= 4);
  const veg = rankFeed(
    rs,
    { diet: "veg", tags: ["high_protein"] },
    CONFIG.delivery,
    18500,
  );
  assert.equal(veg.filter((x) => x.status?.kind === "fits").length, 3);
});

it("applies breakfast, dinner and cuisine as independent constraints to every basket item", () => {
  const breakfast = rankFeed(
    rs,
    { tags: [], mealTime: "breakfast" },
    CONFIG.delivery,
    30000,
  );
  assert.deepEqual(
    breakfast.map((x) => x.r.id),
    ["south", "garden"],
  );
  assert.ok(
    breakfast.every((x) =>
      x.meal?.dishes.every((d) => d.mealTimes.includes("breakfast")),
    ),
  );
  const dinner = rankFeed(
    rs,
    { tags: [], mealTime: "dinner" },
    CONFIG.delivery,
    30000,
  );
  assert.ok(dinner.some((x) => x.r.id === "biryani"));
  assert.ok(
    dinner.every((x) =>
      x.meal?.dishes.every((d) => d.mealTimes.includes("dinner")),
    ),
  );
  assert.equal(
    rankFeed(
      rs,
      { tags: [], cuisine: "biryani", mealTime: "breakfast" },
      CONFIG.delivery,
      30000,
    ).length,
    0,
  );
  assert.equal(
    cheapestCompleteMeal(
      rs[0],
      { tags: [], mealTime: "breakfast" },
      CONFIG.delivery,
    ),
    null,
  );
});

import { recommendBudget } from "../../src/lib/budgetRecommendations.ts";
import { deliveryBill } from "../../src/lib/pricing.ts";

it("derives price preferences from catalog choices and adapts when prices or balance change", () => {
  const f = { tags: [] };
  const low = recommendBudget(rs, f, CONFIG.delivery, 113200, "simple");
  const medium = recommendBudget(rs, f, CONFIG.delivery, 113200, "medium");
  const high = recommendBudget(rs, f, CONFIG.delivery, 113200, "high");
  assert.ok(low.band! < medium.band! && medium.band! < high.band!);
  assert.ok(
    low.preferredCount < medium.preferredCount &&
      medium.preferredCount < high.preferredCount,
  );
  assert.ok(high.rows[0].meal);
  for (const result of [low, medium, high])
    for (const row of result.rows) {
      if (row.status.kind !== "fits") continue;
      for (const meal of [row.meal!, ...row.alternatives]) {
        assert.ok(meal.total <= 113200);
        assert.equal(
          meal.total,
          deliveryBill(meal.itemTotal, row.r.packaging, CONFIG.delivery).total,
        );
        assert.ok(
          meal.dishes.every((d) => row.r.menu.some((x) => x.id === d.id)),
        );
      }
    }
  const small = recommendBudget(rs, f, CONFIG.delivery, 16000, "high");
  assert.ok(small.candidateCount < high.candidateCount);
  assert.ok((small.band ?? 0) <= 16000);
  assert.ok(small.rows.some((row) => row.status.kind === "over"));
  const revised = rs.map((r) => ({
    ...r,
    menu: r.menu.map((d) => ({ ...d, price: d.price + 4000 })),
  }));
  assert.ok(
    recommendBudget(revised, f, CONFIG.delivery, 113200, "medium").band! >
      medium.band!,
  );
  const noBudget = recommendBudget(rs, f, CONFIG.delivery, 0, "simple");
  assert.equal(noBudget.candidateCount, 0);
  assert.ok(noBudget.rows.every((x) => x.status.kind !== "fits"));
});
it("respects all-in balance even for a menu-price-only request, filters availability, and includes individually orderable mains", () => {
  const menuOnly = recommendBudget(
    [rs[0]],
    { tags: [], cap: 9900, capBasis: "menu" },
    CONFIG.delivery,
    12000,
    "high",
  );
  assert.equal(menuOnly.candidateCount, 0);
  assert.equal(menuOnly.rows[0].status.kind, "over");
  const breakfast = recommendBudget(
    rs,
    { tags: [], mealTime: "breakfast", cap: 18000, capBasis: "menu" },
    CONFIG.delivery,
    15000,
    "high",
  );
  assert.ok(
    breakfast.rows
      .filter((x) => x.status.kind === "fits")
      .every((x) => x.meal!.total <= 15000),
  );
  const dinner = recommendBudget(
    rs,
    { tags: [], mealTime: "dinner", diet: "veg", cap: 18500 },
    CONFIG.delivery,
    113200,
    "simple",
  );
  assert.ok(
    dinner.rows.some(
      (x) =>
        x.r.id === "roll" &&
        x.status.kind === "fits" &&
        x.meal?.dishes.length === 1,
    ),
  );
  assert.ok(
    dinner.rows
      .filter((x) => x.status.kind === "fits")
      .every(
        (x) =>
          x.meal!.total <= 18500 &&
          x.meal!.dishes.every(
            (d) => d.diet === "veg" && d.mealTimes.includes("dinner"),
          ),
      ),
  );
});
