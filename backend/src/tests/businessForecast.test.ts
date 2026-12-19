import { expect, it } from "vitest";
import { businessForecast } from "../rules/businessForecast.js";
const days = Array.from({ length: 8 }, (_, i) => ({
  date: "2026-01-0" + (i + 1),
  revenueInr: i < 4 ? 100 : 120,
  costInr: 90,
}));
it("projects 30 days using the trailing trend", () => {
  const f = businessForecast(days, []);
  expect(
    [f.downside, f.baseline, f.upside].map((s) => s.profitLossInr),
  ).toEqual([900, 1200, 1500]);
  for (const s of [f.baseline, f.upside, f.downside])
    expect(s).toMatchObject({ days: 30, isProjection: true });
});
it("keeps negative projections ordered", () => {
  const f = businessForecast(
    days.map((d) => ({ ...d, costInr: 200 })),
    [],
  );
  expect(f.upside.profitLossInr).toBeLessThan(0);
  expect(f.downside.profitLossInr).toBeLessThan(f.baseline.profitLossInr);
});
it("measures share, growth, stock and demand", () => {
  const p = {
    name: "Tea",
    unitsSold: 16,
    previousUnits: 8,
    revenueInr: 660,
    stock: 2,
  };
  const f = businessForecast(days, [
    p,
    {
      ...p,
      name: "Coffee",
      unitsSold: 2,
      previousUnits: 0,
      revenueInr: 220,
      stock: 0,
    },
  ]);
  expect(f.products[0]).toMatchObject({
    growthPct: 100,
    revenueSharePct: 75,
    stockStatus: "LOW",
    demandTag: "HIGH_DEMAND",
  });
  expect(f.products[1]).toMatchObject({
    growthPct: null,
    stockStatus: "OUT_OF_STOCK",
    demandTag: "RISING",
  });
});
it("rejects gaps and short histories", () => {
  expect(() => businessForecast(days.slice(0, 6), [])).toThrow();
  expect(() =>
    businessForecast(
      days.filter((_, i) => i !== 3),
      [],
    ),
  ).toThrow();
});
