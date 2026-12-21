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
import { useAppStore, selectFoodFeed } from "../../store/index.ts";
import { formatINR } from "../../lib/money.ts";
import { PREFERENCE_LABELS } from "../../lib/budgetRecommendations.ts";
import { FoodPhoto } from "../common/Primitives";
import { useSheet } from "../common/useSheet";
import { useState } from "react";
export default function Home() {
  const s = useAppStore(),
    nav = useNavigate(),
    { openSheet } = useSheet(),
    [notice, setNotice] = useState(false),
    [query, setQuery] = useState("");
  const budgetAware = s.budget.on && s.budget.configured;
  const popular = budgetAware
    ? selectFoodFeed(s)
        .filter((x) => x.status?.kind === "fits")
        .slice(0, 2)
    : s.restaurants.slice(0, 2).map((r) => ({ r, meal: null }));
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
        <section className="home-budget-row">
          <div className="budget-row-icon">
            <Wallet size={20} />
          </div>
          <div>
            <h3>Budget picks</h3>
            <p>{PREFERENCE_LABELS[s.budget.preference]} price preference</p>
          </div>
          <button className="text-button" onClick={() => nav("/food")}>
            Explore <ChevronRight size={15} />
          </button>
        </section>
      ) : (
        <section className="home-budget-row">
          <div className="budget-row-icon">
            <Wallet size={20} />
          </div>
          <div>
            <h3>Budget Mode</h3>
            <p>Find all-in prices within your spending budget.</p>
          </div>
          <button
            className="text-button"
            aria-label="Set up Budget Mode"
            onClick={() => openSheet("spend")}
          >
            Set up <ArrowRight size={15} />
          </button>
        </section>
      )}
      {popular.length > 0 && (
        <section className="nearby-section">
          <div className="section-heading">
            <h2>{budgetAware ? "Recommended nearby" : "Popular nearby"}</h2>
            <button className="text-button" onClick={() => nav("/food")}>
              See all <ChevronRight size={15} />
            </button>
          </div>
          <div className="nearby-grid">
            {popular.map(({ r, meal }) => (
              <button
                key={r.id}
                className="nearby-card"
                onClick={() => nav("/food/" + r.id)}
              >
                <FoodPhoto image={r.image} />
                <b>{r.name}</b>
                <small>
                  {meal
                    ? formatINR(meal.total) + " all-in"
                    : r.etaMin.join("–") + " min · " + r.area}
                </small>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
