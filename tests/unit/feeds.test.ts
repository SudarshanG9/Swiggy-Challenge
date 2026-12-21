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
