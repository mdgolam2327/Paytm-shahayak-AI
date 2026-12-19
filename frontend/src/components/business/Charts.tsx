import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  Area,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
import type { Report } from "../../lib/contracts";
import { currency } from "../../lib/services";
export function projection(r: Report) {
  const rows = r.daily.slice(-30);
  let total = 0;
  const past = rows.map((row) => ({
    date: row.date.slice(5),
    actual: Math.round((total += row.netProfitInr) * 100) / 100,
  }));
  const { upside, downside, baseline } = r.forecast;
  const day = Date.parse(rows.at(-1)!.date);
  const at = (n: number) => ({
    best: Math.round(total + (upside.profitLossInr * n) / 30),
    expected: Math.round(total + (baseline.profitLossInr * n) / 30),
    risk: Math.round(total + (downside.profitLossInr * n) / 30),
  });
  return [
    ...past.slice(0, -1),
    { ...past.at(-1), ...at(0) },
    ...Array.from({ length: 30 }, (_, i) => {
      const point = at(i + 1);
      return {
        ...point,
        date: new Date(day + (i + 1) * 86400000).toISOString().slice(5, 10),
        band: [point.risk, point.best],
      };
    }),
  ];
}
export function Charts({ r }: { r: Report }) {
  return (
    <div className="charts">
      <section>
        <h3>Past performance trend</h3>
        <small>{r.days} days · INR · Costs include fees and leakage</small>
        <ResponsiveContainer width="100%" height={255} minWidth={0}>
          <ComposedChart data={r.daily}>
            <CartesianGrid vertical={false} stroke="#edf2f9" />
            <XAxis
              dataKey="date"
              tickFormatter={(s) => String(s).slice(5)}
              minTickGap={28}
            />
            <YAxis width={42} />
            <Tooltip />
            <Legend />
            <Area
              dataKey="revenueInr"
              name="GMV"
              stroke="#0076ad"
              fill="#d7f6ff"
            />
            <Line dataKey="costInr" name="Costs" stroke="#ba542c" dot={false} />
            <Line
              dataKey="netProfitInr"
              name="Net profit"
              stroke="#007765"
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </section>
      <section>
        <h3>Profit / loss projection</h3>
        <small>
          Cumulative INR · Next 30 days projected{" "}
          {currency(r.forecast.baseline.profitLossInr)} in addition to history
        </small>
        <ResponsiveContainer width="100%" height={255} minWidth={0}>
          <ComposedChart data={projection(r)}>
            <CartesianGrid vertical={false} stroke="#edf2f9" />
            <XAxis dataKey="date" minTickGap={28} />
            <YAxis width={52} />
            <Tooltip />
            <Legend />
            <Line dataKey="actual" name="Actual" stroke="#002e6e" dot={false} />
            <Area
              dataKey="band"
              name="Range"
              legendType="none"
              stroke="none"
              fill="#bbeafa"
            />
            {(["best", "expected", "risk"] as const).map((k, i) => (
              <Line
                key={k}
                dataKey={k}
                name={k}
                stroke={["#00856c", "#0073bb", "#bc5b32"][i]!}
                dot={false}
                strokeDasharray="5 4"
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </section>
      <section>
        <h3>Product sales &amp; demand</h3>
        <ResponsiveContainer width="100%" height={190} minWidth={0}>
          <BarChart data={r.products} layout="vertical">
            <XAxis type="number" />
            <YAxis type="category" dataKey="name" width={62} />
            <Tooltip />
            <Bar
              dataKey="unitsSold"
              name="Units sold"
              fill="#009bc9"
              radius={[0, 6, 6, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
        {r.products.map((p) => (
          <div className="product" key={p.name}>
            <div>
              <b>{p.name}</b>
              <small>
                {p.unitsSold} sold · {p.revenueSharePct}% share ·{" "}
                {p.growthPct === null ? "New" : p.growthPct + "% growth"} ·{" "}
                {p.stock} left ({p.stockStatus})
              </small>
            </div>
            <span>{p.demandTag}</span>
          </div>
        ))}
      </section>
    </div>
  );
}
