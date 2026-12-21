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
  // Price preferences are percentiles of actual affordable menu combinations.
  preferences: { simple: 0.25, medium: 0.6, high: 1 },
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
  mock: {
    latency: 400,
    location: "Home · Banashankari",
    addressId: "demo-home",
  },
  solver: { pool: 14, largePool: 12, maxPeople: 8, diversity: 0.6, topK: 5 },
};
