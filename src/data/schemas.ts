import { z } from "zod";
const money = z.number().int().nonnegative();
export const dishSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.enum([
    "starter",
    "main",
    "rice",
    "bread",
    "side",
    "dessert",
    "drink",
    "combo",
  ]),
  diet: z.enum(["veg", "nonveg", "egg"]),
  price: money.positive(),
  deliveryPrice: money.optional(),
  serves: z.number().int().positive(),
  popularity: z.number().min(0).max(1),
  maxQty: z.number().int().positive(),
  tags: z.array(z.enum(["high_protein", "light", "bestseller", "spicy"])),
  mealTimes: z
    .array(z.enum(["breakfast", "lunch", "dinner", "snack"]))
    .min(1)
    .refine(
      (times) => new Set(times).size === times.length,
      "Meal categories must be unique",
    ),
  proteinG: z.number().nonnegative().optional(),
  menuOnly: z.literal(true).optional(),
});
const menu = z
  .array(dishSchema)
  .min(1)
  .refine(
    (ds) => new Set(ds.map((d) => d.id)).size === ds.length,
    "Dish IDs must be unique",
  );
export const deliverySchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    area: z.string(),
    cuisines: z.array(z.string()),
    rating: z.number().min(0).max(5),
    etaMin: z.tuple([z.number().positive(), z.number().positive()]),
    costForOne: money,
    offer: z
      .object({ label: z.string(), minItemTotal: money, off: money })
      .optional(),
    packaging: money,
    image: z.string(),
    menu,
  }),
);
export const dineoutSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    area: z.string(),
    distanceKm: z.number().nonnegative(),
    rating: z.number().min(0).max(5),
    costForTwo: money,
    offerLabel: z.string().optional(),
    dineIn: z.object({
      gstBps: z.number().int().min(0).max(10000),
      serviceChargeBps: z.number().int().min(0).max(10000),
      studentDiscount: z
        .object({
          bps: z.number().int().min(0).max(10000),
          minSubtotal: money,
          max: money.optional(),
        })
        .optional(),
    }),
    image: z.string(),
    menu,
  }),
);
export const constraintSchema = z.object({
  intent: z.enum(["FOOD_FILTER", "DINEOUT_GROUP", "UNKNOWN"]),
  diet: z.enum(["veg", "nonveg", "mixed"]).optional(),
  tags: z.array(z.enum(["high_protein", "light"])),
  cuisine: z.string().optional(),
  mealTime: z.enum(["breakfast", "lunch", "dinner", "snack"]).optional(),
  capAllIn: money.positive().optional(),
  capBasis: z.enum(["allin", "menu"]).optional(),
  useBudget: z.boolean().optional(),
  people: z.number().int().min(1).max(8).optional(),
  budget: money.positive().optional(),
});
export const seedSchema = z.object({
  clockToday: z.number().int().positive(),
  budget: z.object({
    on: z.boolean(),
    configured: z.boolean(),
    total: money,
    period: z.enum(["weekly", "monthly"]),
    preference: z.enum(["simple", "medium", "high"]),
  }),
  ledger: z.array(
    z.object({
      id: z.string(),
      total: money,
      day: z.number().int().positive(),
      restaurant: z.string(),
    }),
  ),
});
