import { z } from "zod";
import { env } from "../config/env.js";
export const money = z
  .number()
  .nonnegative()
  .max(1e10)
  .refine(
    (v) => Math.round(v * 100) / 100 === v,
    "Use at most two decimal places",
  );
const payment = z
  .strictObject({
    amountInr: money.positive(),
    date: z.iso.date(),
    kind: z.enum(["P2M", "P2PM", "CONSUMER", "P2P", "AUTOPAY"]),
    monthlyVolumeInr: money.optional(),
  })
  .refine((p) => p.kind !== "P2PM" || p.monthlyVolumeInr !== undefined);
type Policy = Pick<typeof env, "MDR_FRAMEWORK_LIVE" | "MDR_EFFECTIVE_FROM">;
export function merchantFee(
  input: z.input<typeof payment>,
  policy: Policy = env,
) {
  const p = payment.parse(input);
  if (!policy.MDR_FRAMEWORK_LIVE) return 0;
  if (p.date < z.iso.date().parse(policy.MDR_EFFECTIVE_FROM)) return 0;
  if (p.kind === "P2PM" && (p.monthlyVolumeInr ?? 0) <= 100000) return 0;
  if (!["P2PM", "P2M"].includes(p.kind) || p.amountInr <= 2000) return 0;
  const paise = Math.round(p.amountInr * 100);
  return Math.min(30000, Math.round(paise / 250)) / 100;
}
