import type { Paise } from "./money.ts";
export type { Paise };
export type Diet = "veg" | "nonveg" | "egg";
export type Diet3 = "veg" | "nonveg" | "mixed";
export type Category =
  | "starter"
  | "main"
  | "rice"
  | "bread"
  | "side"
  | "dessert"
  | "drink"
  | "combo";
export type Tag = "high_protein" | "light" | "bestseller" | "spicy";
export type MealTime = "breakfast" | "lunch" | "dinner" | "snack";
export interface Dish {
  id: string;
  name: string;
  category: Category;
  diet: Diet;
  price: Paise;
  deliveryPrice?: Paise;
  serves: number;
  popularity: number;
  maxQty: number;
  tags: Tag[];
  mealTimes: MealTime[];
  menuOnly?: true;
  proteinG?: number;
}
export interface DeliveryConfig {
  foodGstBps: number;
  gstOnPackaging: boolean;
  deliveryFee: Paise;
  studentFreeDelivery: boolean;
  studentFreeDeliveryMin: Paise;
  platformFeeBase: Paise;
  feeGstBps: number;
}
export interface DineInConfig {
  gstBps: number;
  serviceChargeBps: number;
  studentDiscount?: { bps: number; minSubtotal: Paise; max?: Paise };
}
export interface DeliveryRestaurant {
  id: string;
  name: string;
  area: string;
  cuisines: string[];
  rating: number;
  etaMin: [number, number];
  costForOne: Paise;
  offer?: { label: string; minItemTotal: Paise; off: Paise };
  packaging: Paise;
  image: string;
  menu: Dish[];
}
export interface DineoutVenue {
  id: string;
  name: string;
  area: string;
  distanceKm: number;
  rating: number;
  costForTwo: Paise;
  offerLabel?: string;
  dineIn: DineInConfig;
  image: string;
  menu: Dish[];
}
export interface ConstraintSet {
  intent: "FOOD_FILTER" | "DINEOUT_GROUP" | "UNKNOWN";
  diet?: Diet3;
  tags: ("high_protein" | "light")[];
  cuisine?: string;
  mealTime?: MealTime;
  capAllIn?: Paise;
  capBasis?: "allin" | "menu";
  useBudget?: boolean;
  people?: number;
  budget?: Paise;
}
export interface Filters {
  minRating?: number;
  strictCap?: boolean;
  diet?: Diet3;
  tags: Tag[];
  cuisine?: string;
  mealTime?: MealTime;
  cap?: Paise;
  capBasis?: "allin" | "menu";
  useBudget?: boolean;
}
export type BudgetPreference = "simple" | "medium" | "high";
export type Period = "weekly" | "monthly";
export interface Budget {
  on: boolean;
  configured: boolean;
  total: Paise;
  period: Period;
  preference: BudgetPreference;
}
export interface LedgerEntry {
  id: string;
  total: Paise;
  day: number;
  restaurant: string;
}
export interface CartItem {
  dishId: string;
  qty: number;
}
export interface Cart {
  restaurantId: string;
  items: CartItem[];
}
export interface Line {
  dish: Dish;
  qty: number;
}
export type Profile = "Balanced" | "More Variety" | "Budget-Friendly";
export interface TableParams {
  budget: Paise;
  people: number;
  diet: Diet3;
  cfg: DineInConfig;
}
