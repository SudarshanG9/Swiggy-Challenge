import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Send, ArrowRight, CheckCircle2, Mic } from "lucide-react";
import { Sheet } from "../common/Sheet";
import { useAppStore, selectFoodFeed } from "../../store/index.ts";
import { parse } from "../../lib/constraints/parse.ts";
import { apply } from "../../lib/constraints/apply.ts";
import { type Meal } from "../../lib/fitsFilter.ts";
import { formatINR } from "../../lib/money.ts";
import { FoodPhoto } from "../common/Primitives";
import type { DeliveryRestaurant } from "../../lib/types.ts";
const suggestions = [
  "Veg high-protein dinner under ₹185 all-in",
  "Find options within my budget",
  "Dineout for 4 friends (mixed) under ₹1,500",
];
interface Reply {
  query: string;
  text: string;
  matches?: { r: DeliveryRestaurant; meal: Meal | null }[];
  group?: boolean;
}
export function AssistantSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const nav = useNavigate(),
    [input, setInput] = useState(""),
    [reply, setReply] = useState<Reply | null>(null),
    [busy, setBusy] = useState(false),
    [voiceMessage, setVoiceMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const groupTarget = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const submit = (q: string) => {
    if (!q.trim() || busy) return;
    setInput("");
    setBusy(true);
    setReply({ query: q.trim(), text: "" });
    timer.current = setTimeout(() => {
      setBusy(false);
      try {
        const c = parse(q);
        const current = useAppStore.getState();
        if (c.intent === "DINEOUT_GROUP") {
          const venue = current.venues[0];
          if (!venue) {
            setReply({
              query: q,
              text: "No sample venues are loaded yet. Try again after the feed loads.",
            });
            return;
          }
          current.setTable({
            venueId: venue.id,
            budget: c.budget ?? 150000,
            people: c.people ?? 4,
            diet: c.diet ?? "mixed",
            profile: null,
            lines: [],
          });
          groupTarget.current = venue.id;
          setReply({
            query: q,
            text:
              "Table Budget is ready for " +
              (c.people ?? 4) +
              " people, " +
              (c.diet ?? "mixed") +
              ", under " +
              formatINR(c.budget ?? 150000) +
              ".",
            group: true,
          });
          nav("/dineout/table/" + venue.id + "?sheet=assistant");
        } else if (c.intent === "FOOD_FILTER") {
          const f = apply(c);
          if (f.useBudget && !current.budget.on && f.cap === undefined) {
            setReply({
              query: q,
              text: "Turn on Budget Mode or give me an explicit spending limit to find matching options.",
            });
            return;
          }
          current.setFilters(f);
          const cap = f.cap;
          const feed = selectFoodFeed(current, f);
          const matches = feed.filter(
            (x) => x.meal !== null && (!x.status || x.status.kind === "fits"),
          );
          const diet =
            c.diet === "veg"
              ? "vegetarian "
              : c.diet === "nonveg"
                ? "non-vegetarian "
                : "";
          const basis =
            f.capBasis === "menu"
              ? "before fees"
              : "all-in after estimated taxes & fees";
          setReply({
            query: q,
            text:
              "Found " +
              matches.length +
              " " +
              diet +
              "places" +
              (cap !== undefined
                ? " under " + formatINR(cap) + " " + basis
                : current.budget.on
                  ? " within your remaining budget"
                  : " matching your request") +
              (c.mealTime ? " for " + c.mealTime : "") +
              ".",
            matches: matches.slice(0, 2),
          });
          nav("/food?sheet=assistant");
        } else
          setReply({
            query: q,
            text: "I can filter food by spending cap, cuisine and menu tags, or plan a table for your group. Try a suggestion below.",
          });
      } catch {
        setReply({
          query: q,
          text: "I couldn’t interpret that request. Try a rupee cap or a table budget for 1–8 guests.",
        });
      }
    }, 400);
  };
  function dictate() {
    setVoiceMessage(
      "Dictation is not enabled in this offline demo. You can type your request.",
    );
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      modal={false}
      title="Ask Budget AI"
      description="A local, rule-based assistant with sample menus."
      className="assistant-sheet"
    >
      <div className="assistant-intro">
        <span className="assistant-symbol">
          <Sparkles size={19} />
        </span>
        <p>
          Tell me what you'd like to order or how much your table can spend.
        </p>
      </div>
      {reply && (
        <>
          <div className="chat-user">{reply.query}</div>
          <div className="chat-reply" role="status">
            {busy ? (
              <span className="typing">
                Checking real all-in menus & offers…
              </span>
            ) : (
              reply.text
            )}
          </div>
          {!busy &&
            reply.matches?.map(({ r, meal }) => (
              <button
                className="mini-restaurant"
                key={r.id}
                onClick={() => nav("/food/" + r.id)}
              >
                <FoodPhoto image={r.image} />
                <span>
                  <b>{r.name}</b>
                  <small>{meal?.dishes.map((d) => d.name).join(" + ")}</small>
                  {meal && <strong>{formatINR(meal.total)} all-in</strong>}
                </span>
                <ArrowRight size={16} />
              </button>
            ))}
          {!busy && (reply.matches || reply.group) && (
            <button
              className="secondary-button full"
              onClick={() => {
                if (reply.group && groupTarget.current)
                  nav("/dineout/table/" + groupTarget.current);
                else onClose();
              }}
            >
              <CheckCircle2 size={17} />
              {reply.group ? "Open Table Budget" : "Show in feed"}
            </button>
          )}
        </>
      )}
      <div className="assistant-suggestions">
        {suggestions.map((q) => (
          <button disabled={busy} key={q} onClick={() => submit(q)}>
            {q}
            <ArrowRight size={14} />
          </button>
        ))}
      </div>
      <form
        className="assistant-input"
        onSubmit={(e) => {
          e.preventDefault();
          submit(input);
        }}
      >
        <button
          type="button"
          className="icon-button"
          aria-label="Dictate request"
          onClick={dictate}
        >
          <Mic size={18} />
        </button>
        <input
          aria-label="Budget assistant message"
          placeholder="Ask about a meal or table…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          className="send-button"
          aria-label="Send message"
          type="submit"
          disabled={busy || !input.trim()}
        >
          <Send size={18} />
        </button>
      </form>
      {voiceMessage && (
        <p className="small muted" role="status">
          {voiceMessage}
        </p>
      )}
    </Sheet>
  );
}
