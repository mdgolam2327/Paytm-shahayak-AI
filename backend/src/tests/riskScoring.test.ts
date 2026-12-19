import { it, expect } from "vitest";
import { scoreRisk } from "../rules/riskScoring.js";
const input = {
  amountInr: 100,
  baselineInr: 100,
  newPayee: false,
  verified: true,
  collect: false,
  vpa: "demo@ptyes",
};
it("distinguishes ordinary and elevated amounts", () => {
  expect(scoreRisk(input)).toEqual({
    score: 0,
    reasonCodes: [],
    riskLevel: "LOW",
  });
  expect(scoreRisk({ ...input, amountInr: 300 }).riskLevel).toBe("MEDIUM");
});
it("explains cumulative risk and caps scores", () => {
  const risk = scoreRisk({
    ...input,
    newPayee: true,
    verified: false,
    collect: true,
    vpa: "bad",
    message: "Urgent! Click here and install AnyDesk",
    qrMismatch: true,
    domainMismatch: true,
  });
  expect(risk).toEqual({
    score: 100,
    riskLevel: "HIGH",
    reasonCodes: [
      "NEW_PAYEE",
      "UNVERIFIED",
      "COLLECT",
      "INVALID_VPA",
      "COERCION",
      "REMOTE_ACCESS",
      "SMISHING",
      "QR_MISMATCH",
      "DOMAIN_MISMATCH",
    ],
  });
  expect(scoreRisk({ ...input, vpa: "refund@ptaxis" }).reasonCodes).toContain(
    "SUSPICIOUS_VPA",
  );
});
