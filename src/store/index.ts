import { create } from "zustand";
import {
  persist,
  createJSONStorage,
  type StateStorage,
} from "zustand/middleware";
import { connector, buildCartBill } from "../connector/MockConnector.ts";
import type { SwiggyConnector } from "../connector/SwiggyConnector.ts";
import { CONFIG } from "../data/config.ts";
import { budgetSummary, budgetImpact } from "../lib/budgetPlan.ts";
import { recommendBudget } from "../lib/budgetRecommendations.ts";
import { rankFeed } from "../lib/fitsFilter.ts";
import type {
  Budget,
  Cart,
  DeliveryRestaurant,
  DineoutVenue,
  Filters,
  LedgerEntry,
  Line,
  Period,
  BudgetPreference,
  Diet3,
  Profile,
} from "../lib/types.ts";
import { evaluateEdit } from "../lib/tableSolver.ts";
import { STORE_KEY, SCHEMA_VERSION } from "./persist.ts";
export interface TableState {
  venueId: string | null;
  budget: number;
  people: number;
  diet: Diet3;
  profile: Profile | null;
  lines: Line[];
}
export const blankFilters = (): Filters => ({ tags: [] });
const tableInitial = (): TableState => ({
  venueId: null,
  budget: 150000,
  people: 4,
  diet: "mixed",
  profile: null,
  lines: [],
});
type Status = "idle" | "loading" | "ready" | "error";
export interface AppState {
  budget: Budget;
  ledger: LedgerEntry[];
  clockToday: number;
  filters: Filters;
  cart: Cart | null;
  table: TableState;
  studentRewards: boolean;
  restaurants: DeliveryRestaurant[];
  venues: DineoutVenue[];
  catalogStatus: Status;
  catalogError: string;
  pending: "food" | "table" | null;
  lastOrder: { id: string; total: number; restaurant: string } | null;
  lastBooking: {
    id: string;
    venueId?: string;
    venue: string;
    guests: number;
    total: number | null;
    slot: string;
    mode: "plan" | "direct";
    meal?: { dishId: string; name: string; qty: number }[];
  } | null;
  error: string;
  loadCatalog: () => Promise<void>;
  setBudgetOn: (on: boolean) => void;
  saveBudget: (
    total: number,
    period: Period,
    preference: BudgetPreference,
  ) => void;
  setFilters: (filters: Filters) => void;
  updateFilter: (part: Partial<Filters>) => void;
  clearFilters: () => void;
  addDish: (restaurantId: string, dishId: string, delta: number) => void;
  setMeal: (restaurantId: string, dishIds: string[]) => void;
  clearCart: () => void;
  placeOrder: () => Promise<boolean>;
  setTable: (part: Partial<TableState>) => void;
  reserve: (
    slot: string,
    booking: { venueId: string; guests: number },
  ) => Promise<boolean>;
  confirmTableMeal: (reservationId: string) => boolean;
  setStudentRewards: (value: boolean) => void;
  clearError: () => void;
  reset: () => void;
}
const initial = (adapter: SwiggyConnector) => ({
  ...adapter.seed(),
  filters: blankFilters(),
  cart: null,
  table: tableInitial(),
  studentRewards: true,
  restaurants: [],
  venues: [],
  catalogStatus: "idle" as Status,
  catalogError: "",
  pending: null,
  lastOrder: null,
  lastBooking: null,
  error: "",
});
const deliveryConfig = (s: Pick<AppState, "studentRewards">) => ({
  ...CONFIG.delivery,
  studentFreeDelivery: s.studentRewards,
});
export const selectBudget = (s: AppState) =>
  budgetSummary(s.budget, s.ledger, s.clockToday);
export const selectCart = (s: AppState) => {
  const r = s.restaurants.find((r) => r.id === s.cart?.restaurantId);
  if (!r || !s.cart) return null;
  try {
    return buildCartBill(r, s.cart, deliveryConfig(s));
  } catch {
    // A saved cart may reference a dish or quantity the catalog removed.
    return null;
  }
};
export const selectImpact = (s: AppState) =>
  budgetImpact(
    s.budget,
    s.ledger,
    s.clockToday,
    selectCart(s)?.bill.total ?? 0,
  );
export const selectDeliveryConfig = deliveryConfig;
export const selectFoodFeed = (s: AppState, filters: Filters = s.filters) => {
  const minRating = filters.minRating;
  const restaurants =
    minRating === undefined
      ? s.restaurants
      : s.restaurants.filter((restaurant) => restaurant.rating >= minRating);
  const rows =
    s.budget.on && s.budget.configured
      ? recommendBudget(
          restaurants,
          filters,
          deliveryConfig(s),
          selectBudget(s).available,
          s.budget.preference,
        ).rows
      : rankFeed(restaurants, filters, deliveryConfig(s), filters.cap).map(
          (row) => ({ ...row, preferred: false, alternatives: [] }),
        );
  return filters.strictCap && filters.cap !== undefined
    ? rows.filter(({ status }) => status?.kind === "fits")
    : rows;
};

