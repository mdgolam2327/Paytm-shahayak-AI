import { finance, type Open } from "../../lib/services";
import { Tiles } from "./Tiles";
export function FinancialServicesGrid({ open }: { open: Open }) {
  return (
    <section className="service-card">
      <h2>Financial Services</h2>
      <Tiles items={finance} open={open} />
    </section>
  );
}
