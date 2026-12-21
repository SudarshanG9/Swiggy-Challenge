import { it } from "node:test";
import assert from "node:assert/strict";
import { MockConnector } from "../../src/connector/MockConnector.ts";
import { CONFIG } from "../../src/data/config.ts";
import {
  createAppStore,
  selectBudget,
  selectFoodFeed,
  selectCart,
} from "../../src/store/index.ts";
import { parse } from "../../src/lib/constraints/parse.ts";
import { apply } from "../../src/lib/constraints/apply.ts";
import { rankFeed } from "../../src/lib/fitsFilter.ts";
it("validates all seeded catalog data and constraint parsing", async () => {
  const c = new MockConnector(0),
    rs = await c.search_restaurants({ addressId: "demo" }),
    vs = await c.search_restaurants_dineout({});
  assert.equal(rs.length, 8);
  assert.equal(vs.length, 5);
  assert.ok(vs.every((v) => v.menu.length >= 30 && v.menu.length <= 40));
  for (const [input, expected] of [
    ["Veg high-protein dinner under ₹185 all-in", "FOOD_FILTER"],
    ["Dineout for 4 friends (mixed) under ₹1,500", "DINEOUT_GROUP"],
    ["hello there", "UNKNOWN"],
  ] as const)
    assert.equal(parse(input).intent, expected);
  const f = apply(parse("Veg high-protein dinner under ₹185 all-in"));
  assert.equal(f.cap, 18500);
  assert.equal(
    rankFeed(rs, f, CONFIG.delivery, 18500).filter(
      (x) => x.status?.kind === "fits",
    ).length,
    3,
  );
  assert.equal(
    parse("Dine out for four people under Rs 1.5k veg").budget,
    150000,
  );
  assert.equal(parse("pizza below 250 before tax").capBasis, "menu");
  const breakfast = apply(parse("Breakfast under ₹250"));
  assert.equal(breakfast.mealTime, "breakfast");
  assert.equal(breakfast.cuisine, undefined);
  assert.deepEqual(
    rankFeed(rs, breakfast, CONFIG.delivery, 25000).map((x) => x.r.id),
    ["south", "garden"],
  );
  assert.equal(parse("South Indian breakfast").cuisine, "south indian");
});
it("propagates mock checkout to wallet, cart and ledger exactly once", async () => {
  const adapter = new MockConnector(0),
    s = createAppStore(adapter);
  await s.getState().loadCatalog();
  s.getState().saveBudget(150000, "monthly", "medium");
  assert.equal(selectBudget(s.getState()).remaining, 113200);
  const r = s.getState().restaurants[0];
  s.getState().setMeal(r.id, [r.menu[0].id, r.menu[1].id]);
  assert.equal(selectCart(s.getState())?.bill.total, 17403);
  const result = await Promise.all([
    s.getState().placeOrder(),
    s.getState().placeOrder(),
  ]);
  assert.deepEqual(result, [true, false]);
  assert.equal(selectBudget(s.getState()).remaining, 95797);
  assert.equal(selectBudget(s.getState()).available, 95797);
  assert.equal(s.getState().ledger.length, 3);
  assert.equal(s.getState().cart, null);
  s.getState().reset();
  assert.equal(selectBudget(s.getState()).remaining, 113200);
});
it("connector failures are retryable and direct request keys idempotent", async () => {
  const c = new MockConnector(0);
  c.failNext();
  await assert.rejects(c.search_restaurants({ addressId: "demo" }));
  const r = (await c.search_restaurants({ addressId: "demo" }))[0];
  await c.update_food_cart({
    restaurantId: r.id,
    addressId: "demo",
    cartItems: [{ dishId: r.menu[0].id, qty: 1 }],
    config: CONFIG.delivery,
  });
  const a = c.place_food_order({ addressId: "demo", requestId: "same-food" }),
    b = c.place_food_order({ addressId: "demo", requestId: "same-food" });
  assert.equal(a, b);
  assert.deepEqual(await a, await b);
  const v = (await c.search_restaurants_dineout({}))[0];
  const x = c.book_table({
    restaurantId: v.id,
    slotId: "19:30",
    guests: 4,
    requestId: "same-book",
  });
  const y = c.book_table({
    restaurantId: v.id,
    slotId: "19:30",
    guests: 4,
    requestId: "same-book",
  });
  assert.equal(x, y);
  assert.deepEqual(await x, await y);
});
it("persists budget settings and validates a table reservation exactly once", async () => {
  const c = new MockConnector(0),
    m = new Map<string, string>(),
    storage = {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => {
        m.set(k, v);
      },
      removeItem: (k: string) => {
        m.delete(k);
      },
    };
  const s = createAppStore(c, storage);
  await s.getState().loadCatalog();
  s.getState().saveBudget(150000, "monthly", "medium");
  s.getState().setStudentRewards(false);
  const restored = createAppStore(c, storage);
  assert.equal(restored.getState().budget.on, true);
  assert.equal(restored.getState().studentRewards, false);
  await restored.getState().loadCatalog();
  const v = restored.getState().venues[0],
    lines = [
      { dish: v.menu[2], qty: 1 },
      { dish: v.menu[3], qty: 1 },
      { dish: v.menu[5], qty: 1 },
      { dish: v.menu[7], qty: 2 },
      { dish: v.menu[8], qty: 1 },
    ];
  restored.getState().setTable({
    venueId: v.id,
    budget: 150000,
    people: 4,
    diet: "mixed",
    lines,
  });
  const results = await Promise.all([
    restored.getState().reserve("19:30"),
    restored.getState().reserve("19:30"),
  ]);
  assert.deepEqual(results, [true, false]);
  assert.equal(restored.getState().lastBooking?.total, 67116);
  assert.equal(
    restored.getState().ledger.length,
    2,
    "Dineout reservations do not deduct delivery ledger",
  );
});
it("recalculates every delivery fee when student rewards change and rejects invalid group sizes", async () => {
  const c = new MockConnector(0),
    s = createAppStore(c);
  await s.getState().loadCatalog();
  const r = s.getState().restaurants[0];
  s.getState().setMeal(r.id, [r.menu[0].id, r.menu[1].id]);
  const old = selectCart(s.getState())!.bill;
  s.getState().setStudentRewards(false);
  const next = selectCart(s.getState())!.bill;
  assert.equal(next.total - old.total, 4130);
  assert.equal(next.delivery, 3500);
  assert.throws(() => parse("Dineout for 12 friends under ₹1500"));
});

