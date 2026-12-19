import { more, type Open } from "../../lib/services";
import { Tiles } from "./Tiles";
export function DoMore({ open }: { open: Open }) {
  return (
    <section className="service-card">
      <h2>Do More with Paytm</h2>
      <Tiles items={more} open={open} />
    </section>
  );
}
