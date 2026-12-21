import { it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { DineoutVenue, TableParams } from "../../src/lib/types.ts";
import {
  solveTable,
  evaluateEdit,
  PROFILES,
} from "../../src/lib/tableSolver.ts";
import { discountNudge } from "../../src/lib/pricing.ts";
const venues: DineoutVenue[] = JSON.parse(
  readFileSync(new URL("../../src/data/dineout.json", import.meta.url), "utf8"),
);
const v = venues[0];
it("finds real and diverse valid table options", () => {
  for (const [budget, people, diet] of [
    [150000, 4, "mixed"],
    [120000, 3, "veg"],
    [150000, 4, "nonveg"],
    [200000, 6, "mixed"],
  ] as const) {
    const p: TableParams = { budget, people, diet, cfg: v.dineIn };
    const opts = solveTable(v.menu, p);
    assert.ok(opts.length > 0);
    assert.deepEqual(opts, solveTable(v.menu, p));
    for (const o of opts) {
      assert.ok(evaluateEdit(o.lines, p).valid);
      assert.ok(o.bill.total <= budget);
    }
    assert.equal(
      new Set(
        opts.map((o) =>
          o.lines
            .map((l) => l.dish.id)
            .sort()
            .join("|"),
        ),
      ).size,
      opts.length,
    );
    const diversity = (a: (typeof opts)[number], b: (typeof opts)[number]) => {
      const aa = new Set(a.lines.map((l) => l.dish.id)),
        bb = new Set(b.lines.map((l) => l.dish.id));
      return (
        [...aa].filter((id) => bb.has(id)).length / new Set([...aa, ...bb]).size
      );
    };
    const groups = PROFILES.map((profile) =>
      opts.filter((o) => o.profile === profile),
    );
    for (const group of groups) {
      assert.equal(group.length, 5);
      assert.equal(new Set(group.map((o) => o.id)).size, group.length);
      for (let i = 0; i < group.length; i++) {
        if (i > 0) assert.ok(group[i - 1].score >= group[i].score);
        for (let j = i + 1; j < group.length; j++)
          assert.ok(diversity(group[i], group[j]) < 0.6);
      }
    }
    const primaries = groups.map((group) => group[0]);
    for (let i = 0; i < primaries.length; i++)
      for (let j = i + 1; j < primaries.length; j++)
        assert.ok(diversity(primaries[i], primaries[j]) < 0.6);
  }
});
it("computes the 760-to-799 smart save using seeded dishes", () => {
  const lines = [
    { dish: v.menu[2], qty: 1 },
    { dish: v.menu[3], qty: 1 },
    { dish: v.menu[5], qty: 1 },
    { dish: v.menu[7], qty: 2 },
  ];
  const p: TableParams = {
    budget: 150000,
    people: 4,
    diet: "mixed",
    cfg: v.dineIn,
  };
  const result = evaluateEdit(lines, p);
  assert.equal(result.bill.subtotal, 76000);
  assert.ok(result.valid);
  const n = discountNudge(lines, v.menu, p);
  assert.equal(n?.dish.name, "Masala Papad");
  assert.equal(n?.from, 79800);
  assert.equal(n?.to, 67116);
  assert.equal(n?.saving, 12684);
});

it("returns no invented recommendations when a complete table is impossible", () => {
  const p: TableParams = {
    budget: 10000,
    people: 4,
    diet: "mixed",
    cfg: v.dineIn,
  };
  assert.deepEqual(solveTable(v.menu, p), []);
  const restricted = v.menu.filter((d) => d.diet === "veg");
  assert.deepEqual(solveTable(restricted, { ...p, budget: 150000 }), []);
});