const memoryStorage = (): StateStorage => {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => {
      m.set(k, v);
    },
    removeItem: (k) => {
      m.delete(k);
    },
  };
};
export function createAppStore(
  adapter: SwiggyConnector = connector,
  storage?: StateStorage,
) {
  let generation = 0;
  return create<AppState>()(
    persist(
      (set, get) => ({
        ...initial(adapter),
        loadCatalog: async () => {
          if (
            get().catalogStatus === "loading" ||
            get().catalogStatus === "ready"
          )
            return;
          const current = generation;
          set({ catalogStatus: "loading", catalogError: "" });
          try {
            const [restaurants, venues] = await Promise.all([
              adapter.search_restaurants({ addressId: CONFIG.mock.addressId }),
              adapter.search_restaurants_dineout({}),
            ]);
            if (current === generation)
              set(({ lastBooking }) => {
                if (lastBooking && !lastBooking.venueId) {
                  // Older confirmations persisted the venue name only.
                  const { venue } = lastBooking;
                  const matches = venues.filter((v) => v.name === venue);
                  if (matches.length === 1)
                    lastBooking = { ...lastBooking, venueId: matches[0].id };
                }
                return {
                  restaurants,
                  venues,
                  lastBooking,
                  catalogStatus: "ready",
                };
              });
          } catch (e) {
            if (current === generation)
              set({
                catalogStatus: "error",
                catalogError:
                  e instanceof Error ? e.message : "Unable to load menus",
              });
          }
        },
        setBudgetOn: (on) =>
          set((s) => ({
            budget: { ...s.budget, on },
            ...(!on ? { filters: blankFilters() } : {}),
          })),
        saveBudget: (total, period, preference) => {
          if (!Number.isSafeInteger(total) || total <= 0) return;
          set(({ budget }) => ({
            budget: { ...budget, configured: true, total, period, preference },
          }));
        },
        setFilters: (filters) => set({ filters }),
        updateFilter: (part) =>
          set((s) => ({ filters: { ...s.filters, ...part } })),
        clearFilters: () => set({ filters: blankFilters() }),
        addDish: (restaurantId, dishId, delta) =>
          set((s) => {
            if (s.pending) return {};
            const r = s.restaurants.find((r) => r.id === restaurantId),
              d = r?.menu.find((d) => d.id === dishId);
            if (!d || !Number.isInteger(delta)) return {};
            const items =
              s.cart?.restaurantId === restaurantId ? s.cart.items : [];
            const prior = items.find((i) => i.dishId === dishId);
            const qty = Math.max(
              0,
              Math.min(d.maxQty, (prior?.qty ?? 0) + delta),
            );
            const next = [
              ...items.filter((i) => i.dishId !== dishId),
              ...(qty ? [{ dishId, qty }] : []),
            ];
            return {
              cart: next.length ? { restaurantId, items: next } : null,
              error: "",
            };
          }),
        setMeal: (restaurantId, dishIds) =>
          set((s) => {
            if (s.pending) return {};
            const r = s.restaurants.find((r) => r.id === restaurantId);
            if (
              !r ||
              !dishIds.length ||
              dishIds.some((id) => !r.menu.find((d) => d.id === id))
            )
              return {};
            const items = [...new Set(dishIds)].map((dishId) => ({
              dishId,
              qty: 1,
            }));
            return { cart: { restaurantId, items }, error: "" };
          }),
        clearCart: () => {
          if (!get().pending) set({ cart: null });
        },
        placeOrder: async () => {
          const s = get(),
            cart = selectCart(s);
          if (s.pending || !cart?.lines.length) return false;
          const current = generation,
            requestId = crypto.randomUUID();
          set({ pending: "food", error: "" });
          try {
            await adapter.update_food_cart({
              restaurantId: cart.cart.restaurantId,
              addressId: CONFIG.mock.addressId,
              cartItems: cart.cart.items,
              config: deliveryConfig(s),
            });
            const quoted = await adapter.get_food_cart({
              addressId: CONFIG.mock.addressId,
            });
            if (quoted.bill.total !== cart.bill.total)
              throw new Error("Price changed; review the cart again");
            const { orderId } = await adapter.place_food_order({
              addressId: CONFIG.mock.addressId,
              requestId,
            });
            if (current !== generation) return false;
            const restaurant =
              s.restaurants.find((r) => r.id === cart.cart.restaurantId)
                ?.name ?? "Restaurant";
            set((now) => ({
              pending: null,
              cart: null,
              ledger: [
                ...now.ledger,
                {
                  id: orderId,
                  total: quoted.bill.total,
                  day: now.clockToday,
                  restaurant,
                },
              ],
              lastOrder: { id: orderId, total: quoted.bill.total, restaurant },
            }));
            return true;
          } catch (e) {
            if (current === generation)
              set({
                pending: null,
                error: e instanceof Error ? e.message : "Mock payment failed",
              });
            return false;
          }
        },
        setTable: (part) =>
          set((s) => (s.pending ? {} : { table: { ...s.table, ...part } })),
        reserve: async (slot, { venueId, guests }) => {
          const s = get(),
            venue = s.venues.find((v) => v.id === venueId);
          if (s.pending || !venue) return false;
          if (!Number.isInteger(guests) || guests < 1 || guests > 8) {
            set({ error: "Choose 1–8 guests" });
            return false;
          }
          const current = generation;
          set({ pending: "table", error: "" });
          try {
            const slots = await adapter.get_available_slots({
              restaurantId: venue.id,
              date: "demo-day",
            });
            if (!slots.some((x) => x.id === slot))
              throw new Error("Select an available slot");
            const { orderId } = await adapter.book_table({
              restaurantId: venue.id,
              slotId: slot,
              guests,
              requestId: crypto.randomUUID(),
            });
            if (current !== generation) return false;
            set((now) => ({
              pending: null,
              table: {
                ...now.table,
                venueId,
                people: guests,
                profile: null,
                lines: [],
              },
              lastBooking: {
                id: orderId,
                venueId,
                venue: venue.name,
                guests,
                total: null,
                mode: "direct",
                slot,
              },
            }));
            return true;
          } catch (e) {
            if (current === generation)
              set({
                pending: null,
                error:
                  e instanceof Error ? e.message : "Mock reservation failed",
              });
            return false;
          }
        },
        confirmTableMeal: (reservationId) => {
          const { lastBooking, pending, table, venues } = get();
          if (pending) return false;
          const venue = venues.find((v) => v.id === lastBooking?.venueId);
          if (
            !lastBooking ||
            lastBooking.id !== reservationId ||
            !venue ||
            table.venueId !== venue.id ||
            table.people !== lastBooking.guests
          ) {
            set({ error: "Choose dishes for the confirmed reservation." });
            return false;
          }
          const lines = table.lines.flatMap(({ dish, qty }) => {
            const menuDish = venue.menu.find((item) => item.id === dish.id);
            return menuDish ? [{ dish: menuDish, qty }] : [];
          });
          if (lines.length !== table.lines.length) {
            set({
              error: "Choose dishes from the reserved restaurant's menu.",
            });
            return false;
          }
          const result = evaluateEdit(lines, {
            budget: table.budget,
            people: lastBooking.guests,
            diet: table.diet,
            cfg: venue.dineIn,
          });
          if (!result.valid) {
            set({ error: result.messages.join(". ") });
            return false;
          }
          set({
            error: "",
            lastBooking: {
              ...lastBooking,
              total: result.bill.total,
              meal: lines.map(({ dish, qty }) => ({
                dishId: dish.id,
                name: dish.name,
                qty,
              })),
            },
          });
          return true;
        },
        setStudentRewards: (studentRewards) => {
          if (!get().pending) set({ studentRewards });
        },
        clearError: () => set({ error: "" }),
        reset: () => {
          generation++;
          set(initial(adapter));
          void get().loadCatalog();
        },
      }),
      {
        name: STORE_KEY,
        version: SCHEMA_VERSION,
        storage: createJSONStorage(
          () =>
            storage ??
            (typeof localStorage === "undefined"
              ? memoryStorage()
              : localStorage),
        ),
        partialize: (s) => ({
          budget: s.budget,
          ledger: s.ledger,
          clockToday: s.clockToday,
          studentRewards: s.studentRewards,
          cart: s.cart,
          filters: s.filters,
          table: s.table,
          lastOrder: s.lastOrder,
          lastBooking: s.lastBooking,
        }),
        migrate: (persisted, version) => {
          if (version !== 1 || !persisted || typeof persisted !== "object")
            return {};
          const old = persisted as Partial<AppState> & {
            budget?: Budget & { plan?: string };
          };
          const previous = old.budget;
          if (!previous) return {};
          const preference: BudgetPreference =
            previous.plan === "many_small"
              ? "simple"
              : previous.plan === "fewer_bigger" ||
                  previous.plan === "weekend_splurge"
                ? "high"
                : "medium";
          return {
            ...old,
            budget: {
              on: previous.on,
              configured: previous.configured,
              period: previous.period,
              total: previous.total,
              preference,
            },
          };
        },
      },
    ),
  );
}
export const useAppStore = createAppStore();
