import { TrustedSummaryCard } from "../payment/TrustedSummaryCard";
import { useState, useEffect } from "react";
import { ShieldCheck } from "lucide-react";
import { api } from "../../lib/api";
import { currency, type Payment, type Checkout } from "../../lib/services";
export function Review({
  payment,
  enabled,
  enable,
  finish,
  back,
}: {
  payment: Payment;
  enabled: boolean;
  enable: () => Promise<void>;
  finish: Checkout;
  back: () => void;
}) {
  const [risk, setRisk] = useState<Awaited<ReturnType<typeof api.risk>> | null>(
      null,
    ),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    if (enabled)
      void api
        .risk(
          payment.amount,
          payment.vpa,
          payment.verified,
          payment.locale,
          payment.mismatch,
        )
        .then((r) => {
          if (live) setRisk(r);
        })
        .catch((e) => {
          if (live) setError(e instanceof Error ? e.message : "Check failed");
        });
    return () => {
      live = false;
    };
  }, [enabled, payment, attempt]);
  return (
    <div className="stack">
      <h3>
        {currency(payment.amount)} · {payment.name}
      </h3>
      <p>
        {payment.detail}
        <br />
        {payment.vpa} ·{" "}
        {payment.verified ? "Sample directory match" : "Unverified recipient"}
      </p>
      {!enabled ? (
        <>
          <p>
            Fraud Shield checks the amount and demo UPI ID for risk signals. You
            can revoke access in Privacy.
          </p>
          <button className="cyan-btn" onClick={() => void enable()}>
            Enable Fraud Shield
          </button>
        </>
      ) : error ? (
        <>
          <p role="alert">{error}</p>
          <button
            onClick={() => {
              setError("");
              setAttempt(attempt + 1);
            }}
          >
            Retry check
          </button>
        </>
      ) : risk ? (
        <>
          <div className="notice">
            <ShieldCheck />
            <b>
              {risk.riskLevel} risk · {risk.score}/100
            </b>
            <TrustedSummaryCard
              payment={payment}
              explanation={risk.explanation}
            />
          </div>
          {risk.riskLevel === "HIGH" ? (
            <p role="alert">
              Review the recipient before continuing. This demo stops high-risk
              requests.
            </p>
          ) : (
            <button className="cyan-btn" onClick={() => finish(payment)}>
              Confirm &amp; Proceed to Secure PIN
            </button>
          )}
        </>
      ) : (
        <p role="status">Checking risk…</p>
      )}
      <button type="button" onClick={back}>
        Go back
      </button>
    </div>
  );
}
