import { ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { purpose, type Purpose } from "../lib/supabase";
const permissions = {
  voice_assistant: [
    "Voice Assistant",
    "Parse typed or spoken requests. Browser speech services may process audio. Configured AI services may receive masked text.",
  ],
  doc_scan: ["Document Scan", "Extract payment fields from a QR or bill."],
  fraud_shield: ["Fraud Shield", "Check payment details for risk signals."],
  weekly_check: [
    "Weekly Money Check",
    "Summarize spending patterns for the week.",
  ],
};
export function PrivacyConsentPage({
  loading,
  allowed,
  toggle,
}: {
  loading: boolean;
  allowed: Set<Purpose>;
  toggle: (p: Purpose) => Promise<void>;
}) {
  return (
    <section className="panel">
      <ShieldCheck />
      <h1>Privacy controls</h1>
      <p>
        Choose which tools can use your information. You can change these
        settings anytime.
      </p>
      {purpose.options.map((p) => (
        <div className="setting" key={p}>
          <div>
            <b>{permissions[p][0]}</b>
            <p>{permissions[p][1]}</p>
          </div>
          <button
            role="switch"
            aria-label={permissions[p][0]}
            aria-checked={allowed.has(p)}
            disabled={loading}
            onClick={() => toggle(p)}
          >
            <span />
          </button>
        </div>
      ))}
      <Link to="/" className="textlink">
        Return home →
      </Link>
    </section>
  );
}
