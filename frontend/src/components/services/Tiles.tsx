import { catalog, type Service, type Open } from "../../lib/services";
export function Tiles({
  items,
  open,
  variant = "",
}: {
  items: Service[];
  open: Open;
  variant?: string;
}) {
  return (
    <div className={"tiles " + variant}>
      {items.map((key) => {
        const [label, Icon] = catalog[key];
        return (
          <button type="button" key={key} onClick={() => open(key)}>
            <span>
              <Icon strokeWidth={1.8} />
            </span>
            {label}
          </button>
        );
      })}
    </div>
  );
}
