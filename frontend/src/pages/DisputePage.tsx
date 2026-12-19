import { useState } from "react";
import { api } from "../lib/api";
import { demo } from "../lib/supabase";
import { amount } from "../lib/services";
import type { Evidence, Issue } from "../lib/contracts";
import type { Receipt } from "./SecurePinPage";
import { DisputeEvidencePack } from "../components/DisputeEvidencePack";
const owners = {
  TRANSFER: "PSP_BANK",
  MERCHANT: "PPSL",
  UNAUTHORIZED: "NCRP_1930",
  ESCALATION: "RB_IOS",
};
export function DisputePage({ receipts }: { receipts: Receipt[] }) {
  const [ref, setRef] = useState(demo ? "612345678901" : ""),
    [value, setValue] = useState(demo ? "850" : ""),
    [issue, setIssue] = useState<Issue>("TRANSFER");
  const [pack, setPack] = useState<Evidence | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <>
      <h1>Disputes</h1>
      <p>
        Prepare an evidence draft. This does not file a complaint or contact
        anyone.
      </p>
      <div className="dispute">
        <section className="panel">
          <h2>Find a transaction</h2>
          {demo && <p>Sample refund · 612345678901 · ₹850</p>}
          <form
            className="stack"
            onChange={() => {
              setPack(null);
              setError("");
            }}
            onSubmit={async (e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              if (!amount(value) || !form.has("consent")) {
                setError("Check the amount and consent.");
                return;
              }
              const receipt = receipts.find((r) => r.reference === ref);
              const refund = String(form.get("refund") ?? "").trim();
              setBusy(true);
              setError("");
              try {
                if (receipt) {
                  if (receipt.amount !== amount(value))
                    throw Error("Amount does not match this receipt.");
                  setPack({
                    id: crypto.randomUUID(),
                    demo: true,
                    owner_entity: owners[issue],
                    status: "DRAFT",
                    shared: false,
                    note: "Local simulation only. Check eligibility independently. No outcome is guaranteed.",
                    evidence_json: {
                      utr_rrn: receipt.reference,
                      amount_inr: receipt.amount,
                      timestamp: receipt.at,
                      status: "SIMULATED_SUCCESS",
                      refund_reference: refund || null,
                      refund_source: refund ? "USER_UNVERIFIED" : "UNAVAILABLE",
                      issue,
                      timeline: [
                        { event: "DEMO_RECEIPT", at: receipt.at },
                        {
                          event: "DRAFT_CREATED",
                          at: new Date().toISOString(),
                        },
                      ],
                    },
                  });
                } else
                  setPack(
                    await api.evidence({
                      utr_rrn: ref,
                      amount_inr: amount(value),
                      consent: true,
                      issue,
                      priorComplaintConfirmed: form.has("prior"),
                      ...(refund ? { refund_reference: refund } : {}),
                    }),
                  );
              } catch (e) {
                setError(e instanceof Error ? e.message : "Try again.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <fieldset disabled={busy} className="stack">
              {!!receipts.length && (
                <label>
                  Session receipts
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const r = receipts.find(
                        (r) => r.reference === e.target.value,
                      );
                      setRef(r?.reference ?? (demo ? "612345678901" : ""));
                      setValue(String(r?.amount ?? (demo ? 850 : "")));
                    }}
                  >
                    <option value="">Enter reference or use sample</option>
                    {receipts.map((r) => (
                      <option key={r.reference} value={r.reference}>
                        {r.name} · ₹{r.amount} · {r.reference.slice(-6)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                UTR / RRN
                <input
                  required
                  minLength={6}
                  maxLength={64}
                  value={ref}
                  onChange={(e) => setRef(e.target.value.trim())}
                />
              </label>
              <label>
                Amount (₹)
                <input
                  required
                  inputMode="decimal"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                />
              </label>
              <label>
                Issue
                <select
                  value={issue}
                  onChange={(e) => setIssue(e.target.value as Issue)}
                >
                  <option value="TRANSFER">Transfer problem</option>
                  <option value="MERCHANT">Merchant acceptance</option>
                  <option value="UNAUTHORIZED">
                    Suspected unauthorized transaction
                  </option>
                  <option value="ESCALATION">Escalation review</option>
                </select>
              </label>
              {issue === "ESCALATION" && (
                <label className="tick">
                  <input required type="checkbox" name="prior" />I previously
                  complained to the responsible entity and will verify
                  escalation eligibility.
                </label>
              )}
              <label>
                Refund reference (optional)
                <input
                  name="refund"
                  pattern={"[a-zA-Z0-9\\-]{4,64}"}
                  placeholder="Marked as unverified"
                />
              </label>
              <label className="tick">
                <input required type="checkbox" name="consent" />I agree to
                match these details and create a stored evidence draft.
              </label>
              {error && <p role="alert">{error}</p>}
              <button className="cyan-btn">
                {busy ? "Matching…" : "Generate evidence pack"}
              </button>
            </fieldset>
          </form>
        </section>
        {pack ? (
          <DisputeEvidencePack key={pack.id} pack={pack} />
        ) : (
          <aside className="panel">
            <h2>Suggested route</h2>
            <h3>{owners[issue]}</h3>
            <p>
              The correct route depends on the transaction, provider and prior
              complaint history. Verify eligibility and deadlines directly with
              the responsible entity.
            </p>
            <p>
              No automatic refund, freeze, FIR or liability decision is
              promised.
            </p>
          </aside>
        )}
      </div>
    </>
  );
}
