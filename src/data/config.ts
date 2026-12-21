import type { DeliveryConfig, DineInConfig } from "../lib/types.ts";
export const CONFIG = {
  delivery: {
    foodGstBps: 500,
    gstOnPackaging: true,
    deliveryFee: 3500,
    studentFreeDelivery: true,
    studentFreeDeliveryMin: 9900,
    platformFeeBase: 1490,
    feeGstBps: 1800,
  } satisfies DeliveryConfig,
  dineIn: {
    gstBps: 500,
    serviceChargeBps: 0,
    studentDiscount: { bps: 2000, minSubtotal: 79900 },
  } satisfies DineInConfig,
  plan: { typicalOrder: 18800, buffer: 0, weeksPerMonth: 4 },
  styles: {
    many_small: { capMult: 0.8 },
    fewer_bigger: { capMult: 1.6 },
    weekend_splurge: { weekendMult: 1.5, weekdayMult: 0.7 },
  },
  portions: {
    starter: 2,
    main: 2,
    rice: 2,
    bread: 1,
    side: 1,
    dessert: 2,
    drink: 1,
    combo: 1,
  },
  pacing: { fastAbove: 1.1, slowBelow: 0.7 },
  mock: {
    latency: 400,
    location: "Home · Banashankari",
    addressId: "demo-home",
  },
  solver: { pool: 14, largePool: 12, maxPeople: 8, diversity: 0.6, retain: 40 },
};