it("books a table without a meal plan, separately from a planned reservation", async () => {
  const s = createAppStore(new MockConnector(0));
  await s.getState().loadCatalog();
  const v = s.getState().venues[1];
  const initialTable = structuredClone(s.getState().table);
  assert.equal(
    await s.getState().reserve("19:30", { venueId: v.id, guests: 0 }),
    false,
  );
  assert.equal(
    await s.getState().reserve("01:00", { venueId: v.id, guests: 3 }),
    false,
  );
  const direct = await Promise.all([
    s.getState().reserve("19:30", { venueId: v.id, guests: 3 }),
    s.getState().reserve("19:30", { venueId: v.id, guests: 3 }),
  ]);
  assert.deepEqual(direct, [true, false]);
  assert.equal(s.getState().lastBooking?.mode, "direct");
  assert.equal(s.getState().lastBooking?.total, null);
  assert.equal(s.getState().lastBooking?.guests, 3);
  assert.deepEqual(s.getState().table, initialTable);
  assert.equal(s.getState().ledger.length, 2);
});

it("re-ranks recommendations when a checkout or preference change updates available money", async () => {
  const store = createAppStore(new MockConnector(0));
  await store.getState().loadCatalog();
  store.getState().saveBudget(55000, "monthly", "simple");
  const before = selectFoodFeed(store.getState()).filter(
    (x) => x.status?.kind === "fits",
  );
  assert.ok(before.length > 0);
  const first = before[0];
  store.getState().setMeal(
    first.r.id,
    first.meal!.dishes.map((d) => d.id),
  );
  assert.equal(selectCart(store.getState())!.bill.total, first.meal!.total);
  await store.getState().placeOrder();
  assert.equal(
    selectBudget(store.getState()).remaining,
    18200 - first.meal!.total,
  );
  const after = selectFoodFeed(store.getState()).filter(
    (x) => x.status?.kind === "fits",
  );
  assert.ok(after.length < before.length);
  store.getState().saveBudget(150000, "monthly", "high");
  assert.ok(
    selectFoodFeed(store.getState()).filter((x) => x.status?.kind === "fits")
      .length > after.length,
  );
});
it("migrates previous order-count preferences without deleting actual spend", async () => {
  const records = new Map<string, string>([
    [
      "pocket-plate-demo",
      JSON.stringify({
        version: 1,
        state: {
          budget: {
            on: true,
            configured: true,
            total: 150000,
            period: "monthly",
            plan: "many_small",
          },
          ledger: [{ id: "old", total: 12345, day: 2, restaurant: "A" }],
          clockToday: 6,
        },
      }),
    ],
  ]);
  const store = createAppStore(new MockConnector(0), {
    getItem: (k) => records.get(k) ?? null,
    setItem: (k, v) => {
      records.set(k, v);
    },
    removeItem: (k) => {
      records.delete(k);
    },
  });
  assert.equal(store.getState().budget.preference, "simple");
  assert.equal(selectBudget(store.getState()).remaining, 137655);
  assert.equal(store.getState().ledger[0].id, "old");
});
