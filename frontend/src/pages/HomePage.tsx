import {
  useState,
  useEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import {
  Search,
  Mic,
  Square,
  AudioLines,
  X,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  speechLanguages,
  type useVoicePayment,
} from "../hooks/useVoicePayment";
import type { Draft } from "../lib/api";
import type { Purpose } from "../lib/supabase";
import {
  catalog,
  ids,
  transfers,
  pills,
  finance,
  allBills,
  metals,
  serviceFor,
  type Fields,
  type Service,
  type Payment,
  type Checkout,
} from "../lib/services";
import { contacts, examples } from "../lib/mockData";
import { Tiles } from "../components/services/Tiles";
import { RechargesGrid } from "../components/services/RechargesGrid";
import { GoldSilverGrid } from "../components/services/GoldSilverGrid";
import { FinancialServicesGrid } from "../components/services/FinancialServicesGrid";
import { FreeTools } from "../components/services/FreeTools";
import { DoMore } from "../components/services/DoMore";
import { WeeklyMoneyCheck } from "../components/services/WeeklyMoneyCheck";
import { TravelWidget } from "../components/services/TravelWidget";
import { PaymentForm } from "../components/services/PaymentForm";
import { Calculator, Utilities } from "../components/services/Utilities";
import { Review } from "../components/services/Review";

function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="sheet-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="sheet-head">
          <h2 id="sheet-title">{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
type Props = {
  voice: ReturnType<typeof useVoicePayment>;
  input: RefObject<HTMLInputElement | null>;
  draft: Draft | null;
  clear: () => void;
  allowed: Set<Purpose>;
  toggle: (p: Purpose) => Promise<void>;
  finish: Checkout;
  loading: boolean;
  problem: string;
};
export function HomePage({
  voice,
  input,
  draft,
  clear,
  allowed,
  toggle,
  finish,
  loading,
  problem,
}: Props) {
  const nav = useNavigate();
  const [query, setQuery] = useState(""),
    [id, setId] = useState<Service | null>(null),
    [payment, setPayment] = useState<Payment | null>(null),
    [seed, setSeed] = useState<Fields>({}),
    [saved, setSaved] = useState<string[]>([]);
  const [trip, setTrip] = useState<{
    tab: "Flights" | "Hotels" | "Bus" | "Trains";
    fields: Fields;
    key: number;
  }>({ tab: "Flights", fields: {}, key: 0 });
  const [origin, setOrigin] = useState<Draft | null>(null);
  const [prompt, setPrompt] = useState(false);
  const enabled = allowed.has("voice_assistant");
  const needle = query.trim().toLowerCase();
  function close() {
    setOrigin(null);
    setId(null);
    setPayment(null);
    setSeed({});
    setPrompt(false);
  }
  function open(key: Service, values: Fields = {}) {
    voice.terminate();
    setQuery("");
    close();
    if (key === "scan") {
      nav("/scan");
      return;
    }
    setSeed(values);
    setId(key);
  }
  function checkout(p: Payment) {
    voice.terminate();
    setPayment(
      origin
        ? {
            ...p,
            locale: origin.detectedLocale,
            match: origin.matchExplanation + " · " + p.name,
          }
        : p,
    );
  }
  function travel(fields: Fields = {}, hotel = false, mode = "Flights") {
    setOrigin(null);
    setQuery("");
    setTrip((t) => ({
      tab: hotel
        ? "Hotels"
        : mode === "Bus" || mode === "Trains"
          ? mode
          : "Flights",
      fields,
      key: t.key + 1,
    }));
    requestAnimationFrame(() =>
      document.getElementById("travel")?.scrollIntoView({ block: "start" }),
    );
  }
  useEffect(() => {
    if (!draft) return;
    const key = serviceFor(draft);
    if (key === "travel")
      travel(
        draft.extractedFields,
        draft.intent === "HOTELS",
        draft.extractedFields.travelMode,
      );
    else open(key, draft.extractedFields);
    setOrigin(draft);
    clear();
  }, [draft]);
  function ask(text: string) {
    setQuery("");
    voice.setText(text);
    if (!enabled) {
      setPrompt(true);
      return;
    }
    void voice.submit(text);
  }
  function menu(key: Service) {
    if (key === "bills") return <Tiles items={allBills} open={open} />;
    if (key === "finance")
      return (
        <Tiles
          items={[...finance.slice(0, 7), "insurance", "score"]}
          open={open}
        />
      );
    if (key === "all")
      return (
        <>
          <Tiles
            items={ids.filter((k) => !["bills", "finance", "all"].includes(k))}
            open={open}
          />
          <button
            className="textlink"
            onClick={() => {
              close();
              travel();
            }}
          >
            Travel &amp; Tickets →
          </button>
        </>
      );
    if (
      key === "loan" ||
      key === "car" ||
      key === "bike" ||
      key === "postpaid" ||
      key === "fund" ||
      key === "credit" ||
      key === "stocks"
    )
      return <Calculator id={key} />;
    if (
      [
        ...allBills,
        ...metals,
        "pay",
        "bank",
        "pocket",
        "roundTool",
        "insurance",
      ].includes(key)
    )
      return <PaymentForm id={key} seed={seed} checkout={checkout} />;
    return (
      <Utilities
        id={key}
        saved={saved}
        onSave={(s) => setSaved((old) => [...old, s])}
        seed={seed}
        open={open}
      />
    );
  }
  return (
    <div className="home">
      <div className="home-top">
        <section className="service-card find">
          <form
            className="search-field"
            onSubmit={(e) => {
              e.preventDefault();
              if (needle) ask(query);
            }}
          >
            <Search size={20} />
            <input
              type="search"
              placeholder="Search for Contacts to pay"
              aria-label="Search for Contacts to pay"
              maxLength={500}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setQuery("");
              }}
            />
            <button
              className="icon"
              aria-label="Ask AI about search"
              disabled={!needle}
            >
              <ArrowRight size={18} />
            </button>
          </form>
          {needle && (
            <div className="matches">
              {contacts
                .filter((c) =>
                  [c.name, c.verifiedName, c.upiId, c.phone].some((s) =>
                    s.toLowerCase().includes(needle),
                  ),
                )
                .map((c) => (
                  <button
                    key={c.upiId}
                    onClick={() => open("pay", { contactName: c.verifiedName })}
                  >
                    {c.verifiedName} · {c.phone}
                    <ChevronRight size={16} />
                  </button>
                ))}
              {ids
                .filter((k) => catalog[k][0].toLowerCase().includes(needle))
                .map((k) => (
                  <button key={k} onClick={() => open(k)}>
                    {catalog[k][0]}
                    <ChevronRight size={16} />
                  </button>
                ))}
              {["Flights", "Hotels", "Travel & Tickets", "Bus", "Trains"]
                .filter((k) => k.toLowerCase().includes(needle))
                .map((k) => (
                  <button key={k} onClick={() => travel({}, k === "Hotels", k)}>
                    {k} →
                  </button>
                ))}
              <button onClick={() => ask(query)}>Ask Rakshak AI →</button>
            </div>
          )}
          <div className="assistant-title">
            <AudioLines size={21} /> Rakshak AI
          </div>
          <label className="flex flex-wrap items-center gap-2 text-sm">
            Voice language
            <select
              className="rounded border border-slate-300 bg-white px-2 py-1"
              value={voice.speechLocale}
              disabled={voice.listening || voice.busy}
              onChange={(e) => voice.setSpeechLocale(e.target.value)}
            >
              {speechLanguages.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <form
            id="voice"
            className="command"
            onSubmit={(e) => {
              e.preventDefault();
              ask(voice.text);
            }}
          >
            <button
              type="button"
              className="icon"
              aria-label={
                voice.listening ? "Stop listening" : "Start listening"
              }
              disabled={voice.busy}
              onClick={() => (enabled ? voice.listen() : setPrompt(true))}
            >
              {voice.busy && voice.question ? <AudioLines size={21}/> : voice.listening ? <Square /> : <Mic size={20} />}
            </button>
            <input
              ref={input}
              aria-label="Payment request"
              value={voice.text}
              readOnly={voice.listening}
              onChange={(e) => voice.setText(e.target.value)}
              placeholder={
                voice.listening ? "Listening…" : "Speak or type a request"
              }
              maxLength={500}
            />
            <button
              className="cyan-btn"
              disabled={voice.busy || voice.listening || !voice.text.trim()}
            >
              Go
            </button>
          </form>
          {voice.busy && <div role="status">{voice.question||"Voice session active · Checking request…"} <button type="button" onClick={voice.terminate}>Cancel</button></div>}
          {voice.listening && (
            <p role="status">
              Say the amount and contact, then pause. Wait for the question before answering.
            </p>
          )}
          <div className="chips">
            {examples.slice(0, 2).map((s) => (
              <button
                key={s}
                disabled={voice.busy || voice.listening}
                onClick={() => ask(s)}
              >
                {s}
              </button>
            ))}
          </div>
          {voice.busy && <p role="status">Checking your request…</p>}
          {voice.error && <p role="alert">{voice.error}</p>}
          {voice.reply && (
            <div
              className="notice"
              role="status"
              lang={voice.reply.detectedLocale}
            >
              {"intent" in voice.reply && <p>{voice.reply.matchExplanation}</p>}
              <strong>{voice.reply.confirmationQuestion}</strong>
              <div className="flex gap-4" lang="en">
                {"intent" in voice.reply && (
                  <button className="textlink" onClick={voice.review}>
                    Review details →
                  </button>
                )}
                <button onClick={voice.terminate}>Clear</button>
              </div>
            </div>
          )}
        </section>
        <section className="service-card transfer">
          <h1>UPI Money Transfer</h1>
          <Tiles items={transfers} variant="money" open={open} />
          <Tiles items={pills} variant="pills" open={open} />
        </section>
      </div>
      <RechargesGrid open={open} />
      <div className="home-middle">
        <TravelWidget
          key={trip.key}
          fields={trip.fields}
          initial={trip.tab}
          checkout={checkout}
        />
        <div className="side">
          <GoldSilverGrid open={open} />
          <FinancialServicesGrid open={open} />
        </div>
      </div>
      <FreeTools open={open} />
      <DoMore open={open} />
      <WeeklyMoneyCheck
        enabled={allowed.has("weekly_check")}
        refresh={saved.length}
      />
      {prompt && (
        <Sheet title="Enable Voice Assistant?" close={close}>
          <p>
            Allow Rakshak to process typed and spoken commands. Your browser may
            process audio remotely. Configured providers may receive masked
            text. Revoke access in Privacy.
          </p>
          {problem && <p role="alert">{problem}</p>}
          <button
            className="cyan-btn"
            disabled={loading}
            onClick={async () => {
              await toggle("voice_assistant");
              setPrompt(false);
              input.current?.focus();
            }}
          >
            Enable Voice Assistant
          </button>
          <button className="textlink" onClick={close}>
            Not now
          </button>
        </Sheet>
      )}
      {(id || payment) && (
        <Sheet
          key={payment ? "review" : id}
          title={payment ? "Review payment" : id ? catalog[id][0] : ""}
          close={close}
        >
          {problem && <p role="alert">{problem}</p>}
          {payment ? (
            <Review
              payment={payment}
              enabled={allowed.has("fraud_shield")}
              enable={() => toggle("fraud_shield")}
              finish={finish}
              back={() => setPayment(null)}
            />
          ) : (
            id && menu(id)
          )}
        </Sheet>
      )}
    </div>
  );
}
