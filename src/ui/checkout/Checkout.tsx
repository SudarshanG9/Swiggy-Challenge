import {
  CheckCircle2,
  ShieldCheck,
  Wallet,
  ArrowRight,
  CreditCard,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  useAppStore,
  selectCart,
  selectBudget,
  selectImpact,
} from "../../store/index.ts";
import { formatINR } from "../../lib/money.ts";
import { dishPrice } from "../../lib/fitsFilter.ts";
import {
  BackTitle,
  DietMark,
  Stepper,
  PriceRow,
  Shimmer,
  StatusPanel,
} from "../common/Primitives";
export default function Checkout() {
  const s = useAppStore(),
    cart = selectCart(s),
    impact = selectImpact(s),
    nav = useNavigate();
  if (s.cart && (s.catalogStatus === "idle" || s.catalogStatus === "loading"))
    return <Shimmer count={1} />;
  if (s.cart && s.catalogStatus === "error")
    return (
      <StatusPanel
        title="Cart couldn't load"
        description={s.catalogError}
        onRetry={s.loadCatalog}
      />
    );
  if (s.cart && !cart)
    return (
      <StatusPanel
        title="Cart needs an update"
        description="Some saved items or quantities are unavailable. Choose your items again."
        actionLabel="Browse food"
        onRetry={() => nav("/food")}
      />
    );
  if (!cart?.lines.length)
    return (
      <StatusPanel
        title="Your cart is empty"
        description="Add something from the Food tab."
        actionLabel="Browse food"
        onRetry={() => nav("/food")}
      />
    );
  const r = s.restaurants.find((r) => r.id === cart.cart.restaurantId)!;
  return (
    <div className="checkout-content">
      <BackTitle title="Your cart" to={"/food/" + r.id} />
      <section className="card">
        <h2>{r.name}</h2>
        {cart.lines.map((l) => (
          <div className="checkout-item" key={l.dish.id}>
            <div>
              <DietMark diet={l.dish.diet} />
              <h3>{l.dish.name}</h3>
              <small>{formatINR(dishPrice(l.dish) * l.qty)}</small>
            </div>
            <Stepper
              qty={l.qty}
              max={l.dish.maxQty}
              label={l.dish.name}
              disabled={!!s.pending}
              onChange={(delta) => s.addDish(r.id, l.dish.id, delta)}
            />
          </div>
        ))}
      </section>
      <section className="card">
        <h2>Bill details</h2>
        <PriceRow label="Item subtotal" amount={cart.bill.itemTotal} />
        <PriceRow label="Packaging" amount={cart.bill.packaging} />
        <PriceRow label="Food GST" amount={cart.bill.foodGst} />
        <PriceRow
          label={
            cart.bill.delivery === 0
              ? "Delivery · Student Rewards"
              : "Delivery (incl. GST)"
          }
          amount={cart.bill.delivery + cart.bill.deliveryGst}
          green={cart.bill.delivery === 0}
        />
        <PriceRow
          label="Platform fee (incl. GST)"
          amount={cart.bill.platformInclGst}
        />
        <PriceRow label="Total payable" amount={cart.bill.total} strong />
      </section>
      {s.budget.on && (
        <div
          className={"checkout-budget-note " + (impact.over ? "warning" : "")}
        >
          <Wallet size={18} />
          <div>
            <b>
              {impact.remaining >= 0
                ? formatINR(impact.remaining) + " left after this order"
                : formatINR(-impact.remaining) +
                  " over budget after this order"}
            </b>
            {impact.over && (
              <p className="small">You can still continue with the order.</p>
            )}
          </div>
        </div>
      )}
      <div className="secure-note">
        <ShieldCheck size={22} />
        <p>
          Simulated checkout. No card details, actual payment or food order.
        </p>
      </div>
      {s.error && (
        <p className="warning" role="alert">
          {s.error}
        </p>
      )}
      <button
        className="primary-button full pay-button"
        disabled={!!s.pending}
        onClick={async () => {
          if (await s.placeOrder()) nav("/food/confirmation");
        }}
      >
        <CreditCard size={19} />
        {s.pending === "food"
          ? "Simulating payment…"
          : "Pay " + formatINR(cart.bill.total) + " (demo)"}
        <ArrowRight size={18} />
      </button>
    </div>
  );
}
export function FoodConfirmation() {
  const s = useAppStore(),
    nav = useNavigate(),
    order = s.lastOrder,
    summary = selectBudget(s);
  if (!order)
    return (
      <StatusPanel
        title="No order to confirm"
        description="Your completed order will appear here after checkout."
        actionLabel="Browse food"
        onRetry={() => nav("/food")}
      />
    );
  return (
    <div className="confirmation">
      <div className="confirmation-icon">
        <CheckCircle2 size={46} />
      </div>
      <h1>Order simulated!</h1>
      <p>{order.restaurant + " · " + formatINR(order.total)}</p>
      <div className="confirmation-code">Order ID · {order.id}</div>
      {s.budget.on && (
        <div className="card">
          <h2>Budget updated</h2>
          <b className="display-amount">
            {formatINR(Math.abs(summary.remaining))}{" "}
            {summary.remaining < 0 ? "over budget" : "left"}
          </b>
        </div>
      )}
      <p className="muted">No real payment or order was placed.</p>
      <button className="primary-button full" onClick={() => nav("/food")}>
        Back to food <ArrowRight size={17} />
      </button>
    </div>
  );
}
