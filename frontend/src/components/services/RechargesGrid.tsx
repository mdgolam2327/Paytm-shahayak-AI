import { bills, type Open } from "../../lib/services";
import { Tiles } from "./Tiles";
export function RechargesGrid({ open }: { open: Open }) {
  return (
    <section className="service-card">
      <h2>Recharge &amp; Bills</h2>
      <Tiles items={bills} variant="bills" open={open} />
    </section>
  );
}
