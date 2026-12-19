import type { Weekly } from "../../lib/contracts";
import { currency } from "../../lib/services";
export function NetAcceptanceCards({ data }: { data: Weekly }) {
  const cards = [
    ["GMV", data.gmv, "Captured sales"],
    [
      "Eligible fees",
      data.eligibleFees,
      data.mdrMode === "DEFERRED" ? "MDR deferred" : "Active simulation only",
    ],
    ["Failed / pending", data.failedPending, "Excluded from captured sales"],
    ["Refund / dispute leakage", data.refundDisputeLeakage, "Deducted once"],
    [
      "Estimated net contribution",
      data.estimatedNetContribution,
      "After costs, fees and leakage",
    ],
  ] as const;
  return (
    <div className="metrics">
      {cards.map(([name, value, note]) => (
        <article key={name} className="panel">
          <b>{name}</b>
          <strong>{currency(value)}</strong>
          <small>{note}</small>
        </article>
      ))}
    </div>
  );
}
