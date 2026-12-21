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
