import { contacts } from "../../lib/mockData";
export function ContactDisambiguator({
  name,
  selected,
  choose,
}: {
  name: string;
  selected: string;
  choose: (id: string) => void;
}) {
  const aliases: Record<string, string> = {
    रामु: "ramu",
    रामू: "ramu",
    राम: "ramu",
    রামু: "ramu",
    রাম: "ramu",
    ರಾಮು: "ramu",
    ರಾಮ: "ramu",
    प्रिया: "priya",
    প্রিয়া: "priya",
    প্রিয়া: "priya",
    ಪ್ರಿಯಾ: "priya",
    अमन: "aman",
    আমন: "aman",
    ಅಮನ್: "aman",
  };
  const query = aliases[name] ?? name.toLowerCase();
  const list = contacts.filter((c) =>
    c.verifiedName.toLowerCase().includes(query),
  );
  return (
    <>
      <b>
        {list.length > 1
          ? "Choose the intended recipient"
          : list.length
            ? "Confirm the recipient"
            : "No matching sample contact. Check the UPI ID yourself."}
      </b>
      <div className="choices">
        {list.map((c) => (
          <button
            type="button"
            key={c.upiId}
            aria-pressed={selected === c.upiId}
            onClick={() => choose(c.upiId)}
          >
            {c.name} · {c.phone}
            <small>Bank name (demo) · {c.verifiedName}</small>
            <small>{c.upiId}</small>
          </button>
        ))}
      </div>
    </>
  );
}
