import { ContactDisambiguator } from "../payment/ContactDisambiguator";
import { useState } from "react";
import { contacts } from "../../lib/mockData";
import {
  amount,
  catalog,
  currency,
  roundUp,
  metals,
  type Service,
  type Fields,
  type Checkout,
} from "../../lib/services";
const references: Partial<Record<Service, [string, string, string]>> = {
  mobile: ["Mobile number", "[6-9][0-9]{9}", "10 digits starting with 6–9"],
  card: ["Last four digits only", "[0-9]{4}", "4 digits"],
  electric: ["Consumer ID", "[A-Za-z0-9]{5,20}", "5–20 letters or digits"],
  fastag: [
    "Vehicle number",
    "[A-Za-z]{2}[0-9]{2}[A-Za-z]{1,3}[0-9]{4}",
    "Example KA01AB1234",
  ],
  loanEmi: ["Loan reference", "[A-Za-z0-9]{5,20}", "5–20 letters or digits"],
  dth: ["Subscriber ID", "[0-9]{6,14}", "6–14 digits"],
  broadband: ["Connection ID", "[A-Za-z0-9]{5,20}", "5–20 letters or digits"],
  gas: ["Customer ID", "[0-9]{5,15}", "5–15 digits"],
  water: ["Consumer ID", "[A-Za-z0-9]{5,20}", "5–20 letters or digits"],
  insurance: [
    "Policy reference",
    "[A-Za-z0-9]{5,20}",
    "5–20 letters or digits",
  ],
};
export function PaymentForm({
  id,
  seed,
  checkout,
}: {
  id: Service;
  seed: Fields;
  checkout: Checkout;
}) {
  const [raw, setRaw] = useState(String(seed.amount ?? "")),
    [who, setWho] = useState(""),
    [error, setError] = useState("");
  const ref = references[id],
    metal = metals.includes(id) || id === "roundTool",
    round = id === "round" || id === "roundTool",
    daily = id === "dailyGold" || id === "dailySilver",
    rate = id === "dailySilver" ? 95 : 7500;
  const value = amount(raw),
    due = round ? roundUp(value) : value;
  const recipient = ["pay", "pocket"].includes(id);
  const contact = contacts.find((c) => c.upiId === who);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        if (!due) {
          setError(
            round && value
              ? "This spend is already a multiple of ₹10."
              : "Use a positive amount up to ₹10,00,000 with at most two decimals.",
          );
          return;
        }
        const reference = String(data.get("ref") ?? "");
        const vpa = recipient
          ? who
          : id === "bank"
            ? String(data.get("vpa")).trim()
            : id.toLowerCase() + ".demo@ptsbi";
        if (!/^[a-z0-9][a-z0-9._-]{1,63}@[a-z][a-z0-9]{1,31}$/i.test(vpa)) {
          setError("Check the UPI ID.");
          return;
        }
        const detail = [
          catalog[id][0],
          contact?.verifiedName,
          data.get("operator"),
          data.get("circle"),
          reference ? "•••• " + reference.slice(-4) : "",
          data.get("account"),
          metal ? (due / rate).toFixed(5) + " g at demo rate" : "",
          daily ? "One simulated contribution only" : "",
        ]
          .filter(Boolean)
          .join(" · ");
        checkout({
          name:
            contact?.verifiedName ??
            (recipient || id === "bank" ? vpa : catalog[id][0]),
          amount: due,
          vpa,
          verified: recipient ? !!contact : id !== "bank",
          detail,
        });
      }}
    >
      {recipient && (
        <>
          <ContactDisambiguator
            name={seed.contactName ?? ""}
            selected={who}
            choose={setWho}
          />
          <label>
            UPI ID
            <input
              required
              value={who}
              onChange={(e) => setWho(e.target.value)}
              placeholder="name@bank"
            />
          </label>
        </>
      )}
      {id === "bank" && (
        <>
          <label>
            Destination
            <select name="account">
              <option>My other account</option>
              <option>Another bank account</option>
            </select>
          </label>
          <label>
            Bank-linked UPI ID
            <input name="vpa" required placeholder="name@bank" />
          </label>
        </>
      )}
      {ref && (
        <label>
          {ref[0]}
          <input
            name="ref"
            required
            pattern={ref[1]}
            title={ref[2]}
            placeholder={ref[2]}
            maxLength={id === "card" ? 4 : 20}
            defaultValue={
              seed.cardLast4 ?? seed.mobile ?? seed.consumerId ?? ""
            }
          />
        </label>
      )}
      {id === "mobile" && (
        <>
          <label>
            Operator
            <select
              required
              name="operator"
              defaultValue={seed.operator?.toLowerCase() ?? ""}
            >
              <option value="">Select operator</option>
              {["Airtel", "Jio", "Vi", "BSNL"].map((n) => (
                <option value={n.toLowerCase()} key={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Circle
            <input
              required
              name="circle"
              defaultValue={seed.circle}
              placeholder="Karnataka"
              pattern="[A-Za-z][A-Za-z ]{1,39}"
            />
          </label>
        </>
      )}
      {ref && id !== "mobile" && id !== "card" && (
        <label>
          Provider
          <input
            name="operator"
            required
            defaultValue={seed.biller ?? "Demo " + catalog[id][0]}
            maxLength={60}
            pattern=".*[A-Za-z].*"
          />
        </label>
      )}
      {metal && (
        <p>
          Demo rate {currency(rate)}/g ·{" "}
          {id === "dailySilver" ? "Silver" : "Gold"}. Illustrative only. No
          metal purchase or recurring mandate.
        </p>
      )}
      <label>
        {round
          ? "Spend to round up to the next ₹10"
          : daily
            ? "Daily amount (₹)"
            : "Amount (₹)"}
        <input
          required
          inputMode="decimal"
          placeholder="0.00"
          value={raw}
          maxLength={10}
          onChange={(e) => {
            setRaw(e.target.value);
            setError("");
          }}
        />
      </label>
      {metal && (
        <output>
          {currency(due)} ≈ {(due / rate).toFixed(5)} g
          {daily ? " · 30 days at this amount " + currency(due * 30) : ""}
        </output>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="cyan-btn">Check risk</button>
    </form>
  );
}
