import { merchantFee } from "./rules/feeEngine.js";
import { scoreRisk } from "./rules/riskScoring.js";
import { businessForecast } from "./rules/businessForecast.js";
const history = Array.from({ length: 14 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
  revenueInr: i < 7 ? 950 : 1050,
  costInr: 800,
}));
console.log(
  JSON.stringify(
    {
      mode: "DEMO • synthetic data • no money moves",
      merchantFeeInr: merchantFee({
        date: "2026-01-14",
        kind: "P2M",
        amountInr: 3500,
      }),
      risk: scoreRisk({
        amountInr: 3500,
        baselineInr: 500,
        verified: false,
        newPayee: true,
        collect: true,
        vpa: "sample@ptsbi",
      }),
      forecast: businessForecast(history, [
        {
          name: "Tea",
          unitsSold: 210,
          previousUnits: 190,
          stock: 20,
          revenueInr: 10500,
        },
        {
          name: "Coffee",
          unitsSold: 35,
          previousUnits: 35,
          stock: 50,
          revenueInr: 3500,
        },
      ]),
    },
    null,
    2,
  ),
);
