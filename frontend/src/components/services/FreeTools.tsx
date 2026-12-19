import { tools, type Open } from "../../lib/services";
import { Tiles } from "./Tiles";
export function FreeTools({ open }: { open: Open }) {
  return (
    <section className="service-card">
      <h2>Free Tools</h2>
      <Tiles items={tools} variant="free" open={open} />
    </section>
  );
}
