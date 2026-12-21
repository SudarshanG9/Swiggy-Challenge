import { Sheet } from "./Sheet";
import { CONFIG } from "../../data/config.ts";
import { formatINR, mulBps } from "../../lib/money.ts";
import { useAppStore } from "../../store/index.ts";
import { useNavigate } from "react-router-dom";
export function InfoDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const s = useAppStore(),
    navigate = useNavigate(),
    c = CONFIG.delivery;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Prototype assumptions"
      description="All prices, taxes, discounts and portion estimates are illustrative."
    >
      <section className="assumption-section">
        <h3>Delivery pricing</h3>
        <dl>
          <dt>Food GST</dt>
          <dd>{c.foodGstBps / 100}% (on food & packaging)</dd>
          <dt>Platform fee</dt>
          <dd>
            {formatINR(
              c.platformFeeBase + mulBps(c.platformFeeBase, c.feeGstBps),
            )}{" "}
            incl. GST
          </dd>
          <dt>Delivery fee</dt>
          <dd>
            {formatINR(c.deliveryFee)} + {c.feeGstBps / 100}% GST
          </dd>
          <dt>Student free delivery</dt>
          <dd>Item subtotal ≥ {formatINR(c.studentFreeDeliveryMin)}</dd>
        </dl>
        <label className="toggle-row">
          Student delivery rewards{" "}
          <input
            type="checkbox"
            checked={s.studentRewards}
            onChange={(e) => s.setStudentRewards(e.target.checked)}
          />
        </label>
        <p>
          Coupons do not count toward the fit calculation. Meal categories are
          sample menu availability, not live opening hours.
        </p>
      </section>
      <section className="assumption-section">
        <h3>Budget recommendations</h3>
        <p>
          Price preferences use current affordable sample menu options. They do
          not set a fixed number of orders or a per-order limit. Spending is
          calculated from completed delivery purchases; the demo clock does not
          forecast future spending.
        </p>
      </section>
      <section className="assumption-section">
        <h3>Dineout pricing</h3>
        <dl>
          <dt>GST</dt>
          <dd>{CONFIG.dineIn.gstBps / 100}% after discount</dd>
          <dt>Service charge</dt>
          <dd>{CONFIG.dineIn.serviceChargeBps / 100}%</dd>
          <dt>Student discount</dt>
          <dd>
            {CONFIG.dineIn.studentDiscount.bps / 100}% at{" "}
            {formatINR(CONFIG.dineIn.studentDiscount.minSubtotal)}
          </dd>
        </dl>
      </section>
      <section className="assumption-section">
        <h3>Portion estimates</h3>
        <dl>
          {Object.entries(CONFIG.portions).map(([cat, serves]) => (
            <div className="assumption-row" key={cat}>
              <dt>{cat}</dt>
              <dd>
                {serves} serving{serves === 1 ? "" : "s"}
              </dd>
            </div>
          ))}
        </dl>
        <p>
          Portions and menu nutrition tags are sample estimates, not
          personalized nutrition advice.
        </p>
      </section>
      <section className="assumption-section">
        <h3>Local connector</h3>
        <span className="pill success">Simulated · no network</span>
        <p>
          Mock SwiggyConnector interface. No real accounts, food orders,
          bookings or payments. Day {s.clockToday} is fixed for reproducibility.
        </p>
        <button
          className="secondary-button full"
          onClick={() => {
            s.reset();
            onClose();
            navigate("/");
          }}
        >
          Reset demo to seed
        </button>
      </section>
    </Sheet>
  );
}
