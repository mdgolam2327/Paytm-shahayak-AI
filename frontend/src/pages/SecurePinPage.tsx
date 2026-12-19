import { useState } from "react";
import { ShieldCheck, Delete, CheckCircle2 } from "lucide-react";
export type Receipt = {
  reference: string;
  amount: number;
  name: string;
  at: string;
};
type Summary = Pick<Receipt, "amount" | "name">;
export function SecurePinPage({
  payment,
  close,
}: {
  payment: Summary;
  close: (receipt?: Receipt) => void;
}) {
  const [length, setLength] = useState(4),
    [count, setCount] = useState(0),
    [error, setError] = useState(false),
    [receipt, setReceipt] = useState<Receipt | null>(null);
  const display = "₹" + payment.amount.toLocaleString("en-IN");
  function press(n: number) {
    if (count === length) return;
    if (n !== count + 1) {
      setCount(0);
      setError(true);
      return;
    }
    setError(false);
    setCount(count + 1);
  }
  function complete() {
    if (count !== length || receipt) return;
    setCount(0);
    setReceipt({
      ...payment,
      reference:
        "DEMO-" + crypto.randomUUID().replaceAll("-", "").toUpperCase(),
      at: new Date().toISOString(),
    });
  }
  return (
    <main className="lock-screen">
      <section className="panel">
        {receipt ? (
          <>
            <CheckCircle2 size={54} color="#008568" />
            <h1>Demo payment successful</h1>
            <h2>{display}</h2>
            <b>{payment.name}</b>
            <p>{new Date(receipt.at).toLocaleString("en-IN")}</p>
            <div className="notice">
              Mock UTR/RRN
              <br />
              <strong>{receipt.reference}</strong>
            </div>
            <p>No money moved. This receipt is not proof of bank credit.</p>
            <button className="primary w-full" onClick={() => close(receipt)}>
              Return home
            </button>
          </>
        ) : (
          <>
            <div className="isolation">
              <ShieldCheck />
              AI Isolated: Voice &amp; AI cannot view or access this screen.
            </div>
            <h1>Demo UPI PIN</h1>
            <h2>{display}</h2>
            <strong>{payment.name}</strong>
            <div className="tabs">
              {[4, 6].map((n) => (
                <button
                  key={n}
                  aria-pressed={length === n}
                  onClick={() => {
                    setLength(n);
                    setCount(0);
                    setError(false);
                  }}
                >
                  {n} digits
                </button>
              ))}
            </div>
            <p>
              Use only <b>{length === 4 ? "1234" : "123456"}</b>. Never enter a
              real PIN.
            </p>
            <output aria-live="polite">
              {error
                ? "Try the demo sequence again"
                : "● ".repeat(count) + "○ ".repeat(length - count)}
            </output>
            <div className="pad">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <button key={n} onClick={() => press(n)}>
                  {n}
                </button>
              ))}
              <button
                aria-label="Delete digit"
                onClick={() => {
                  setCount(Math.max(0, count - 1));
                  setError(false);
                }}
              >
                <Delete />
              </button>
              <button onClick={() => press(0)}>0</button>
              <button
                aria-label="Finish simulation"
                disabled={count !== length}
                onClick={complete}
              >
                <CheckCircle2 />
              </button>
            </div>
            <button className="textlink" onClick={() => close()}>
              Cancel and return home
            </button>
          </>
        )}
      </section>
    </main>
  );
}
