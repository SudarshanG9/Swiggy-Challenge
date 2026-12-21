import type { ReactNode } from "react";
import {
  ArrowLeft,
  Minus,
  Plus,
  Star,
  UtensilsCrossed,
  RefreshCw,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { formatINR } from "../../lib/money.ts";
import type { Diet } from "../../lib/types.ts";
export const images: Record<string, [number, number, string]> = {
  roll: [0, 0, "Paneer roll"],
  rice: [1, 0, "Rice bowl"],
  dosa: [2, 0, "Dosa"],
  sandwich: [3, 0, "Vegetable sandwich"],
  biryani: [0, 1, "Biryani"],
  pizza: [1, 1, "Pizza"],
  noodles: [2, 1, "Noodles"],
  grill: [3, 1, "Grilled platter"],
  copper: [0, 2, "Restaurant interior"],
  mint: [1, 2, "Garden cafe"],
  saffron: [2, 2, "Restaurant table"],
  terrace: [0, 2, "Restaurant interior"],
  olive: [1, 2, "Garden cafe"],
  thali: [3, 2, "Indian thali"],
};
export function FoodPhoto({
  image,
  className = "",
}: {
  image: string;
  className?: string;
}) {
  const [x, y, label] = images[image] ?? images.thali;
  return (
    <div
      role="img"
      aria-label={label}
      className={"food-photo " + className}
      style={{ backgroundPosition: (x / 3) * 100 + "% " + (y / 2) * 100 + "%" }}
    >
      <UtensilsCrossed className="photo-fallback" size={36} />
    </div>
  );
}
export function Rating({ rating }: { rating: number }) {
  return (
    <span className="rating">
      <Star fill="currentColor" size={12} />
      {rating.toFixed(1)}
    </span>
  );
}
export function DietMark({ diet }: { diet: Diet }) {
  return (
    <span
      className={"dietmark " + diet}
      title={
        diet === "veg"
          ? "Vegetarian"
          : diet === "egg"
            ? "Contains egg"
            : "Non-vegetarian"
      }
      aria-label={
        diet === "veg"
          ? "Vegetarian"
          : diet === "egg"
            ? "Contains egg"
            : "Non-vegetarian"
      }
    >
      <span />
    </span>
  );
}
export function Stepper({
  qty,
  max,
  onChange,
  label,
  disabled = false,
}: {
  qty: number;
  max: number;
  onChange: (delta: number) => void;
  label: string;
  disabled?: boolean;
}) {
  return qty === 0 ? (
    <button
      className="add-button"
      disabled={disabled}
      onClick={() => onChange(1)}
      aria-label={"Add " + label}
    >
      ADD <Plus size={15} />
    </button>
  ) : (
    <div className="stepper">
      <button
        disabled={disabled}
        aria-label={"Remove one " + label}
        onClick={() => onChange(-1)}
      >
        <Minus size={15} />
      </button>
      <span aria-live="polite">{qty}</span>
      <button
        disabled={disabled || qty >= max}
        aria-label={"Add one " + label}
        onClick={() => onChange(1)}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}
export function PriceRow({
  label,
  amount,
  strong = false,
  green = false,
}: {
  label: ReactNode;
  amount: number;
  strong?: boolean;
  green?: boolean;
}) {
  return (
    <div
      className={
        "price-row " + (strong ? "total " : "") + (green ? "green" : "")
      }
    >
      <span>{label}</span>
      <b>{formatINR(amount)}</b>
    </div>
  );
}
export function BackTitle({ title, to }: { title: string; to: string }) {
  const navigate = useNavigate();
  return (
    <div className="back-title">
      <button
        className="icon-button"
        aria-label="Go back"
        onClick={() => navigate(to)}
      >
        <ArrowLeft size={21} />
      </button>
      <h1>{title}</h1>
    </div>
  );
}
export function StatusPanel({
  title,
  description,
  onRetry,
  actionLabel = "Retry",
}: {
  title: string;
  description: string;
  onRetry?: () => void;
  actionLabel?: string;
}) {
  return (
    <div className="status-panel">
      <UtensilsCrossed size={30} />
      <h3>{title}</h3>
      <p>{description}</p>
      {onRetry && (
        <button className="secondary-button" onClick={onRetry}>
          <RefreshCw size={16} /> {actionLabel}
        </button>
      )}
    </div>
  );
}
export function Shimmer({ count = 3 }: { count?: number }) {
  return (
    <div className="shimmer-stack" aria-label="Loading" role="status">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="shimmer" />
      ))}
    </div>
  );
}
export function Footer() {
  return (
    <footer className="disclaimer">
      Pocket Plate · Illustrative prototype · Sample data
      <br />
      Unofficial concept, no actual orders or payments.
    </footer>
  );
}
