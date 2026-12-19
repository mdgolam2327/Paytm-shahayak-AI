import { z } from "zod";
import { money } from "./feeEngine.js";
export const inputSchema = z.strictObject({
  amountInr: money.positive(),
  baselineInr: money.optional(),
  newPayee: z.boolean(),
  verified: z.boolean(),
  collect: z.boolean(),
  vpa: z.string().max(256),
  message: z.string().max(4000).default(""),
  qrMismatch: z.boolean().default(false),
  domainMismatch: z.boolean().default(false),
});
const weights = {
  AMOUNT_SPIKE: 25,
  NEW_PAYEE: 10,
  UNVERIFIED: 15,
  COLLECT: 20,
  INVALID_VPA: 60,
  SUSPICIOUS_VPA: 20,
  COERCION: 25,
  REMOTE_ACCESS: 60,
  SMISHING: 30,
  QR_MISMATCH: 60,
  DOMAIN_MISMATCH: 60,
};
type Reason = keyof typeof weights;
export function scoreRisk(input: z.input<typeof inputSchema>) {
  const p = inputSchema.parse(input);
  const reasonCodes: Reason[] = [];
  const msg = p.message.normalize("NFKC").toLowerCase();
  if (
    p.baselineInr &&
    Math.round(p.amountInr * 100) >= 3 * Math.round(p.baselineInr * 100)
  )
    reasonCodes.push("AMOUNT_SPIKE");
  if (p.newPayee) reasonCodes.push("NEW_PAYEE");
  if (!p.verified) reasonCodes.push("UNVERIFIED");
  if (p.collect) reasonCodes.push("COLLECT");
  if (!/^[a-z0-9][a-z0-9._-]{1,63}@[a-z][a-z0-9]{1,31}$/i.test(p.vpa))
    reasonCodes.push("INVALID_VPA");
  else if (/\.\.|refund|support|helpdesk|kyc/i.test(p.vpa))
    reasonCodes.push("SUSPICIOUS_VPA");
  if (
    /urgent|immediately|arrest|account (?:will be )?blocked|तुरंत|এখনই|ತಕ್ಷಣ/.test(
      msg,
    )
  )
    reasonCodes.push("COERCION");
  if (
    /any\s*desk|team\s*viewer|remote access|screen[- ]?shar|share (?:your )?screen/.test(
      msg,
    )
  )
    reasonCodes.push("REMOTE_ACCESS");
  if (
    /click (?:here|the link)|verify (?:your )?kyc|update kyc|bit\.ly\/|claim (?:prize|reward)|sms.*https?:/.test(
      msg,
    )
  )
    reasonCodes.push("SMISHING");
  if (p.qrMismatch) reasonCodes.push("QR_MISMATCH");
  if (p.domainMismatch) reasonCodes.push("DOMAIN_MISMATCH");
  const score = Math.min(
    100,
    reasonCodes.reduce((sum, key) => sum + weights[key], 0),
  );
  const riskLevel = score >= 60 ? "HIGH" : score >= 25 ? "MEDIUM" : "LOW";
  return { score, reasonCodes, riskLevel } as const;
}
