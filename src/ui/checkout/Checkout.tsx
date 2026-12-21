import {
  CheckCircle2,
  ShieldCheck,
  Wallet,
  ArrowRight,
  CreditCard,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  useAppStore,
  selectCart,
  selectBudget,
  selectImpact,
} from "../../store/index.ts";
import { formatINR, approximateINR } from "../../lib/money.ts";
import { dishPrice } from "../../lib/fitsFilter.ts";
import {
  BackTitle,
  DietMark,
  Stepper,
  PriceRow,
  StatusPanel,
} from "../common/Primitives";
export default function Checkout() {
  const s = useAppStore(),
    cart = selectCart(s),
    summary = selectBudget(s),
    impact = selectImpact(s),
    nav = useNavigate();
  if (!cart?.lines.length)
    return (
      <StatusPanel
        title="Your cart is empty"
        description="Add something from the Food tab."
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
        <section
          className={"impact-card " + (impact.over ? "impact-warning" : "")}
        >
          <div className="flex-between">
            <h3>
              <Wallet size={18} /> Budget impact
            </h3>
            <span className={"pill " + (impact.over ? "warn" : "success")}>
              {impact.over ? "Over cap" : "Fits plan"}
            </span>
          </div>
          {impact.over && (
            <p>
              <AlertCircle size={16} /> This order exceeds your current{" "}
              {formatINR(summary.cap)} cap. You can still continue.
            </p>
          )}
          <div className="impact-balance">
            <b>{approximateINR(impact.remaining)} left</b>
            <small>for {impact.ordersLeft} more orders</small>
          </div>
          <div className="flex-between">
            <span>Next order allowance</span>
            <b>{formatINR(impact.cap)}</b>
          </div>
        </section>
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
  return (
    <div className="confirmation">
      <div className="confirmation-icon">
        <CheckCircle2 size={46} />
      </div>
      <h1>Order simulated!</h1>
      <p>
        {order
          ? order.restaurant + " · " + formatINR(order.total)
          : "Your mock order is complete."}
      </p>
      {order && <div className="confirmation-code">Order ID · {order.id}</div>}
      {s.budget.on && (
        <div className="card">
          <h2>Budget updated</h2>
          <b className="display-amount">
            {approximateINR(summary.remaining)} left
          </b>
          <p>
            {summary.ordersLeft} orders left · {formatINR(summary.cap)}{" "}
            allowance
          </p>
        </div>
      )}
      <p className="muted">No real payment or order was placed.</p>
      <button className="primary-button full" onClick={() => nav("/food")}>
        Back to food <ArrowRight size={17} />
      </button>
    </div>
  );
}
