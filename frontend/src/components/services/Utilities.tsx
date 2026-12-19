import { useState } from "react";
import { api } from "../../lib/api";
import {
  amount,
  currency,
  emi,
  type Fields,
  type Service,
  type Open,
} from "../../lib/services";
const categories = [
  ["Groceries", 1850],
  ["Travel", 910],
  ["Bills", 740],
  ["Dining", 500],
] as const;
const activity = [
  ["Priya Rao", "Success", 500],
  ["Water bill", "Pending", 210],
  ["Mobile recharge", "Failed", 299],
  ["Electricity bill", "Due this week", 875],
] as const;
const perks = {
  deals: ["Café · 10% off over ₹250", "Groceries · ₹75 off over ₹999"],
  vouchers: ["Books · ₹250", "Dining · ₹500"],
  offers: [
    "Travel · ₹50 cashback over ₹800",
    "Broadband · ₹20 cashback over ₹500",
  ],
};
export function Utilities({
  id,
  seed,
  open,
  saved,
  onSave,
}: {
  id: Service;
  seed: Fields;
  open: Open;
  saved: string[];
  onSave: (name: string) => void;
}) {
  const [raw, setRaw] = useState(""),
    [count, setCount] = useState(2),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  const value = amount(raw);
  if (id === "history")
    return (
      <>
        <button
          className="textlink"
          onClick={() =>
            setStatus(status ? "" : "Demo balance " + currency(14250))
          }
        >
          {status || "Show demo balance"}
        </button>
        {activity.map(([label, state, v]) => (
          <p key={label}>
            {label} · {state} · {currency(v)}
          </p>
        ))}
      </>
    );
  if (id === "spends")
    return (
      <>
        <p>Sample spending · ₹4,000 this month</p>
        {categories.map(([label, v]) => (
          <div className="bar" key={label}>
            {label} · {currency(v)}
            <meter aria-label={label} min={0} max={4000} value={v} />
          </div>
        ))}
      </>
    );
  if (id === "score")
    return (
      <>
        <p>
          Sample score only. This tool does not contact a credit bureau or
          determine eligibility.
        </p>
        <div className="gauge">
          <strong>768</strong>
          <small>out of 900</small>
        </div>
        <button className="textlink" onClick={() => open("credit")}>
          Explore card costs →
        </button>
      </>
    );
  if (id === "pnr")
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setStatus(
            Number(raw.slice(-1)) % 2
              ? "Confirmed · Coach B2 · Seat 24"
              : "Waitlist 6",
          );
        }}
      >
        <label>
          10-digit sample PNR
          <input
            required
            pattern="[0-9]{10}"
            value={raw}
            inputMode="numeric"
            maxLength={10}
            onChange={(e) => {
              setRaw(e.target.value);
              setStatus("");
            }}
          />
        </label>
        <button className="cyan-btn">Check sample status</button>
        {status && (
          <p role="status">
            Demo only · {status}. Verify with IRCTC before travelling.
          </p>
        )}
      </form>
    );
  if (id === "reminder")
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget),
            due = new Date(String(data.get("date")));
          if (!(due.getTime() > Date.now())) {
            setStatus("Choose a future date.");
            return;
          }
          setBusy(true);
          try {
            await api.createReminder({
              title: String(data.get("title")),
              due_at: due.toISOString(),
              category: seed.category ?? "CUSTOM",
              source: seed.title ? "AI_SUGGESTED" : "USER",
            });
            onSave("reminder");
            setStatus("Reminder saved");
          } catch (e) {
            setStatus(e instanceof Error ? e.message : "Please retry.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Reminder title
          <input
            name="title"
            required
            maxLength={100}
            defaultValue={seed.title}
          />
        </label>
        <label>
          Due date and time
          <input
            name="date"
            type="datetime-local"
            required
            defaultValue={
              seed.dueAt
                ? new Date(
                    Date.parse(seed.dueAt) -
                      new Date(seed.dueAt).getTimezoneOffset() * 60000,
                  )
                    .toISOString()
                    .slice(0, 16)
                : ""
            }
          />
        </label>
        <button
          disabled={busy || status === "Reminder saved"}
          className="cyan-btn"
        >
          Save reminder
        </button>
        <p role="status">{status}</p>
      </form>
    );
  if (id === "deals" || id === "offers" || id === "vouchers")
    return (
      <>
        <p>Sample rewards for this session. No cash value.</p>
        {perks[id].map((item) => (
          <button
            className="deal"
            key={item}
            disabled={saved.includes(item)}
            onClick={() => onSave(item)}
          >
            {item}
            <b>
              {saved.includes(item)
                ? "Saved"
                : id === "deals"
                  ? "Claim"
                  : "Save"}
            </b>
          </button>
        ))}
      </>
    );
  if (id === "split" || id === "receive" || id === "lite")
    return (
      <div className="stack">
        <label>
          {id === "lite" ? "Daily spending target" : "Amount"} (₹)
          <input
            inputMode="decimal"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
          />
        </label>
        {id === "split" && (
          <label>
            People including you
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              {Array.from({ length: 19 }, (_, i) => (
                <option key={i}>{i + 2}</option>
              ))}
            </select>
          </label>
        )}
        {value > 0 ? (
          <output>
            {id === "split"
              ? currency(Math.floor(Math.round(value * 100) / count) / 100) +
                " each · " +
                currency((Math.round(value * 100) % count) / 100) +
                " remainder to assign"
              : id === "lite"
                ? "Seven-day budget " +
                  currency(value * 7) +
                  ". Estimate only. No balance is created."
                : "Sample request for " +
                  currency(value) +
                  " to me.demo@ptsbi. Nothing sent."}
          </output>
        ) : (
          <p>Enter a positive amount with up to two decimals.</p>
        )}
      </div>
    );
  return null;
}
const formulas = {
  loan: ["Loan amount", "Annual interest (%)", "Months", 150000, 12, 24],
  fund: [
    "Monthly contribution",
    "Assumed annual growth (%)",
    "Months",
    1000,
    6,
    36,
  ],
  car: ["Insured value", "Illustrative annual rate (%)", "Years", 500000, 2, 1],
  bike: ["Insured value", "Illustrative annual rate (%)", "Years", 75000, 2, 1],
  postpaid: [
    "Statement amount",
    "Payments already made (₹)",
    "",
    5000,
    1500,
    1,
  ],
  stocks: ["Price per share", "Number of shares", "", 250, 10, 1],
  credit: [
    "Monthly eligible spend",
    "Reward rate (%)",
    "Annual fee (₹)",
    5000,
    1,
    500,
  ],
} as const;
export function Calculator({ id }: { id: keyof typeof formulas }) {
  const [a, b, c, x, y, n] = formulas[id];
  const [inputs, setInputs] = useState([String(x), String(y), String(n)]);
  const p = amount(inputs[0]!),
    r = Number(inputs[1]),
    t = Number(inputs[2]);
  const valid =
    !!p &&
    inputs.every((v) => /^\d{1,7}(?:\.\d{1,2})?$/.test(v)) &&
    r >= 0 &&
    (id === "stocks"
      ? Number.isInteger(r) && r > 0
      : id === "postpaid"
        ? r <= p
        : r <= 100) &&
    Number.isInteger(t) &&
    (id === "credit" ? t >= 0 : t >= 1 && t <= 600);
  const result = () => {
    switch (id) {
      case "loan":
        return "Monthly EMI " + currency(emi(p, r, t));
      case "fund":
        return (
          "Projected value " +
          currency(
            r ? (p * Math.expm1(t * Math.log1p(r / 1200))) / (r / 1200) : p * t,
          )
        );
      case "car":
      case "bike":
        return "Estimated premium before taxes " + currency((p * r * t) / 100);
      case "postpaid":
        return "Remaining statement " + currency(p - r);
      case "credit":
        return "Annual rewards after fee " + currency((p * 12 * r) / 100 - t);
      case "stocks":
        return "Purchase value before fees " + currency(p * r);
    }
  };
  return (
    <div className="stack">
      {[a, b, c].map(
        (label, i) =>
          label && (
            <label key={label}>
              {label}
              {i === 0 ? " (₹)" : ""}
              <input
                inputMode="decimal"
                value={inputs[i]}
                onChange={(e) =>
                  setInputs(
                    inputs.map((v, j) => (i === j ? e.target.value : v)),
                  )
                }
              />
            </label>
          ),
      )}
      <output>
        {valid ? result() : "Check the amounts, rate and whole-number term."}
      </output>
      <p>
        Illustration only. No offer, approval or advice.{" "}
        {id === "car" || id === "bike"
          ? "Confirm premium and coverage with a licensed insurance broker."
          : id === "stocks" || id === "fund"
            ? "Returns vary. Check the regulated investment provider’s disclosures."
            : "Confirm terms with the issuing bank or NBFC."}
      </p>
    </div>
  );
}
