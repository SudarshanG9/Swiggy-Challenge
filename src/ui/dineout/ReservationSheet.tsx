import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { connector } from "../../connector/MockConnector.ts";
import type { Slot } from "../../connector/SwiggyConnector.ts";
import { formatINR } from "../../lib/money.ts";
import { useAppStore } from "../../store/index.ts";
import { Sheet } from "../common/Sheet";
import { Shimmer } from "../common/Primitives";

export function ReservationSheet({
  open,
  onClose,
  venueId,
  venueName,
  guests,
  estimate,
  direct = false,
}: {
  open: boolean;
  onClose: () => void;
  venueId: string;
  venueName: string;
  guests: number;
  estimate: number | null;
  direct?: boolean;
}) {
  const s = useAppStore(),
    nav = useNavigate();
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    s.clearError();
    setLoading(true);
    setError("");
    setSlots([]);
    setSlot("");
    void connector
      .get_available_slots({ restaurantId: venueId, date: "demo-day" })
      .then(
        (available) => {
          if (!cancelled) {
            setSlots(available);
            setSlot(
              available.find((x) => x.id === "19:30")?.id ??
                available[0]?.id ??
                "",
            );
            setLoading(false);
          }
        },
        () => {
          if (!cancelled) {
            setError("Could not load sample slots. Please retry.");
            setLoading(false);
          }
        },
      );
    return () => {
      cancelled = true;
    };
  }, [open, venueId, attempt, s.clearError]);
  return (
    <Sheet
      open={open}
      onClose={() => {
        if (!s.pending) onClose();
      }}
      title="Confirm mock reservation"
      description="Select an illustrative slot. No real booking will be made."
    >
      <h3>
        {venueName} · {guests} guests
      </h3>
      <p className="muted">
        {estimate === null
          ? "Table only · no meal or bill committed"
          : "Estimated bill: " + formatINR(estimate)}
      </p>
      {loading ? (
        <Shimmer count={1} />
      ) : error ? (
        <div role="alert" className="warning">
          {error}
          <button
            className="text-button"
            onClick={() => setAttempt((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      ) : slots.length ? (
        <div className="chips" aria-label="Available slots">
          {slots.map((x) => (
            <button
              disabled={!!s.pending}
              key={x.id}
              className={slot === x.id ? "selected" : ""}
              aria-pressed={slot === x.id}
              onClick={() => setSlot(x.id)}
            >
              {x.label}
            </button>
          ))}
        </div>
      ) : (
        <p className="muted">No available sample slots.</p>
      )}
      {s.error && (
        <p className="warning" role="alert">
          {s.error}
        </p>
      )}
      <button
        className="primary-button full"
        disabled={loading || !slot || !!s.pending}
        onClick={async () => {
          if (await s.reserve(slot, direct ? { venueId, guests } : undefined)) {
            onClose();
            nav("/dineout/confirmation");
          }
        }}
      >
        {s.pending ? "Reserving…" : "Confirm reservation (demo)"}
      </button>
    </Sheet>
  );
}
