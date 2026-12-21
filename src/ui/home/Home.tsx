import {
  ArrowRight,
  Search,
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
    [notice, setNotice] = useState(false),
    [query, setQuery] = useState("");
  return (
    <div className="home-content">
      <form
        className="search-field home-search"
        onSubmit={(e) => {
          e.preventDefault();
          nav(
            "/food" +
              (query.trim() ? "?q=" + encodeURIComponent(query.trim()) : ""),
          );
        }}
      >
        <Search size={20} />
        <input
          aria-label="Search food on home"
          placeholder="Search restaurants or dishes"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" className="icon-button" aria-label="Search food">
          <ArrowRight size={20} />
        </button>
      </form>
      <div className="section-heading home-title">
        <h1>What are you in the mood for?</h1>
      </div>
      <div className="bento">
        <button className="bento-food" onClick={() => nav("/food")}>
          <Utensils size={20} />
          <b>Food delivery</b>
          <small>Restaurants and menus</small>
          <FoodPhoto image="biryani" />
        </button>
        <button className="bento-dine" onClick={() => nav("/dineout")}>
          <CalendarDays size={20} />
          <b>Dineout</b>
          <small>Find a table</small>
          <FoodPhoto image="copper" />
        </button>
        <button className="bento-grocery" onClick={() => setNotice((v) => !v)}>
          <ShoppingBasket size={20} />
          <b>Groceries</b>
          <small>Outside demo scope</small>
        </button>
      </div>
      {notice && (
        <p role="status" className="muted">
          Grocery delivery is outside this prototype.
        </p>
      )}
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
          <h2>Budget Mode</h2>
          <p>Set a spending plan and see all-in prices before ordering.</p>
          <button
            onClick={() => openSheet("spend")}
            className="secondary-button"
          >
            Set up Budget Mode <ArrowRight size={17} />
          </button>
        </section>
      )}
      {s.restaurants.length > 0 && (
        <section className="nearby-section">
          <div className="section-heading">
            <h2>Popular nearby</h2>
            <button className="text-button" onClick={() => nav("/food")}>
              See all <ChevronRight size={15} />
            </button>
          </div>
          <div className="nearby-grid">
            {s.restaurants.slice(0, 2).map((r) => (
              <button
                key={r.id}
                className="nearby-card"
                onClick={() => nav("/food/" + r.id)}
              >
                <FoodPhoto image={r.image} />
                <b>{r.name}</b>
                <small>
                  {r.etaMin.join("–")} min · {r.area}
                </small>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
