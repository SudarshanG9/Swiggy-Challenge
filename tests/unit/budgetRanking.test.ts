import { it } from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../../src/data/config.ts";
import {
  forecastRemainingSpend,
  type SpendingHistory,
} from "../../src/lib/budgetForecast.ts";
import { recommendBudget } from "../../src/lib/budgetRecommendations.ts";
import type { DeliveryRestaurant } from "../../src/lib/types.ts";

const restaurant = (
  id: string,
  price: number,
  rating: number,
  popularity = 0.7,
): DeliveryRestaurant => ({
  id,
  name: id,
  area: "Fixture",
  cuisines: ["Sample"],
  rating,
  etaMin: [20, 30],
  costForOne: price,
  packaging: 0,
  image: "fixture",
  menu: [
    {
      id: id + "-combo",
      name: id + " combo",
      category: "combo",
      diet: "veg",
      price,
      serves: 1,
      maxQty: 4,
      popularity,
      tags: [],
      mealTimes: ["dinner"],
    },
  ],
});

const filters = { tags: [] };
const regularSpend: SpendingHistory = {
  today: 15,
  daysRemaining: 5,
  days: Array.from({ length: 14 }, (_, index) => ({
    day: index + 1,
    total: 4000,
    orders: 1,
  })),
};

it("uses rating among qualifying restaurants and keeps over-budget offers below them", () => {
  const cheap = restaurant("cheaper", 20000, 4);
  const rated = restaurant("highly-rated", 24000, 4.8);
  const over = restaurant("over-budget", 45000, 5, 1);
  const venues = [over, cheap, rated];
  const medium = recommendBudget(
    venues,
    filters,
    CONFIG.delivery,
    40000,
    "medium",
  );
  assert.deepEqual(
    medium.rows.map(({ r }) => r.id),
    [rated.id, cheap.id, over.id],
  );
  assert.deepEqual(
    medium.rows.map(({ status }) => status.kind),
    ["fits", "fits", "over"],
  );
  assert.equal(
    recommendBudget(venues, filters, CONFIG.delivery, 40000, "simple").rows[0].r
      .id,
    cheap.id,
  );
  const smallerBudget = recommendBudget(
    venues,
    filters,
    CONFIG.delivery,
    25000,
    "high",
  );
  assert.equal(smallerBudget.rows[0].r.id, cheap.id);
  assert.equal(
    smallerBudget.rows.find(({ r }) => r.id === rated.id)?.status.kind,
    "over",
  );
});

it("uses popularity at equal price and rating, independent of delivery estimate and input order", () => {
  const lessPopular = restaurant("a", 20000, 4.5, 0.2);
  const morePopular = restaurant("b", 20000, 4.5, 0.9);
  lessPopular.etaMin = [5, 10];
  morePopular.etaMin = [50, 60];
  for (const venues of [
    [lessPopular, morePopular],
    [morePopular, lessPopular],
  ]) {
    assert.equal(
      recommendBudget(venues, filters, CONFIG.delivery, 40000, "medium").rows[0]
        .r.id,
      morePopular.id,
    );
  }
});

it("chooses based on the final price across a fee threshold and reranks after a dish is removed", () => {
  const venue = restaurant("threshold", 9900, 4.5);
  venue.menu.push({ ...venue.menu[0], id: "below-threshold", price: 9800 });
  const before = recommendBudget(
    [venue],
    filters,
    CONFIG.delivery,
    15000,
    "simple",
  ).rows[0];
  assert.equal(before.meal?.dishes[0].id, "threshold-combo");
  assert.equal(before.meal?.total, 12153);
  assert.equal(before.status.kind, "fits");
  const after = recommendBudget(
    [{ ...venue, menu: venue.menu.slice(1) }],
    filters,
    CONFIG.delivery,
    15000,
    "simple",
  ).rows[0];
  assert.equal(after.meal?.dishes[0].id, "below-threshold");
  assert.equal(after.status.kind, "over");
});

