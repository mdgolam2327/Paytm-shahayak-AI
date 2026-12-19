import {
  documentSchema,
  reportSchema,
  weeklySchema,
  reminderSchema,
  evidenceSchema,
  type Suggestion,
  type Reminder,
  type EvidenceRequest,
} from "./contracts";
import { z } from "zod";
import {
  authorizedFetch,
  consentSchema,
  readOwnConsents,
  type Purpose,
  demo,
  local,
} from "./supabase";
const base = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000"
).replace(/\/+$/, "");
export function validBase(value: string) {
  try {
    const u = new URL(value);
    return (
      u.origin === value &&
      (u.protocol === "https:" ||
        (local &&
          u.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname)))
    );
  } catch {
    return false;
  }
}
export const fields = z.strictObject({
  amount: z.number().positive().optional(),
  travelMode: z.enum(["Flights", "Bus", "Trains", "Hotels"]).optional(),
  metal: z.enum(["Gold", "Silver"]).optional(),
  contactName: z.string().optional(),
  operator: z.string().optional(),
  circle: z.string().optional(),
  mobile: z.string().optional(),
  biller: z.string().optional(),
  consumerId: z.string().optional(),
  cardLast4: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  depart: z.string().optional(),
  returnDate: z.string().optional(),
  days: z.number().int().min(7).max(365).optional(),
  title: z.string().optional(),
  dueAt: z.string().optional(),
  category: z
    .enum(["RESTOCK", "BILL", "SETTLEMENT", "DISPUTE", "CUSTOM"])
    .optional(),
});
const common = {
  executed: z.literal(false),
  confirmationQuestion: z.string(),
  detectedLocale: z.enum(["kn-IN", "hi-IN", "bn-IN", "en-IN"]),
  needsClarification: z.boolean(),
};
export const responseSchema = z.union([
  z.strictObject({
    ...common,
    intent: z.enum([
      "PAY_CONTACT",
      "RECHARGE_MOBILE",
      "PAY_BILL",
      "PAY_INSURANCE",
      "PAY_CREDIT_CARD",
      "BOOK_TRAVEL",
      "GOLD_SILVER",
      "HOTELS",
      "PNR_CHECK",
      "TRACK_SPENDS",
      "FINANCIAL_SERVICE",
      "OPEN_SCANNER",
      "SCAN_DOCUMENT",
      "ANALYZE_BUSINESS",
      "SET_REMINDER",
      "REPORT_DISPUTE",
    ]),
    extractedFields: fields,
    matchExplanation: z.string(),
    requiresConfirmation: z.literal(true),
  }),
  z.strictObject({ ...common, refused: z.boolean() }),
]);
export type Reply = z.infer<typeof responseSchema>;
export type Draft = Extract<Reply, { intent: string }>;
export type Destination = "/scan" | "/business" | "/disputes" | "/";
export function destination(intent: Draft["intent"]): Destination {
  switch (intent) {
    case "OPEN_SCANNER":
    case "SCAN_DOCUMENT":
      return "/scan";
    case "ANALYZE_BUSINESS":
      return "/business";
    case "REPORT_DISPUTE":
      return "/disputes";
    default:
      return "/";
  }
}
export function intentRequest(
  text: string,
  key: string = crypto.randomUUID(),
): RequestInit {
  return {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": z.uuid().parse(key),
    },
    body: JSON.stringify({ text }),
  };
}
async function call<T>(
  path: string,
  schema: z.ZodType<T>,
  init: RequestInit = {},
): Promise<T> {
  if (!validBase(base)) throw Error("Check VITE_API_BASE_URL.");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 18000);
  const stop = () => ctrl.abort();
  if (init.signal?.aborted) stop();
  init.signal?.addEventListener("abort", stop);
  try {
    const response = await authorizedFetch(base + "/api/" + path, {
      ...init,
      signal: ctrl.signal,
    });
    if (!response.ok)
      throw Error(
        (
          {
            404: "No matching record. Check the reference and amount.",
            400: "Check the details and try again.",
            401: "Please sign in again.",
            403: "Enable the required permission in Privacy.",
            409: "This request is already being processed.",
            429: "Too many requests. Please wait a minute.",
          } as Record<number, string>
        )[response.status] ?? "Request unavailable. Please try again.",
      );
    const parsed = schema.safeParse(
      response.status === 204 ? null : await response.json(),
    );
    if (!parsed.success)
      throw Error("Unexpected response. Check the backend version.");
    return parsed.data;
  } catch (e) {
    if (ctrl.signal.aborted) throw Error("Request cancelled or timed out.");
    if (e instanceof TypeError)
      throw Error(
        "Cannot reach the API. Start the backend and check the allowed origin.",
      );
    throw e;
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener("abort", stop);
  }
}
const post = (value: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(value),
});
export const api = {
  transcribe:(body:Blob,signal:AbortSignal)=>call("voice/transcribe",z.object({text:z.string()}),{method:"POST",body,signal}),
  activity:()=>call("activity",z.object({pending:z.number(),failed:z.number(),refunded:z.number(),success:z.number(),fees:z.number(),partial:z.boolean()}).nullable()),
  risk: (
    amountInr: number,
    vpa: string,
    verified: boolean,
    locale = "en-IN",
    qrMismatch = false,
  ) =>
    call(
      "risk/evaluate",
      z.object({
        score: z.number(),
        riskLevel: z.enum(["LOW", "MEDIUM", "HIGH"]),
        explanation: z.string(),
        reasonCodes: z.array(z.string()),
      }),
      post({
        amountInr,
        locale,
        qrMismatch,
        vpa,
        verified,
        newPayee: !verified,
        collect: false,
        baselineInr: 1500,
      }),
    ),
  reminders: () => call("reminders", z.array(reminderSchema)),
  createReminder: (data: Suggestion) =>
    call("reminders", reminderSchema, post(data)),
  editReminder: (
    id: string,
    data: Partial<Pick<Reminder, "title" | "status" | "category" | "due_at">>,
  ) =>
    call("reminders/" + z.uuid().parse(id), reminderSchema, {
      ...post(data),
      method: "PATCH",
    }),
  removeReminder: (id: string) =>
    call("reminders/" + z.uuid().parse(id), z.null(), { method: "DELETE" }),
  async consents() {
    const health = await call(
      "health",
      z.object({ mode: z.enum(["single-user-demo", "supabase"]) }),
    );
    if ((health.mode === "single-user-demo") !== demo)
      throw Error(
        "Frontend and API authentication modes differ. Check both .env files.",
      );
    return (await readOwnConsents()) ?? call("consent", z.array(consentSchema));
  },
  setConsent: (purpose: Purpose, is_granted: boolean) =>
    call("consent", consentSchema, {
      ...post({ purpose, is_granted }),
      method: "PATCH",
    }),
  parse: (text: string, signal: AbortSignal, key?: string) =>
    call("voice/parse-intent", responseSchema, {
      ...intentRequest(text, key),
      signal,
    }),
  document: (text: string, signal: AbortSignal) =>
    call("document/extract-and-verify", documentSchema, {
      ...post({ text }),
      signal,
    }),
  weekly: () => call("merchant/net-acceptance", weeklySchema),
  analytics: (days: number, signal: AbortSignal) =>
    call("merchant/analytics-deep?days=" + days, reportSchema, { signal }),
  chat: (message: string, days: number, signal: AbortSignal) =>
    call(
      "merchant/analyst-chat",
      z.object({
        answer: z.string(),
        detectedLocale: z.string(),
        analytics: reportSchema.optional(),
        view: z.string().optional(),
      }),
      { ...post({ message, days }), signal },
    ),
  evidence: (request: EvidenceRequest) =>
    call("dispute/evidence-pack", evidenceSchema, post(request)),
};
