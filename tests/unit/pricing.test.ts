import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatINR } from "../../src/lib/money.ts";
import {
  deliveryBill,
  dineInBill,
  gapToDiscount,
} from "../../src/lib/pricing.ts";
import { CONFIG } from "../../src/data/config.ts";
describe("pricing in integer paise", () => {
  it("formats paise correctly", () => {
    assert.equal(formatINR(1758), "₹17.58");
    assert.equal(formatINR(17400), "₹174");
    assert.equal(formatINR(-0), "₹0");
    assert.equal(formatINR(-15980), "₹-159.80");
  });
  it("reconciles demo bills", () => {
    const b = deliveryBill(13900, 1000, CONFIG.delivery);
    assert.equal(b.total, 17403);
    assert.equal(b.delivery, 0);
    assert.equal(b.platformInclGst, 1758);
    assert.equal(dineInBill(76000, CONFIG.dineIn).total, 79800);
    assert.equal(dineInBill(79900, CONFIG.dineIn).total, 67116);
    assert.ok(dineInBill(82000, CONFIG.dineIn).total < 79800);
    assert.equal(gapToDiscount(76000, CONFIG.dineIn), 3900);
  });
  it("reconciles 1000 generated bills", () => {
    let seed = 123;
    for (let i = 0; i < 1000; i++) {
      seed = (seed * 16807) % 2147483647;
      const p = seed % 200000;
      const b = deliveryBill(p, 1000, CONFIG.delivery);
      assert.equal(
        b.total,
        b.itemTotal +
          b.packaging +
          b.foodGst +
          b.delivery +
          b.platformFee +
          b.feesGst,
      );
      const d = dineInBill(p, CONFIG.dineIn);
      assert.equal(d.total, d.subtotal + d.service - d.discount + d.gst);
    }
  });
});
