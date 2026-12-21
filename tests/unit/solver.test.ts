import { it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { DineoutVenue, TableParams } from "../../src/lib/types.ts";
import { solveTable, evaluateEdit } from "../../src/lib/tableSolver.ts";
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
    for (let i = 0; i < opts.length; i++)
      for (let j = i + 1; j < opts.length; j++) {
        const a = new Set(opts[i].lines.map((l) => l.dish.id)),
          b = new Set(opts[j].lines.map((l) => l.dish.id));
        assert.ok(
          [...a].filter((id) => b.has(id)).length / new Set([...a, ...b]).size <
            0.6,
        );
      }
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
