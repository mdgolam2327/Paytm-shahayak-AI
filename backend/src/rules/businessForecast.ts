import { z } from "zod";
import { money } from "./feeEngine.js";
const series = z
  .array(
    z.strictObject({ date: z.iso.date(), revenueInr: money, costInr: money }),
  )
  .min(7)
  .max(365);
const units = z.int().min(0).max(1e9);
const products = z
  .array(
    z.strictObject({
      name: z.string().trim().min(1).max(100),
      unitsSold: units,
      previousUnits: units,
      revenueInr: money,
      stock: units,
    }),
  )
  .max(1000);
const round = (v: number) => Math.round(v * 100) / 100;
export function businessForecast(
  history: z.input<typeof series>,
  catalog: z.input<typeof products>,
) {
  const days = series.parse(history);
  const rows = products.parse(catalog);
  const n = days.length;
  days.forEach((day, i) => {
    if (Date.parse(day.date) !== Date.parse(days[0]!.date) + 86400000 * i)
      throw new Error("Expected consecutive daily totals");
  });
  const window = Math.floor(n / 2);
  const mean = (start: number) =>
    days
      .slice(start, start + window)
      .reduce(
        (sum, d) =>
          sum + Math.round(d.revenueInr * 100) - Math.round(d.costInr * 100),
        0,
      ) /
    window /
    100;
  const recent = mean(n - window),
    prior = mean(0);
  const base = 30 * (recent + 0.5 * (recent - prior));
  const spread =
    30 * Math.max(Math.abs(recent) * 0.1, Math.abs(recent - prior) * 0.5);
  const scenario = (v: number) =>
    ({ days: 30, profitLossInr: round(v), isProjection: true }) as const;
  const total = rows.reduce((s, r) => s + Math.round(r.revenueInr * 100), 0);
  return {
    baseline: scenario(base),
    upside: scenario(base + spread),
    downside: scenario(base - spread),
    products: rows.map((r) => {
      const growthPct = r.previousUnits
        ? round((100 * (r.unitsSold - r.previousUnits)) / r.previousUnits)
        : r.unitsSold
          ? null
          : 0;
      const stockStatus =
        r.stock === 0
          ? "OUT_OF_STOCK"
          : r.stock * n <= 7 * r.unitsSold
            ? "LOW"
            : "OK";
      const demandTag =
        r.unitsSold >= 2 * n
          ? "HIGH_DEMAND"
          : growthPct === null || growthPct >= 10
            ? "RISING"
            : !r.unitsSold || growthPct <= -10
              ? "SLOW"
              : "STEADY";
      return {
        ...r,
        revenueSharePct: total
          ? round((100 * Math.round(r.revenueInr * 100)) / total)
          : 0,
        growthPct,
        stockStatus,
        demandTag,
      } as const;
    }),
  };
}
