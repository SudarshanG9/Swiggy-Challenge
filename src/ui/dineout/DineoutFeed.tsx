import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, Search, MapPin, ArrowRight, Users } from "lucide-react";
import { useAppStore } from "../../store/index.ts";
import { formatINR } from "../../lib/money.ts";
import { FoodPhoto, Rating, Shimmer, StatusPanel } from "../common/Primitives";
export default function DineoutFeed() {
  const s = useAppStore(),
    nav = useNavigate(),
    [query, setQuery] = useState("");
  const venues = s.venues.filter((v) =>
    [v.name, v.area].some((x) => x.toLowerCase().includes(query.toLowerCase())),
  );
  return (
    <div className="dineout-content">
      <section className="dine-hero">
        <div>
          <span className="eyebrow">GROUP DINING</span>
          <h1>
            A seat for
            <br />
            everyone.
          </h1>
          <p>Plan a shared order and split the all-in bill before you go.</p>
        </div>
        <FoodPhoto image="mint" />
      </section>
      <div className="search-field">
        <Search size={19} />
        <input
          aria-label="Search venues"
          placeholder="Find a dining spot"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="group-info">
        <Users size={21} />
        <span>
          <b>Table Budget</b>
          <small>Set budget, group size and food preferences.</small>
        </span>
        <CalendarDays size={20} />
      </div>
      <div className="section-heading">
        <h2>Dining spots near you</h2>
      </div>
      {s.catalogStatus === "loading" || s.catalogStatus === "idle" ? (
        <Shimmer />
      ) : s.catalogStatus === "error" ? (
        <StatusPanel
          title="Venues couldn't load"
          description={s.catalogError}
          onRetry={s.loadCatalog}
        />
      ) : venues.length === 0 ? (
        <StatusPanel
          title="No matching venues"
          description="Try another search."
        />
      ) : (
        <div className="restaurant-list">
          {venues.map((v) => (
            <article className="venue-card" key={v.id}>
              <button
                className="venue-photo-link"
                aria-label={"View " + v.name + " details"}
                onClick={() => nav("/dineout/" + v.id)}
              >
                <FoodPhoto image={v.id} />
              </button>
              <div className="venue-details">
                <div className="flex-between">
                  <h3>{v.name}</h3>
                  <Rating rating={v.rating} />
                </div>
                <p>
                  <MapPin size={13} /> {v.area} · {v.distanceKm} km ·{" "}
                  {formatINR(v.costForTwo)} for two
                </p>
                <div className="dine-offer">{v.offerLabel} · illustrative</div>
                <div className="venue-actions">
                  <button
                    className="primary-button"
                    onClick={() => nav("/dineout/" + v.id)}
                  >
                    View details <ArrowRight size={16} />
                  </button>
                  <button
                    className="secondary-button"
                    onClick={() => {
                      s.setTable({ venueId: v.id, profile: null, lines: [] });
                      nav("/dineout/table/" + v.id);
                    }}
                  >
                    Plan Table Budget
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
