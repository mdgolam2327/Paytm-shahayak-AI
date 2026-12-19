import { expect, it } from "vitest";
import { merchantFee } from "../rules/feeEngine.js";
const policy = { MDR_FRAMEWORK_LIVE: true, MDR_EFFECTIVE_FROM: "2026-01-01" };
const tx = { kind: "P2M", date: "2026-01-01", amountInr: 5000 } as const;
it("defaults off and applies only from the configured day", () => {
  expect(merchantFee(tx, { ...policy, MDR_FRAMEWORK_LIVE: false })).toBe(0);
  expect(merchantFee({ ...tx, date: "2025-12-31" }, policy)).toBe(0);
  expect(merchantFee(tx, policy)).toBe(20);
});
it.each([
  [2000, 0],
  [2000.01, 8],
  [75000, 300],
  [95000, 300],
] as const)("charges per transaction at %s", (amountInr, fee) =>
  expect(merchantFee({ ...tx, amountInr }, policy)).toBe(fee),
);
it("exempts consumers, transfers, mandates and micro merchants", () => {
  for (const kind of ["P2P", "AUTOPAY", "CONSUMER"] as const)
    expect(merchantFee({ ...tx, kind }, policy)).toBe(0);
  const micro = { ...tx, kind: "P2PM" } as const;
  expect(merchantFee({ ...micro, monthlyVolumeInr: 100000 }, policy)).toBe(0);
  expect(merchantFee({ ...micro, monthlyVolumeInr: 100000.01 }, policy)).toBe(
    20,
  );
  expect(() => merchantFee(micro, policy)).toThrow();
});
it("rejects nonpositive and sub-paise inputs", () => {
  for (const amountInr of [0, -1, 1.001])
    expect(() => merchantFee({ ...tx, amountInr }, policy)).toThrow();
});
