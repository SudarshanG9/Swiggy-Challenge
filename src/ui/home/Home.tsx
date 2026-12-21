import {
  ArrowRight,
  Search,
  Mic,
  Sparkles,
  Wallet,
  CalendarDays,
  ShoppingBasket,
  Utensils,
  ChevronRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppStore, selectBudget } from "../../store/index.ts";
import { approximateINR, formatINR } from "../../lib/money.ts";
import { FoodPhoto } from "../common/Primitives";
import { useSheet } from "../common/useSheet";
import { useState } from "react";
export default function Home() {
  const s = useAppStore(),
    summary = selectBudget(s),
    nav = useNavigate(),
    { openSheet } = useSheet(),
    [notice, setNotice] = useState(false);
  const quickFood = () => {
    if (s.budget.configured) {
      s.setBudgetOn(true);
      nav("/food");
    } else nav("/food?sheet=spend");
  };
  return (
    <div className="home-content">
      <button className="search-field" onClick={() => openSheet("assistant")}>
        <Search size={20} />
        <span>Search food, places or a budget</span>
        <Mic size={18} />
      </button>
      <section className="home-hero">
        <div className="hero-copy">
          <span className="eyebrow">YOUR CAMPUS, YOUR CRAVINGS</span>
          <h1>
            Good food.
            <br />
            Better plans.
          </h1>
          <p>Order in, go out, and make your money go further.</p>
          <button className="hero-button" onClick={quickFood}>
            Explore Budget Mode <ArrowRight size={16} />
          </button>
        </div>
        <FoodPhoto className="hero-photo" image="thali" />
      </section>
      <div className="section-heading">
        <h2>What are you in the mood for?</h2>
      </div>
      <div className="bento">
        <button className="bento-food" onClick={() => nav("/food")}>
          <Utensils size={20} />
          <b>Food delivery</b>
          <small>Find your favourites</small>
          <FoodPhoto image="biryani" />
        </button>
        <button className="bento-dine" onClick={() => nav("/dineout")}>
          <CalendarDays size={20} />
          <b>Dineout</b>
          <small>Plan a table</small>
          <FoodPhoto image="copper" />
        </button>
        <button className="bento-grocery" onClick={() => setNotice((v) => !v)}>
          <ShoppingBasket size={20} />
          <b>Instamart</b>
          <small>Outside demo scope</small>
        </button>
      </div>
      {notice && (
        <p role="status" className="muted">
          Instamart is outside this prototype.
        </p>
      )}
      <section className="pocket-strip">
        <div className="round-icon">
          <Sparkles size={23} />
        </div>
        <div>
          <h3>Pocket Hero</h3>
          <p>Find full meals within your budget.</p>
        </div>
        <button
          className="icon-button"
          onClick={quickFood}
          aria-label="Explore budget-friendly food"
        >
          <ChevronRight size={24} />
        </button>
      </section>
      {s.budget.on && s.budget.configured ? (
        <section className="wallet-card">
          <div className="wallet-top">
            <div>
              <Wallet size={18} />
              <span>
                {s.budget.period === "monthly" ? "Monthly" : "Weekly"} plan
              </span>
            </div>
            <button onClick={() => openSheet("spend")} className="text-button">
              Manage plan <ChevronRight size={14} />
            </button>
          </div>
          <b className="wallet-amount">
            {approximateINR(summary.remaining)} <span>left</span>
          </b>
          <div className="wallet-progress">
            <i
              style={{
                width:
                  Math.min(100, (summary.spent / s.budget.total) * 100) + "%",
              }}
            />
          </div>
          <div className="wallet-facts">
            <span>
              <b>{summary.ordersLeft}</b> orders left
            </span>
            <span>
              <b>{formatINR(summary.cap)}</b>/order
            </span>
            <span className="pace">{summary.pace}</span>
          </div>
          <div className="wallet-actions">
            <button className="primary-button" onClick={() => nav("/food")}>
              Find meals
            </button>
            <button
              className="secondary-button"
              onClick={() => nav("/dineout")}
            >
              Plan a table
            </button>
          </div>
        </section>
      ) : (
        <section className="budget-promo">
          <div className="round-icon">
            <Wallet size={21} />
          </div>
          <h2>Make every rupee count</h2>
          <p>Set a spending plan and see all-in prices before ordering.</p>
          <button onClick={() => openSheet("spend")} className="primary-button">
            Set up Budget Mode <ArrowRight size={17} />
          </button>
        </section>
      )}
    </div>
  );
}