it("selects the mean for flat spending and excludes current and future days", () => {
  const expected = { method: "mean", expectedSpend: 20000 };
  assert.deepEqual(forecastRemainingSpend(regularSpend), expected);
  assert.deepEqual(
    forecastRemainingSpend({
      ...regularSpend,
      days: [
        ...regularSpend.days,
        { day: 15, total: 90000, orders: 1 },
        { day: 16, total: 90000, orders: 1 },
      ],
    }),
    expected,
  );
});

it("rejects sparse or incomplete history and distinguishes it from observed zero-spend days", () => {
  assert.equal(
    forecastRemainingSpend({
      ...regularSpend,
      days: regularSpend.days.slice(-2),
    }),
    null,
  );
  assert.equal(
    forecastRemainingSpend({
      ...regularSpend,
      days: regularSpend.days.filter(({ day }) => day !== 8),
    }),
    null,
  );
  assert.ok(
    forecastRemainingSpend({
      ...regularSpend,
      days: regularSpend.days.map((day) =>
        day.day === 8 ? { ...day, total: 0, orders: 0 } : day,
      ),
    }),
  );
  assert.equal(
    forecastRemainingSpend({
      ...regularSpend,
      days: regularSpend.days.map((day) =>
        day.day <= 4 ? day : { ...day, total: 0, orders: 0 },
      ),
    }),
    null,
  );
});

it("selects EWMA when it predicts a rising held-out spending trend better", () => {
  const trend = {
    today: 22,
    daysRemaining: 5,
    days: Array.from({ length: 21 }, (_, index) => ({
      day: index + 1,
      total: 1000 + index * 300,
      orders: 1,
    })),
  };
  assert.deepEqual(forecastRemainingSpend(trend), {
    method: "ewma",
    expectedSpend: 30500,
  });
});

it("adjusts ranking when history supports a forecast and preserves eligibility", () => {
  const cheap = restaurant("cheaper", 20000, 4);
  const rated = restaurant("highly-rated", 24000, 4.8);
  const venues = [cheap, rated];
  const baseline = recommendBudget(
    venues,
    filters,
    CONFIG.delivery,
    40000,
    "medium",
  );
  assert.equal(baseline.rows[0].r.id, rated.id);
  const sparse = { ...regularSpend, days: regularSpend.days.slice(-2) };
  assert.deepEqual(
    recommendBudget(venues, filters, CONFIG.delivery, 40000, "medium", sparse),
    baseline,
  );
  const forecastRank = recommendBudget(
    venues,
    filters,
    CONFIG.delivery,
    40000,
    "medium",
    regularSpend,
  );
  assert.equal(forecastRank.rows[0].r.id, cheap.id);
  assert.ok(forecastRank.rows.every(({ status }) => status.kind === "fits"));
});

it("recommends venue-specific delivery mains while keeping shared rice orderable", async () => {
  const { MockConnector } =
    await import("../../src/connector/MockConnector.ts");
  const venues = await new MockConnector(0).search_restaurants({
    addressId: "demo",
  });
  for (const preference of ["simple", "medium", "high"] as const) {
    const { rows } = recommendBudget(
      venues,
      filters,
      CONFIG.delivery,
      113200,
      preference,
    );
    assert.equal(rows.length, venues.length);
    assert.equal(
      new Set(rows.map(({ meal }) => meal?.dishes[0].name)).size,
      venues.length,
    );
    for (const { r, meal, alternatives } of rows) {
      assert.ok(
        r.menu.some((dish) => dish.name === "Jeera Rice" && dish.menuOnly),
      );
      assert.ok(meal);
      assert.ok(
        [meal, ...alternatives].every((pick) => !pick.dishes[0].menuOnly),
      );
    }
  }
  const restricted = recommendBudget(
    venues,
    { tags: [], diet: "veg", mealTime: "dinner", cap: 18500 },
    CONFIG.delivery,
    113200,
    "medium",
  );
  assert.ok(restricted.rows.some(({ status }) => status.kind === "over"));
  assert.ok(
    restricted.rows
      .filter(({ status }) => status.kind === "fits")
      .every(({ meal }) => meal!.total <= 18500),
  );
});
