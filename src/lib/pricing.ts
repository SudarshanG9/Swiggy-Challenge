import { mulBps, type Paise } from "./money.ts";
import type {
  DeliveryConfig,
  DineInConfig,
  Dish,
  Line,
  TableParams,
} from "./types.ts";
export function deliveryBill(
  itemTotal: Paise,
  packaging: Paise,
  c: DeliveryConfig,
) {
  if (itemTotal < 0 || packaging < 0)
    throw new Error("Price cannot be negative");
  const foodGst = mulBps(
    itemTotal + (c.gstOnPackaging ? packaging : 0),
    c.foodGstBps,
  );
  const delivery =
    c.studentFreeDelivery && itemTotal >= c.studentFreeDeliveryMin
      ? 0
      : c.deliveryFee;
  const platformFee = c.platformFeeBase;
  const platformGst = mulBps(platformFee, c.feeGstBps);
  const deliveryGst = mulBps(delivery, c.feeGstBps);
  const feesGst = deliveryGst + platformGst;
  return {
    itemTotal,
    packaging,
    foodGst,
    delivery,
    platformFee,
    platformGst,
    deliveryGst,
    feesGst,
    platformInclGst: platformFee + platformGst,
    total: itemTotal + packaging + foodGst + delivery + platformFee + feesGst,
  };
}
export function dineInBill(subtotal: Paise, c: DineInConfig) {
  if (subtotal < 0) throw new Error("Price cannot be negative");
  const service = mulBps(subtotal, c.serviceChargeBps);
  const d = c.studentDiscount;
  const discount =
    d && subtotal >= d.minSubtotal
      ? Math.min(mulBps(subtotal, d.bps), d.max ?? Infinity)
      : 0;
  const taxable = subtotal + service - discount;
  const gst = mulBps(taxable, c.gstBps);
  return { subtotal, service, discount, gst, total: taxable + gst };
}
export const gapToDiscount = (s: Paise, c: DineInConfig) =>
  c.studentDiscount ? Math.max(0, c.studentDiscount.minSubtotal - s) : 0;
export const subtotalOf = (lines: Line[]) =>
  lines.reduce((sum, l) => sum + l.dish.price * l.qty, 0);
export const dietAllowed = (dish: Dish, diet: TableParams["diet"]) =>
  diet === "veg" ? dish.diet === "veg" : true;
export function discountNudge(lines: Line[], menu: Dish[], p: TableParams) {
  const cur = dineInBill(subtotalOf(lines), p.cfg);
  const gap = gapToDiscount(cur.subtotal, p.cfg);
  if (!gap || gap > 15000) return null;
  const cands = menu
    .filter(
      (d) =>
        d.price >= gap &&
        dietAllowed(d, p.diet) &&
        d.category !== "starter" &&
        (lines.find((l) => l.dish.id === d.id)?.qty ?? 0) < d.maxQty,
    )
    .sort(
      (a, b) =>
        a.price - b.price ||
        b.popularity - a.popularity ||
        a.id.localeCompare(b.id),
    );
  for (const dish of cands) {
    const next = dineInBill(cur.subtotal + dish.price, p.cfg);
    if (next.total < cur.total && next.total <= p.budget)
      return {
        dish,
        add: dish.price,
        gap,
        from: cur.total,
        to: next.total,
        saving: cur.total - next.total,
      };
  }
  return null;
}
