import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  CalendarDays,
  MapPin,
  Users,
  Wallet,
  Minus,
  Plus,
  ArrowRight,
} from "lucide-react";
import { useAppStore } from "../../store/index.ts";
import { formatINR } from "../../lib/money.ts";
import {
  BackTitle,
  DietMark,
  FoodPhoto,
  Rating,
  Shimmer,
  StatusPanel,
} from "../common/Primitives";
import { ReservationSheet } from "./ReservationSheet";
export default function VenueDetails() {
  const { venueId } = useParams(),
    s = useAppStore(),
    nav = useNavigate();
  const [guests, setGuests] = useState(
    s.lastBooking && s.lastBooking.venueId === venueId
      ? s.lastBooking.guests
      : 4,
  );
  const [booking, setBooking] = useState(false);
  const [fullMenu, setFullMenu] = useState(false);
  const v = s.venues.find((x) => x.id === venueId);
  if (!v)
    return s.catalogStatus === "loading" || s.catalogStatus === "idle" ? (
      <Shimmer />
    ) : (
      <StatusPanel
        title="Venue unavailable"
        description="Choose another dining spot."
        onRetry={() => nav("/dineout")}
      />
    );
  const menu = fullMenu ? v.menu : v.menu.slice(0, 8);
  return (
    <div className="venue-detail">
      <BackTitle title="Restaurant details" to="/dineout" />
      <section className="menu-hero">
        <FoodPhoto image={v.id} />
        <div className="menu-heading">
          <div className="flex-between">
            <h1>{v.name}</h1>
            <Rating rating={v.rating} />
          </div>
          <p>
            <MapPin size={14} /> {v.area} · {v.distanceKm} km
          </p>
          <small>{formatINR(v.costForTwo)} for two · Menu estimate</small>
        </div>
      </section>
      {v.offerLabel && (
        <section className="dine-offer detail-offer">
          {v.offerLabel} · Illustrative
        </section>
      )}
      <section className="card venue-booking">
        <h2>Book a table</h2>
        <div className="flex-between people-control">
          <span>
            <Users size={18} /> <b>Guests</b>
          </span>
          <div className="stepper">
            <button
              disabled={guests <= 1}
              aria-label="Fewer guests"
              onClick={() => setGuests((n) => n - 1)}
            >
              <Minus size={16} />
            </button>
            <span>{guests}</span>
            <button
              disabled={guests >= 8}
              aria-label="More guests"
              onClick={() => setGuests((n) => n + 1)}
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
        <button
          className="primary-button full"
          onClick={() => setBooking(true)}
        >
          <CalendarDays size={18} /> Book Table <ArrowRight size={16} />
        </button>
      </section>
      <section className="card venue-budget-callout">
        <div>
          <Wallet size={20} />
          <h2>Plan your dine-in meal</h2>
        </div>
        <p>
          After reserving, compare shared meals and see the estimated bill for
          your group.
        </p>
        <button
          className="secondary-button full"
          onClick={() => {
            if (
              s.lastBooking?.venueId !== v.id ||
              s.lastBooking.guests !== guests
            )
              s.setTable({
                venueId: v.id,
                people: guests,
                profile: null,
                lines: [],
              });
            nav("/dineout/table/" + v.id);
          }}
        >
          Plan Table Budget <ArrowRight size={16} />
        </button>
      </section>
      <section className="menu-section">
        <div className="flex-between">
          <h2>Menu</h2>
          <span className="muted small">{v.menu.length} dishes</span>
        </div>
        {menu.map((d) => (
          <article className="dish-row" key={d.id}>
            <div>
              <DietMark diet={d.diet} />
              <h3>{d.name}</h3>
              <small className="muted">
                Serves {d.serves} · {d.category}
              </small>
            </div>
            <b>{formatINR(d.price)}</b>
          </article>
        ))}
        <button
          className="secondary-button full"
          onClick={() => setFullMenu((x) => !x)}
        >
          {fullMenu ? "Show menu highlights" : "Show full menu"}
        </button>
      </section>
      <ReservationSheet
        open={booking}
        onClose={() => setBooking(false)}
        venueId={v.id}
        venueName={v.name}
        guests={guests}
      />
    </div>
  );
}
