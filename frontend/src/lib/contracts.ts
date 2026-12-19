import { z } from "zod";
export const documentSchema = z.object({
  upiId: z.string().nullable(),
  accountNumber: z.string().nullable(),
  ifsc: z.string().nullable(),
  amount: z.number().positive().nullable(),
  tamperWarning: z.boolean(),
});
export type ScanData = z.infer<typeof documentSchema>;
const number = z.number();
const totals = {
  gmv: number,
  eligibleFees: number,
  failedPending: number,
  refundDisputeLeakage: number,
  estimatedNetContribution: number,
};
export const weeklySchema = z.object({
  ...totals,
  mdrMode: z.enum(["SIMULATED_ACTIVE", "DEFERRED"]),
  note: z.string(),
});
export type Weekly = z.infer<typeof weeklySchema>;
const scenario = z.object({
  profitLossInr: number,
  isProjection: z.literal(true),
});
const suggestion = z.object({
  source: z.enum(["AI_SUGGESTED", "USER"]),
  title: z.string(),
  category: z.enum(["RESTOCK", "BILL", "CUSTOM", "SETTLEMENT", "DISPUTE"]),
  due_at: z.string(),
});
export const reminderSchema = suggestion.extend({
  id: z.uuid(),
  status: z.enum(["PENDING", "DONE", "DISMISSED"]),
});
export type Reminder = z.infer<typeof reminderSchema>;
export type Suggestion = z.infer<typeof suggestion>;
export const reportSchema = z.object({
  days: number,
  totals: z.object(totals),
  daily: z
    .array(
      z.object({
        date: z.string(),
        revenueInr: number,
        feesInr: number,
        costInr: number,
        netProfitInr: number,
      }),
    )
    .min(7),
  forecast: z.object({
    baseline: scenario,
    upside: scenario,
    downside: scenario,
  }),
  products: z.array(
    z.object({
      name: z.string(),
      stock: number,
      unitsSold: number,
      revenueInr: number,
      revenueSharePct: number,
      growthPct: number.nullable(),
      demandTag: z.string(),
      stockStatus: z.string(),
    }),
  ),
  suggestions: z.array(suggestion),
});
export type Report = z.infer<typeof reportSchema>;
export const evidenceSchema = z.object({
  id: z.uuid(),
  demo: z.boolean(),
  owner_entity: z.string(),
  status: z.literal("DRAFT"),
  shared: z.literal(false),
  note: z.string(),
  evidence_json: z.object({
    utr_rrn: z.string(),
    amount_inr: number,
    timestamp: z.string(),
    status: z.string(),
    refund_reference: z.string().nullable(),
    refund_source: z.string(),
    issue: z.string(),
    timeline: z.array(z.object({ event: z.string(), at: z.string() })),
  }),
});
export type Evidence = z.infer<typeof evidenceSchema>;
export type Issue = "TRANSFER" | "UNAUTHORIZED" | "MERCHANT" | "ESCALATION";
export type EvidenceRequest = {
  utr_rrn: string;
  amount_inr: number;
  issue: Issue;
  consent: true;
  priorComplaintConfirmed: boolean;
  refund_reference?: string;
};
