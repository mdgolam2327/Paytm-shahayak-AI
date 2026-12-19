import { useState } from "react";
import { amount, type Checkout } from "../../lib/services";
import { contacts } from "../../lib/mockData";
import type { ScanData } from "../../lib/contracts";
export function DocScanConfirmCard({
  data,
  yes,
  no,
}: {
  data: ScanData;
  yes: Checkout;
  no: () => void;
}) {
  const [raw, setRaw] = useState(
    data.amount === null ? "" : String(data.amount),
  );
  const target =
    data.upiId ??
    (data.accountNumber && data.ifsc
      ? "Account ending " + data.accountNumber.slice(-4)
      : "");
  const contact = contacts.find((c) => c.upiId === data.upiId);
  return (
    <section className="stack">
      <h2>Check payment details</h2>
      <div className={data.tamperWarning ? "warning" : "isolation"}>
        {data.tamperWarning
          ? "Warning · Conflicting or unsafe details. Use a different source."
          : "No conflict detected · Verify independently"}
      </div>
      <div className="facts">
        {Object.entries({
          "UPI ID": data.upiId,
          Account: data.accountNumber,
          IFSC: data.ifsc,
          Recipient: contact?.verifiedName ?? "Unverified",
        }).map(([k, v]) => (
          <div key={k}>
            {k}
            <b>{v ?? "—"}</b>
          </div>
        ))}
      </div>
      <label>
        Amount (₹)
        <input
          type="text"
          value={raw}
          inputMode="decimal"
          maxLength={10}
          readOnly={data.amount !== null}
          onChange={(e) => setRaw(e.target.value)}
        />
      </label>
      <b>Are these details correct?</b>
      <button
        className="cyan-btn"
        disabled={!amount(raw) || !target || data.tamperWarning}
        onClick={() =>
          yes({
            amount: amount(raw),
            name: contact?.verifiedName ?? target,
            vpa: data.upiId ?? "account.demo@ptsbi",
            verified: !!contact,
            detail: data.upiId
              ? "Scanned payment details"
              : "Demo bank transfer · " + target + " · " + data.ifsc,
          })
        }
      >
        Yes, check risk
      </button>
      <button onClick={no}>No, discard</button>
    </section>
  );
}
