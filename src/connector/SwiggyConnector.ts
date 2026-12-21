import type {
  Cart,
  CartItem,
  DeliveryRestaurant,
  DineoutVenue,
  Dish,
  Line,
  LedgerEntry,
  Budget,
  DeliveryConfig,
} from "../lib/types.ts";
import type { deliveryBill } from "../lib/pricing.ts";

export interface Address {
  id: string;
  label: string;
}
export interface Slot {
  id: string;
  label: string;
}
export interface CartWithBill {
  cart: Cart;
  lines: Line[];
  bill: ReturnType<typeof deliveryBill>;
}
export interface Seed {
  clockToday: number;
  budget: Budget;
  ledger: LedgerEntry[];
}
export interface SwiggyConnector {
  get_addresses(): Promise<Address[]>;
  search_restaurants(a: {
    addressId: string;
    query?: string;
  }): Promise<DeliveryRestaurant[]>;
  search_menu(a: {
    addressId: string;
    query: string;
    vegFilter?: 0 | 1;
  }): Promise<Dish[]>;
  get_restaurant_menu(a: { restaurantId: string }): Promise<DeliveryRestaurant>;
  update_food_cart(a: {
    restaurantId: string;
    addressId: string;
    cartItems: CartItem[];
    config: DeliveryConfig;
  }): Promise<void>;
  get_food_cart(a: { addressId: string }): Promise<CartWithBill>;
  place_food_order(a: {
    addressId: string;
    requestId: string;
    paymentMethod?: "COD" | "UPI";
  }): Promise<{ orderId: string }>;
  search_restaurants_dineout(a: {
    query?: string;
    latitude?: number;
    longitude?: number;
  }): Promise<DineoutVenue[]>;
  get_restaurant_details(a: { restaurantId: string }): Promise<DineoutVenue>;
  get_available_slots(a: {
    restaurantId: string;
    date: string;
  }): Promise<Slot[]>;
  book_table(a: {
    restaurantId: string;
    slotId: string;
    guests: number;
    requestId: string;
  }): Promise<{ orderId: string }>;
  seed(): Seed;
}
