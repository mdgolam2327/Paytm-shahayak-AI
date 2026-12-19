import { useState } from "react";
import type { Evidence } from "../lib/contracts";
import { currency } from "../lib/services";
export function DisputeEvidencePack({ pack }: { pack: Evidence }) {
  const [confirmed, setConfirmed] = useState(false),
    [message, setMessage] = useState("");
  const e = pack.evidence_json;
  const payload = JSON.stringify(
    { owner_entity: pack.owner_entity, evidence: e, demo: pack.demo },
    null,
    2,
  );
  function download() {
    const url = URL.createObjectURL(
      new Blob([payload], { type: "application/json" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "Rakshak-evidence.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Export requested. No complaint was submitted.");
  }
  async function share() {
    if (!confirmed) return;
    try {
      await navigator.share({ title: "Transaction evidence", text: payload });
      setMessage("Share sheet closed. Confirm delivery separately.");
    } catch {
      setMessage("Sharing cancelled or unavailable. You can export a copy.");
    }
  }
  return (
    <section className="panel stack">
      <h2>{pack.demo ? "Demo evidence" : "Evidence"} · Draft</h2>
      <div className="facts">
        {Object.entries({
          "Suggested route": pack.owner_entity,
          "UTR / RRN": e.utr_rrn,
          Amount: currency(e.amount_inr),
          Status: e.status,
          "Refund reference": e.refund_reference ?? "Unavailable",
          "Reference source": e.refund_source,
        }).map(([k, v]) => (
          <div key={k}>
            {k}
            <b>{v}</b>
          </div>
        ))}
      </div>
      <h3>Timeline</h3>
      {e.timeline.map((x) => (
        <div key={x.event}>
          {x.event.replaceAll("_", " ")}
          <small>{new Date(x.at).toLocaleString("en-IN")}</small>
        </div>
      ))}
      <p>{pack.note}</p>
      <label className="tick">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(ev) => setConfirmed(ev.target.checked)}
        />
        I reviewed these fields and want to share or export this draft.
      </label>
      {typeof navigator.share === "function" && (
        <button className="cyan-btn" disabled={!confirmed} onClick={share}>
          Choose recipient and share
        </button>
      )}
      <button disabled={!confirmed} className="textlink" onClick={download}>
        Export evidence JSON
      </button>
      <small role="status">{message}</small>
    </section>
  );
}
