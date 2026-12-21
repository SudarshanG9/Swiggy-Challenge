import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  House,
  Utensils,
  ShoppingBasket,
  CalendarDays,
  ReceiptText,
  MapPin,
  ChevronDown,
  Info,
  UserRound,
  Sparkles,
  Wallet,
  ShoppingBag,
} from "lucide-react";
import { useAppStore, selectBudget, selectCart } from "../../store/index.ts";
import { approximateINR, formatINR } from "../../lib/money.ts";
import { CONFIG } from "../../data/config.ts";
import { useSheet } from "../common/useSheet";
import { Footer } from "../common/Primitives";
export function AppShell({ children }: { children: ReactNode }) {
  const s = useAppStore(),
    summary = selectBudget(s),
    cart = selectCart(s),
    nav = useNavigate(),
    location = useLocation(),
    { openSheet, sheet } = useSheet();
  const [toast, setToast] = useState("");
  const dine = location.pathname.startsWith("/dineout");
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);
  const toggle = () => {
    if (s.budget.on) s.setBudgetOn(false);
    else if (!s.budget.configured) openSheet("spend");
    else s.setBudgetOn(true);
  };
  return (
    <div className={"phone-frame " + (dine ? "dine-theme" : "")}>
      <header className="topbar">
        <div className="topline">
          <div className="location">
            <MapPin size={18} />
            <div>
              <b>Home</b>
              <small>
                {CONFIG.mock.location.split(" · ")[1]}, Bengaluru{" "}
                <ChevronDown size={11} />
              </small>
            </div>
          </div>{" "}
          <div className="header-tools">
            <button
              className="icon-button"
              onClick={() => openSheet("assumptions")}
              aria-label="Assumptions and settings"
            >
              <Info size={19} />
            </button>
            <button
              className="icon-button avatar"
              onClick={() => setToast("Demo profile · no account required")}
              aria-label="Profile"
            >
              <UserRound size={19} />
            </button>
          </div>
        </div>
        <div className="location-budget">
          <div className="brand">
            <span className="brand-mark">
              <Utensils size={15} />
            </span>
            <span>
              Pocket<span className="brand-accent">Plate</span>
            </span>
          </div>{" "}
          <div className="header-budget">
            {s.budget.on && (
              <button
                className="wallet-pill"
                onClick={() => openSheet("spend")}
              >
                {approximateINR(summary.remaining)} left
              </button>
            )}
            <button
              className={"budget-toggle " + (s.budget.on ? "enabled" : "")}
              role="switch"
              aria-checked={s.budget.on}
              aria-label="Budget Mode"
              onClick={toggle}
            >
              <Wallet size={17} />
              <span>Budget</span>
              <span className="switch-track">
                <i />
              </span>
            </button>
          </div>
        </div>
      </header>
      <main className="screen" id="main-content" key={location.pathname}>
        {children}
        <Footer />
      </main>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {!sheet &&
        s.budget.on &&
        !location.pathname.includes("/checkout") &&
        !location.pathname.includes("/confirmation") && (
          <button
            className="floating-assistant"
            onClick={() => openSheet("assistant")}
          >
            <Sparkles size={17} /> Ask Budget AI
          </button>
        )}
      {cart &&
        cart.lines.length > 0 &&
        !location.pathname.includes("/checkout") &&
        !location.pathname.includes("/confirmation") &&
        !dine && (
          <button className="sticky-cart" onClick={() => nav("/checkout")}>
            <ShoppingBag size={18} />
            <span>
              {cart.lines.reduce((n, l) => n + l.qty, 0)} items ·{" "}
              {formatINR(s.budget.on ? cart.bill.total : cart.bill.itemTotal)}
              {s.budget.on ? " all-in" : ""}
            </span>
            <b>View cart →</b>
          </button>
        )}
      <nav className="bottom-nav" aria-label="Main navigation">
        <NavLink end to="/">
          <House size={21} />
          <span>Home</span>
        </NavLink>
        <NavLink to="/food">
          <Utensils size={21} />
          <span>Food</span>
        </NavLink>
        <button onClick={() => setToast("Outside demo scope")}>
          <ShoppingBasket size={21} />
          <span>Groceries</span>
        </button>
        <NavLink to="/dineout">
          <CalendarDays size={21} />
          <span>Dineout</span>
        </NavLink>
        <button onClick={() => setToast("Outside demo scope")}>
          <ReceiptText size={21} />
          <span>Reorder</span>
        </button>
      </nav>
    </div>
  );
}
