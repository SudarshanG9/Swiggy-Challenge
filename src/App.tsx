import { useEffect } from "react";
import {
  HashRouter,
  Routes,
  Route,
  useNavigate,
  useLocation,
  Navigate,
} from "react-router-dom";
import { useAppStore } from "./store/index.ts";
import { AppShell } from "./ui/shell/AppShell";
import Home from "./ui/home/Home";
import FoodFeed from "./ui/food/FoodFeed";
import MenuScreen from "./ui/menu/MenuScreen";
import Checkout, { FoodConfirmation } from "./ui/checkout/Checkout";
import DineoutFeed from "./ui/dineout/DineoutFeed";
import VenueDetails from "./ui/dineout/VenueDetails";
import TableBudget, { TableConfirmation } from "./ui/tablebudget/TableBudget";
import { AssistantSheet } from "./ui/assistant/AssistantSheet";
import { InfoDrawer } from "./ui/common/InfoDrawer";
import { useSheet } from "./ui/common/useSheet";
function RouterApp() {
  const load = useAppStore((s) => s.loadCatalog),
    reset = useAppStore((s) => s.reset),
    navigate = useNavigate(),
    location = useLocation();
  const { sheet, closeSheet } = useSheet();
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.matches("input,textarea,select") || target.isContentEditable)
      )
        return;
      if (
        e.shiftKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        e.key.toLowerCase() === "r"
      ) {
        e.preventDefault();
        reset();
        navigate("/");
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [reset, navigate]);
  useEffect(() => {
    document.querySelector(".screen")?.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <>
      <AppShell>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/food" element={<FoodFeed />} />
          <Route path="/food/confirmation" element={<FoodConfirmation />} />
          <Route path="/food/:restaurantId" element={<MenuScreen />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/dineout" element={<DineoutFeed />} />
          <Route path="/dineout/:venueId" element={<VenueDetails />} />
          <Route path="/dineout/table/:venueId" element={<TableBudget />} />
          <Route path="/dineout/confirmation" element={<TableConfirmation />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
      <AssistantSheet open={sheet === "assistant"} onClose={closeSheet} />
      <InfoDrawer open={sheet === "assumptions"} onClose={closeSheet} />
    </>
  );
}
export default function App() {
  return (
    <HashRouter>
      <RouterApp />
    </HashRouter>
  );
}
