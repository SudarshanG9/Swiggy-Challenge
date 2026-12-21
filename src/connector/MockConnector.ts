import deliveryJSON from "../data/delivery.json" with { type: "json" };
import dineoutJSON from "../data/dineout.json" with { type: "json" };
import seedJSON from "../data/seed.json" with { type: "json" };
import { deliverySchema, dineoutSchema, seedSchema } from "../data/schemas.ts";
import { CONFIG } from "../data/config.ts";
import { deliveryBill } from "../lib/pricing.ts";
import { dishPrice } from "../lib/fitsFilter.ts";
import type {
  Cart,
  DeliveryConfig,
  DeliveryRestaurant,
  DineoutVenue,
  Line,
} from "../lib/types.ts";
import type { CartWithBill, SwiggyConnector } from "./SwiggyConnector.ts";

export const buildCartBill = (
  r: DeliveryRestaurant,
  cart: Cart,
  cfg: DeliveryConfig,
): CartWithBill => {
  if (
    cart.restaurantId !== r.id ||
    new Set(cart.items.map((i) => i.dishId)).size !== cart.items.length
  )
    throw new Error("Invalid cart");
  const lines: Line[] = cart.items.map((i) => {
    const dish = r.menu.find((d) => d.id === i.dishId);
    if (!dish || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > dish.maxQty)
      throw new Error("Invalid cart item");
    return { dish, qty: i.qty };
  });
  const itemTotal = lines.reduce(
    (sum, l) => sum + dishPrice(l.dish) * l.qty,
    0,
  );
  const bill = deliveryBill(itemTotal, lines.length ? r.packaging : 0, cfg);
  return {
    cart,
    lines,
    bill: lines.length
      ? bill
      : {
          itemTotal: 0,
          packaging: 0,
          foodGst: 0,
          delivery: 0,
          platformFee: 0,
          platformGst: 0,
          deliveryGst: 0,
          feesGst: 0,
          platformInclGst: 0,
          total: 0,
        },
  };
};
export class MockConnector implements SwiggyConnector {
  private delivery: DeliveryRestaurant[] = deliverySchema.parse(deliveryJSON);
  private venues: DineoutVenue[] = dineoutSchema.parse(dineoutJSON);
  private initial = seedSchema.parse(seedJSON);
  private paymentRequests = new Map<string, Promise<{ orderId: string }>>();
  private bookingRequests = new Map<string, Promise<{ orderId: string }>>();
  private cart?: CartWithBill;
  private failReason?: string;
  private latency: number;
  constructor(latency = CONFIG.mock.latency) {
    this.latency = latency;
  }
  failNext(message = "Mock connector unavailable; please retry.") {
    this.failReason = message;
  }
  private async delay(latency = this.latency) {
    if (latency > 0) await new Promise<void>((r) => setTimeout(r, latency));
    if (this.failReason) {
      const error = this.failReason;
      this.failReason = undefined;
      throw new Error(error);
    }
  }
  private readRestaurant(id: string) {
    const r = this.delivery.find((r) => r.id === id);
    if (!r) throw new Error("Restaurant not found");
    return r;
  }
  private readVenue(id: string) {
    const v = this.venues.find((v) => v.id === id);
    if (!v) throw new Error("Venue not found");
    return v;
  }
  seed() {
    return structuredClone(this.initial);
  }
  async get_addresses() {
    await this.delay();
    return [{ id: CONFIG.mock.addressId, label: CONFIG.mock.location }];
  }
  async search_restaurants({ query }: { addressId: string; query?: string }) {
    // The bundled catalog is locally available at startup.
    await this.delay(0);
    const q = query?.toLowerCase();
    return structuredClone(
      this.delivery.filter(
        (r) =>
          !q ||
          [r.name, ...r.cuisines].some((s) => s.toLowerCase().includes(q)),
      ),
    );
  }
  async search_menu({
    query,
    vegFilter,
  }: {
    addressId: string;
    query: string;
    vegFilter?: 0 | 1;
  }) {
    await this.delay();
    return structuredClone(
      this.delivery
        .flatMap((r) => r.menu)
        .filter(
          (d) =>
            d.name.toLowerCase().includes(query.toLowerCase()) &&
            (!vegFilter || d.diet === "veg"),
        ),
    );
  }
  async get_restaurant_menu({ restaurantId }: { restaurantId: string }) {
    await this.delay();
    return structuredClone(this.readRestaurant(restaurantId));
  }
  async update_food_cart({
    restaurantId,
    cartItems,
    config,
  }: {
    restaurantId: string;
    addressId: string;
    cartItems: Cart["items"];
    config: DeliveryConfig;
  }) {
    await this.delay();
    this.cart = buildCartBill(
      this.readRestaurant(restaurantId),
      { restaurantId, items: structuredClone(cartItems) },
      config,
    );
  }
  async get_food_cart(_a: { addressId: string }) {
    await this.delay();
    if (!this.cart) throw new Error("Cart is empty");
    return structuredClone(this.cart);
  }
  private once(
    map: Map<string, Promise<{ orderId: string }>>,
    key: string,
    work: () => Promise<{ orderId: string }>,
  ) {
    const existing = map.get(key);
    if (existing) return existing;
    const pending = work();
    map.set(key, pending);
    void pending.catch(() => {
      map.delete(key);
    });
    return pending;
  }
  place_food_order({
    requestId,
  }: {
    addressId: string;
    requestId: string;
    paymentMethod?: "COD" | "UPI";
  }) {
    return this.once(this.paymentRequests, requestId, async () => {
      await this.delay();
      if (!this.cart?.lines.length) throw new Error("Cart is empty");
      return { orderId: "FOOD-" + requestId.slice(0, 8).toUpperCase() };
    });
  }
  async search_restaurants_dineout({
    query,
  }: {
    query?: string;
    latitude?: number;
    longitude?: number;
  }) {
    await this.delay(0);
    return structuredClone(
      this.venues.filter(
        (v) => !query || v.name.toLowerCase().includes(query.toLowerCase()),
      ),
    );
  }
  async get_restaurant_details({ restaurantId }: { restaurantId: string }) {
    await this.delay();
    return structuredClone(this.readVenue(restaurantId));
  }
  async get_available_slots({
    restaurantId,
  }: {
    restaurantId: string;
    date: string;
  }) {
    await this.delay();
    this.readVenue(restaurantId);
    return [
      { id: "18:30", label: "6:30 PM" },
      { id: "19:30", label: "7:30 PM" },
      { id: "20:00", label: "8:00 PM" },
    ];
  }
  book_table({
    restaurantId,
    slotId,
    guests,
    requestId,
  }: {
    restaurantId: string;
    slotId: string;
    guests: number;
    requestId: string;
  }) {
    return this.once(this.bookingRequests, requestId, async () => {
      await this.delay();
      this.readVenue(restaurantId);
      if (
        !["18:30", "19:30", "20:00"].includes(slotId) ||
        guests < 1 ||
        guests > 8 ||
        !Number.isInteger(guests)
      )
        throw new Error("Invalid booking");
      return { orderId: "TABLE-" + requestId.slice(0, 8).toUpperCase() };
    });
  }
}
export const connector = new MockConnector();
