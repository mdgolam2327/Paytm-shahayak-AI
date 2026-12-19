import { metals, type Open } from "../../lib/services";
import { Tiles } from "./Tiles";
export function GoldSilverGrid({ open }: { open: Open }) {
  return (
    <section className="service-card">
      <h2>Gold &amp; Silver</h2>
      <Tiles items={metals} variant="metal" open={open} />
    </section>
  );
}
