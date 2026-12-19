import { useState } from "react";
import { Plane, Bus, TrainFront, Hotel, ArrowRightLeft } from "lucide-react";
import {
  currency,
  dateAfter,
  type Fields,
  type Checkout,
} from "../../lib/services";
const routes = {
  Flights: {
    icon: Plane,
    classes: ["Economy", "Premium economy", "Business"],
    results: ["Indigo Sky · 06:35", "Coastal Air · 13:10", "Bluebird · 19:20"],
    base: 3290,
  },
  Bus: {
    icon: Bus,
    classes: ["AC seater", "Sleeper"],
    results: [
      "City Express · 08:15",
      "Night Rider · 21:30",
      "Intercity · 22:00",
    ],
    base: 675,
  },
  Trains: {
    icon: TrainFront,
    classes: ["Sleeper", "3A", "2A"],
    results: [
      "Intercity Express · 07:15",
      "Superfast · 15:20",
      "Night Express · 22:40",
    ],
    base: 450,
  },
  Hotels: {
    icon: Hotel,
    classes: ["Standard", "Deluxe", "Suite"],
    results: [
      "Lakeview Inn · 3★",
      "Central Suites · 4★",
      "The Garden House · 4★",
    ],
    base: 1899,
  },
};
type Tab = keyof typeof routes;
type Result = { name: string; detail: string; price: number };
export function TravelWidget({
  checkout,
  fields = {},
  initial = "Flights",
}: {
  checkout: Checkout;
  fields?: Fields;
  initial?: Tab;
}) {
  const [tab, setTab] = useState<Tab>(initial),
    [from, setFrom] = useState(fields.from ?? ""),
    [to, setTo] = useState(fields.to ?? ""),
    [round, setRound] = useState(!!fields.returnDate),
    [depart, setDepart] = useState(fields.depart ?? dateAfter(1)),
    [back, setBack] = useState(fields.returnDate ?? dateAfter(3));
  const [results, setResults] = useState<Result[]>([]),
    [error, setError] = useState("");
  const flights = tab === "Flights",
    hotel = tab === "Hotels",
    returns = hotel || (flights && round);
  function reset() {
    setResults([]);
    setError("");
  }
  return (
    <section className="service-card travel" id="travel">
      <h2>Travel &amp; Tickets</h2>
      <div className="travel-tabs">
        {(Object.keys(routes) as Tab[]).map((k) => {
          const Icon = routes[k].icon;
          return (
            <button
              key={k}
              aria-pressed={tab === k}
              onClick={() => {
                reset();
                setTab(k);
              }}
            >
              <Icon size={19} />
              {k}
            </button>
          );
        })}
      </div>
      <form
        key={tab}
        onChange={reset}
        onSubmit={(e) => {
          e.preventDefault();
          if (
            !to.trim() ||
            (!hotel &&
              (!from.trim() ||
                from.trim().toLowerCase() === to.trim().toLowerCase()))
          ) {
            setError("Choose a destination and a different departure city.");
            return;
          }
          if (
            depart < dateAfter() ||
            (returns && (back < depart || (hotel && back === depart)))
          ) {
            setError("Check your travel dates.");
            return;
          }
          const data = new FormData(e.currentTarget);
          const people = Number(data.get("people")),
            tier = Number(data.get("class")),
            fare = String(data.get("fare") ?? "Regular");
          const count = hotel
            ? ((Date.parse(back) - Date.parse(depart)) / 86400000) *
              Math.ceil(people / 2)
            : people * (returns ? 2 : 1);
          const summary =
            (hotel ? to : from + " → " + to) +
            " · " +
            depart +
            (returns ? " to " + back : "") +
            " · " +
            people +
            (hotel ? " guest(s)" : " passenger(s)") +
            " · " +
            routes[tab].classes[tier] +
            (flights ? " · " + fare : "");
          setResults(
            routes[tab].results.map((name, i) => ({
              name,
              detail: summary,
              price: Math.round(
                (routes[tab].base + 125 * i) *
                  count *
                  (1 + 0.35 * tier) *
                  (fare === "Regular" ? 1 : 0.95),
              ),
            })),
          );
        }}
      >
        {flights && (
          <div className="fare-row">
            {["One Way", "Round Trip"].map((label, i) => (
              <label key={label}>
                <input
                  type="radio"
                  name="trip"
                  checked={round === !!i}
                  onChange={() => setRound(!!i)}
                />
                {label}
              </label>
            ))}
          </div>
        )}
        <div className="route-fields">
          {!hotel && (
            <>
              <label>
                From
                <input
                  required
                  maxLength={50}
                  value={from}
                  placeholder="Bengaluru"
                  onChange={(e) => setFrom(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="icon"
                aria-label="Swap cities"
                onClick={() => {
                  setTo(from);
                  setFrom(to);
                  reset();
                }}
              >
                <ArrowRightLeft size={19} />
              </button>
            </>
          )}
          <label>
            {hotel ? "City" : "To"}
            <input
              required
              maxLength={50}
              value={to}
              placeholder="Mumbai"
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
        </div>
        <div className="journey">
          <label>
            {hotel ? "Check-in" : "Depart"}
            <input
              type="date"
              min={dateAfter()}
              required
              value={depart}
              onChange={(e) => setDepart(e.target.value)}
            />
          </label>
          {returns && (
            <label>
              {hotel ? "Check-out" : "Return"}
              <input
                type="date"
                required
                min={depart}
                value={back}
                onChange={(e) => setBack(e.target.value)}
              />
            </label>
          )}
          <label>
            {hotel ? "Guests" : "Passengers"}
            <select name="people">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            {hotel ? "Room type" : "Class"}
            <select name="class">
              {routes[tab].classes.map((c, i) => (
                <option key={c} value={i}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>
        {flights && (
          <label>
            Special Fares
            <select name="fare">
              {["Regular", "Student", "Armed Forces", "Senior Citizen"].map(
                (c) => (
                  <option key={c}>{c}</option>
                ),
              )}
            </select>
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="cyan-btn">
          Search {tab === "Bus" ? "Buses" : tab}
        </button>
      </form>
      {!!results.length && (
        <div className="results">
          <p>Demo availability · No reservation will be made.</p>
          {results.map((r) => (
            <button
              key={r.name}
              onClick={() =>
                checkout({
                  amount: r.price,
                  name: r.name,
                  detail: r.detail,
                  vpa: "travel.demo@ptaxis",
                  verified: true,
                })
              }
            >
              <span>
                {r.name}
                <small>{r.detail}</small>
              </span>
              <b>{currency(r.price)} →</b>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
