import { it, expect } from "vitest";
import {
  amount,
  roundUp,
  emi,
  allBills,
  finance,
  metals,
  tools,
  more,
  pills,
  transfers,
  ids,
  serviceFor,
  dateAfter,
} from "../lib/services";
import type { Draft } from "../lib/api";
it("accepts INR with up to two decimals", () => {
  expect(amount("120.05")).toBe(120.05);
  expect(amount("1000000")).toBe(1000000);
});
it.each(["", "0", "-10", "1e3", "12.001", "1000000.01", "NaN"])(
  "rejects invalid demo payment %s",
  (s) => expect(amount(s)).toBe(0),
);
it("rounds in paise without charging for an exact multiple", () => {
  expect(roundUp(16.45)).toBe(3.55);
  expect(roundUp(9.99)).toBe(0.01);
  expect(roundUp(50)).toBe(0);
});
it("calculates illustrative installments at positive and zero rates", () => {
  expect(emi(12000, 0, 12)).toBe(1000);
  expect(emi(100000, 12, 12)).toBeCloseTo(8884.88, 2);
});
it("covers every catalog entry", () => {
  expect(
    new Set([
      ...allBills,
      ...finance,
      ...metals,
      ...tools,
      ...more,
      ...pills,
      ...transfers,
      "bills",
      "reminder",
      "insurance",
    ]),
  ).toEqual(new Set(ids));
  expect(allBills).toHaveLength(9);
  expect(finance).toHaveLength(8);
});
it("routes service drafts using the biller", () => {
  const base: Draft = {
    intent: "PAY_BILL",
    matchExplanation: "test",
    confirmationQuestion: "Review?",
    detectedLocale: "en-IN",
    requiresConfirmation: true,
    executed: false,
    needsClarification: false,
    extractedFields: { biller: "FASTag" },
  };
  expect(serviceFor(base)).toBe("fastag");
  expect(serviceFor({ ...base, intent: "RECHARGE_MOBILE" })).toBe("mobile");
  expect(serviceFor({ ...base, intent: "HOTELS" })).toBe("travel");
});
it("computes consecutive local calendar days for travel", () => {
  expect(Date.parse(dateAfter(3)) - Date.parse(dateAfter(1))).toBe(172800000);
});
