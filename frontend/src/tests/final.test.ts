import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { documentSchema, reportSchema, reminderSchema } from "../lib/contracts";
import { projection } from "../components/business/Charts";
import { responseSchema } from "../lib/api";
it("keeps the demo keypad independent of networking, storage and capture", () => {
  const source = readFileSync(
    new URL("../pages/SecurePinPage.tsx", import.meta.url),
    "utf8",
  );
  expect(source).not.toMatch(
    /fetch\(|useVoice|speechSynthesis|mediaDevices|console\.|localStorage|sessionStorage|navigator\.|supabase|analytics|keyManager/,
  );
});
it("renders one month of projections and ends at the three projected totals", () => {
  const r = reportSchema.parse({
    days: 7,
    totals: {
      gmv: 140,
      eligibleFees: 0,
      failedPending: 0,
      refundDisputeLeakage: 0,
      estimatedNetContribution: 70,
    },
    daily: Array.from({ length: 7 }, (_, i) => ({
      date: "2026-01-0" + (i + 1),
      revenueInr: 20,
      feesInr: 0,
      costInr: 10,
      netProfitInr: 10,
    })),
    forecast: {
      baseline: { profitLossInr: 300, isProjection: true },
      upside: { profitLossInr: 330, isProjection: true },
      downside: { profitLossInr: 270, isProjection: true },
    },
    products: [],
    suggestions: [],
  });
  const points = projection(r);
  expect(points).toHaveLength(37);
  expect(points.at(-1)).toMatchObject({
    date: "02-06",
    expected: 370,
    best: 400,
    risk: 340,
  });
});
it("rejects missing document warning fields and negative amounts", () => {
  const row = {
    amount: 10,
    upiId: "test@ptsbi",
    accountNumber: null,
    ifsc: null,
  };
  expect(documentSchema.safeParse(row).success).toBe(false);
  expect(
    documentSchema.safeParse({ ...row, amount: -1, tamperWarning: false })
      .success,
  ).toBe(false);
});
it("validates reminder identifiers", () => {
  expect(
    reminderSchema.safeParse({
      id: "bad",
      category: "RESTOCK",
      due_at: "2027-01-01",
      title: "Tea",
      source: "USER",
      status: "PENDING",
    }).success,
  ).toBe(false);
});
it("accepts a multilingual draft without authorizing any transaction", () => {
  const row = {
    intent: "BOOK_TRAVEL",
    extractedFields: { travelMode: "Bus" },
    requiresConfirmation: true,
    needsClarification: false,
    detectedLocale: "kn-IN",
    matchExplanation: "Bus",
    confirmationQuestion: "ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸುವಿರಾ?",
    executed: false,
  };
  expect(responseSchema.safeParse(row).success).toBe(true);
  expect(responseSchema.safeParse({ ...row, executed: true }).success).toBe(
    false,
  );
});
