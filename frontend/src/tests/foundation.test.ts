import { describe, it, expect, vi, afterEach } from "vitest";
import {
  phoneSchema,
  sendCode,
  verifyCode,
  maskPhone,
  clearChallenge,
  sandboxCode,
} from "../lib/supabase";
import {
  responseSchema,
  validBase,
  intentRequest,
  destination,
} from "../lib/api";
import { recognitionLocale, speechTranscript } from "../hooks/useVoicePayment";
vi.hoisted(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "");
});
const phone = "9000000000";
afterEach(() => {
  vi.useRealTimers();
  clearChallenge();
});
describe("Local sign-in", () => {
  it("validates Indian phone numbers and masks the account", () => {
    expect(phoneSchema.safeParse(phone).success).toBe(true);
    for (const invalid of ["5123456789", "98765", "98765432100", "text"])
      expect(phoneSchema.safeParse(invalid).success).toBe(false);
    expect(maskPhone(phone)).toBe("+91 •••••• 0000");
  });
  it("requires a matching challenge and consumes it once", async () => {
    await sendCode(phone, true);
    await expect(verifyCode(phone, "111111")).rejects.toThrow();
    await expect(verifyCode("9876543210", sandboxCode)).rejects.toThrow();
    await expect(verifyCode(phone, sandboxCode)).resolves.toEqual({
      masked: maskPhone(phone),
    });
    await expect(verifyCode(phone, sandboxCode)).rejects.toThrow();
  });
  it("expires after two minutes", async () => {
    vi.useFakeTimers();
    await sendCode(phone, false);
    vi.advanceTimersByTime(120001);
    await expect(verifyCode(phone, sandboxCode)).rejects.toThrow();
  });
  it("limits failed attempts", async () => {
    await sendCode(phone, false);
    for (let i = 0; i < 5; i++)
      await expect(verifyCode(phone, "111111")).rejects.toThrow();
    await expect(verifyCode(phone, sandboxCode)).rejects.toThrow();
  });
});
it("isolates new intent keys and reuses a retry key", () => {
  const make = (key?: string) =>
    new Headers(intentRequest("test", key).headers).get("Idempotency-Key")!;
  const key = make();
  expect(key).not.toBe(make());
  expect(make(key)).toBe(key);
});
it("rejects unexpected execution or sensitive fields", () => {
  const response = {
    intent: "PAY_CONTACT",
    extractedFields: { contactName: "Ramu", amount: 10 },
    detectedLocale: "en-IN",
    requiresConfirmation: true,
    executed: false,
    needsClarification: false,
    matchExplanation: "Name",
    confirmationQuestion: "Review?",
  };
  expect(responseSchema.safeParse(response).success).toBe(true);
  expect(
    responseSchema.safeParse({ ...response, executed: true }).success,
  ).toBe(false);
  expect(
    responseSchema.safeParse({
      ...response,
      extractedFields: { secret: "test" },
    }).success,
  ).toBe(false);
});
it("selects supported speech locales", () => {
  expect(recognitionLocale(["kn-IN"])).toBe("kn-IN");
  expect(recognitionLocale(["bn-BD"])).toBe("bn-IN");
  expect(recognitionLocale(["de"])).toBe("en-IN");
});
it("combines all speech segments without repeating provisional results", () => {
  expect(
    speechTranscript([
      [{ transcript: "Send ten" }],
      [{ transcript: "rupees to Ramu" }],
    ]),
  ).toBe("Send ten rupees to Ramu");
  expect(
    speechTranscript([
      [{ transcript: "राम को" }],
      [{ transcript: "दस रुपये भेजो" }],
    ]),
  ).toBe("राम को दस रुपये भेजो");
  expect(speechTranscript([])).toBe("");
  expect(speechTranscript([[{ transcript: "x".repeat(600) }]])).toHaveLength(
    500,
  );
});
it("routes actions to review surfaces", () => {
  expect(destination("OPEN_SCANNER")).toBe("/scan");
  expect(destination("SCAN_DOCUMENT")).toBe("/scan");
  expect(destination("ANALYZE_BUSINESS")).toBe("/business");
  expect(destination("PAY_CONTACT")).toBe("/");
});
it("requires an API origin", () => {
  expect(validBase("http://localhost:4000")).toBe(true);
  expect(validBase("https://example.test")).toBe(true);
  expect(validBase("https://example.test/path")).toBe(false);
  expect(validBase("http://example.test")).toBe(false);
});
