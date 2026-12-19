import { z } from "zod";
import type { KeyManager } from "../ai/keyManager.js";
import { copy, language, mask, unsafe } from "../ai/language.js";
import { analystPrompt } from "../ai/prompts/index.js";
import { merchantFee } from "../rules/feeEngine.js";
import { businessForecast } from "../rules/businessForecast.js";
import type { env } from "../config/env.js";
const round = (x: number) => Math.round(x * 100) / 100;
const catalog = [
  { name: "Tea", price: 40, stock: 23 },
  { name: "Coffee", price: 100, stock: 200 },
  { name: "Biscuits", price: 20, stock: 4 },
  { name: "Gift box", price: 2500, stock: 10 },
];
function units(day: number) {
  return [
    24 + (day % 7),
    8 + (day % 5),
    day % 4 === 0 ? 1 : 0,
    day % 3 === 0 ? 1 : 0,
  ];
}
export function report(days: number, config: typeof env, now = Date.now()) {
  const end = Math.floor((now + 19800000) / 86400000);
  const daily = Array.from({ length: days }, (_, i) => {
    const day = end - days + i + 1,
      date = new Date(day * 86400000).toISOString().slice(0, 10);
    const counts = units(day);
    const revenueInr = catalog.reduce(
      (sum, p, j) => sum + p.price * counts[j]!,
      0,
    );
    const feesInr = round(
      catalog.reduce(
        (sum, p, j) =>
          sum +
          merchantFee({ kind: "P2M", amountInr: p.price, date }, config) *
            counts[j]!,
        0,
      ),
    );
    const operatingCostInr = round(revenueInr * 0.63 + 180);
    const leakageInr = day % 5 === 0 ? 100 : 0;
    const costInr = round(feesInr + operatingCostInr + leakageInr);
    return {
      date,
      revenueInr,
      feesInr,
      operatingCostInr,
      costInr,
      netProfitInr: round(revenueInr - costInr),
      leakageInr,
      failedPendingInr: day % 2 ? 80 : 120,
    };
  });
  const products = catalog.map(({ price, ...p }, j) => {
    const sold = (offset: number) =>
      daily.reduce((sum, _, i) => sum + units(end - i - offset)[j]!, 0);
    return {
      ...p,
      unitsSold: sold(0),
      previousUnits: sold(days),
      revenueInr: price * sold(0),
    };
  });
  const { products: metrics, ...forecast } = businessForecast(
    daily.map(({ date, revenueInr, costInr }) => ({
      date,
      revenueInr,
      costInr,
    })),
    products,
  );
  const sum = (field: Exclude<keyof (typeof daily)[number], "date">) =>
    round(daily.reduce((s, d) => s + d[field], 0));
  const totals = {
    gmv: sum("revenueInr"),
    eligibleFees: sum("feesInr"),
    failedPending: sum("failedPendingInr"),
    refundDisputeLeakage: sum("leakageInr"),
    estimatedNetContribution: sum("netProfitInr"),
  };
  const suggestions = metrics
    .filter((p) => p.demandTag === "HIGH_DEMAND" && p.stockStatus !== "OK")
    .map((p) => ({
      source: "AI_SUGGESTED",
      category: "RESTOCK",
      title: "Restock " + p.name,
      due_at: new Date(now + 86400000).toISOString(),
    }));
  if (totals.refundDisputeLeakage > 0)
    suggestions.push({
      source: "AI_SUGGESTED",
      category: "DISPUTE",
      title: "Check refund and dispute records",
      due_at: new Date(now + 86400000).toISOString(),
    });
  return {
    demo: true,
    days,
    totals,
    daily,
    forecast,
    products: metrics,
    suggestions,
    mdrMode:
      config.MDR_FRAMEWORK_LIVE &&
      daily.at(-1)!.date >= config.MDR_EFFECTIVE_FROM
        ? "SIMULATED_ACTIVE"
        : "DEFERRED",
  };
}
const viewSchema = z.strictObject({
  view: z.enum(["SUMMARY", "FORECAST", "DEMAND", "SLOW"]),
});
export async function analyst(
  message: string,
  r: ReturnType<typeof report>,
  ai: KeyManager,
) {
  const l = copy[language(message)];
  const refusal = { refused: true, answer: l.deny, detectedLocale: l.locale };
  if (unsafe(message)) return refusal;
  const { totals, products, forecast } = r;
  let view: z.infer<typeof viewSchema>["view"] | null =
    /slow|कम बिक|ধীর|কম বিক্রি|ನಿಧಾನ/i.test(message)
      ? "SLOW"
      : /demand|top|best|सबसे|চাহিদা|ಬೇಡಿಕೆ/i.test(message)
        ? "DEMAND"
        : /forecast|project|future|अगले|আগামী|ಮುಂದಿನ/i.test(message)
          ? "FORECAST"
          : /summary|sales|profit|business|बिक्री|লাভ|ব্যবসা|ಮಾರಾಟ|ಲಾಭ/i.test(
                message,
              )
            ? "SUMMARY"
            : null;
  const response = await ai.request({
    system: analystPrompt,
    data: JSON.stringify({
      question: mask(message),
      totals,
      products,
      forecast,
    }),
  });
  if (response)
    try {
      const result: unknown = JSON.parse(response);
      if (z.strictObject({ refuse: z.literal(true) }).safeParse(result).success)
        return refusal;
      const v = viewSchema.safeParse(result);
      if (!view && v.success) view = v.data.view;
    } catch {}
  const names = products
    .filter((p) => p.demandTag === "SLOW")
    .map((p) => p.name);
  const best = [...products].sort((a, b) => b.unitsSold - a.unitsSold)[0]!;
  const answers = {
    SLOW: l.slow + " — " + (names.join(", ") || l.none),
    DEMAND: l.demand + " — " + best.name + " × " + best.unitsSold,
    FORECAST: l.forecast + " — ₹" + forecast.baseline.profitLossInr,
    SUMMARY:
      l.summary +
      " — ₹" +
      totals.gmv +
      " / ₹" +
      totals.estimatedNetContribution,
  };
  const selected = view ?? "SUMMARY";
  return {
    answer: answers[selected],
    view: selected,
    detectedLocale: l.locale,
    analytics: r,
  };
}
