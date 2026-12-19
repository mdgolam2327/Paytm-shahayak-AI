import { z } from "zod";
import { money } from "../rules/feeEngine.js";
import { copy, digits, language, mask, unsafe } from "./language.js";
import { actionPrompt } from "./prompts/index.js";
import type { KeyManager } from "./keyManager.js";
const rules = {
  SET_REMINDER: /remind|याद|মনে কর|ನೆನಪ/i,
  REPORT_DISPUTE:
    /refund|dispute|fraud|complaint|शिकायत|धोखा|অভিযোগ|প্রতারণা|ದೂರು|ವಂಚನೆ/i,
  SCAN_DOCUMENT:
    /document|invoice|scan (?:my |the )?bill|दस्तावेज|বিল স্ক্যান|ದಾಖಲೆ/i,
  OPEN_SCANNER: /scanner|scan|qr|स्कैन|স্ক্যান|ಸ್ಕ್ಯಾನ್/i,
  ANALYZE_BUSINESS:
    /business|merchant|profit|sales|forecast|stock levels|inventory|दुकान|व्यापार|बिक्री|লাভ|ব্যবসা|বিক্রি|ವ್ಯಾಪಾರ|ಮಾರಾಟ|ಲಾಭ/i,
  TRACK_SPENDS: /spend|expenses?|खर्च|খরচ|ವೆಚ್ಚ/i,
  PAY_CREDIT_CARD: /credit card|क्रेडिट|ক্রেডিট|ಕ್ರೆಡಿಟ್/i,
  PAY_INSURANCE: /insurance|premium|बीमा|বিমা|বীমা|ವಿಮೆ/i,
  PAY_BILL:
    /bill|water|piped gas|electricity|fastag|dth|broadband|emi\b|बिल|বিল|ಬಿಲ್/i,
  RECHARGE_MOBILE: /recharge|top up|रिचार्ज|রিচার্জ|ರೀಚಾರ್ಜ್/i,
  PNR_CHECK: /pnr/i,
  HOTELS: /hotel|होटल|হোটেল|ಹೋಟೆಲ್/i,
  BOOK_TRAVEL: /flight|train|bus\b|ticket|travel|टिकट|টিকিট|ಟಿಕೆಟ್/i,
  GOLD_SILVER: /gold|silver|सोना|সোনা|ಚಿನ್ನ/i,
  FINANCIAL_SERVICE: /stocks?|loan|credit score|mutual fund|ऋण|ঋণ|ಸಾಲ/i,
  PAY_CONTACT:
    /\b(?:send|pay|transfer|bhejo)\b|₹\s*[\d.]+\s+to\b|भेज|पेमेंट|পাঠ|পেমেন্ট|ಕಳುಹ|ಪಾವತಿ/i,
};
const intent = z.enum(
  Object.keys(rules) as [keyof typeof rules, ...(keyof typeof rules)[]],
);
const field = z.string().trim().min(1).max(100).optional();
export const category = z.enum([
  "RESTOCK",
  "BILL",
  "SETTLEMENT",
  "DISPUTE",
  "CUSTOM",
]);
export const actionSchema = z.strictObject({
  intent,
  extractedFields: z.strictObject({
    amount: money.positive().optional(),
    travelMode: z.enum(["Flights", "Bus", "Trains", "Hotels"]).optional(),
    metal: z.enum(["Gold", "Silver"]).optional(),
    contactName: field,
    operator: field,
    circle: field,
    mobile: z
      .string()
      .regex(/^[6-9]\d{9}$/)
      .optional(),
    biller: field,
    consumerId: field,
    cardLast4: z
      .string()
      .regex(/^\d{4}$/)
      .optional(),
    from: field,
    to: field,
    depart: z.iso.date().optional(),
    returnDate: z.iso.date().optional(),
    days: z.int().min(7).max(365).optional(),
    title: field,
    dueAt: z.iso.datetime({ offset: true }).optional(),
    category: category.optional(),
  }),
  matchExplanation: z.string().min(1),
  confirmationQuestion: z.string().min(1),
  detectedLocale: z.enum(["en-IN", "hi-IN", "bn-IN", "kn-IN"]),
  requiresConfirmation: z.literal(true),
  executed: z.literal(false),
  needsClarification: z.boolean(),
});
export function amountOf(s: string) {
  const raw = digits(s).replace(/(\d),(?=\d{2,3}(?:,|\D|$))/g, "$1");
  if (/\d,\d|\d\.\d+\.|(?:₹|rs\.?|inr)\s*[-+]/i.test(raw)) return undefined;
  if (
    /\b\d+(?:\.\d+)?\s*(?:lakh|crore|thousand|hundred|k\b|million|हजार|हज़ार|লাখ|হাজার|ಸಾವಿರ)/iu.test(
      raw,
    )
  )
    return undefined;
  const hits = [
    ...raw.matchAll(
      /(?:₹|inr\b|rs\.?|amount\s*[:=]?|send|pay|transfer)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:rupees|rs\b|inr|रुप|টাকা|ರೂ|rupay|to\b)/gi,
    ),
  ];
  const values = [...new Set(hits.map((m) => Number(m[1] ?? m[2])))];
  const result = money.positive().safeParse(values[0]);
  return values.length === 1 && result.success ? result.data : undefined;
}
export async function parseIntent(original: string, ai: KeyManager) {
  const s = digits(original).trim().replace(/\s+/g, " ");
  const l = copy[language(s)];
  const stop = (refused: boolean) =>
    ({
      refused,
      needsClarification: true,
      detectedLocale: l.locale,
      confirmationQuestion: refused ? l.deny : l.unknown,
      executed: false,
    }) as const;
  if (unsafe(s) || /^(?:\d[\s-]*){4,}$/.test(s)) return stop(true);
  let selected = intent.options.find((k) => rules[k].test(s));
  const raw = await ai.request({
    system: actionPrompt(intent.options),
    data: JSON.stringify({ command: mask(s) }),
  });
  if (raw)
    try {
      const value: unknown = JSON.parse(raw);
      if (z.strictObject({ refuse: z.literal(true) }).safeParse(value).success)
        return stop(true);
      const proposal = z
        .strictObject({ intent, confidence: z.number().min(0.8).max(1) })
        .safeParse(value);
      if (!selected && proposal.success) selected = proposal.data.intent;
    } catch {}
  if (!selected) return stop(false);
  const f: z.infer<typeof actionSchema>["extractedFields"] = {};
  const grab = (re: RegExp) => s.match(re)?.[1]?.trim().slice(0, 100);
  if (
    [
      "PAY_CONTACT",
      "RECHARGE_MOBILE",
      "PAY_BILL",
      "PAY_CREDIT_CARD",
      "PAY_INSURANCE",
    ].includes(selected)
  ) {
    const amount = amountOf(s);
    if (amount !== undefined && amount < 1e9) f.amount = amount;
  }
  switch (selected) {
    case "PAY_CONTACT": {
      const name =
        grab(
          /\bto\s+([\p{L}\p{M}.'-]+(?:\s+[\p{L}\p{M}.'-]+)?)(?=\s*(?:$|₹|\d|[?!]))/iu,
        ) ??
        grab(
          /^(?:pay|send|transfer)\s+([\p{L}\p{M}.'-]+)(?=\s+(?:₹|rs|\d))/iu,
        ) ??
        grab(/^([\p{L}\p{M}]+?)\s*(?:ko\b|को|কে|ಗೆ)/iu);
      if (name && name.length <= 100) f.contactName = name;
      break;
    }
    case "RECHARGE_MOBILE":
      f.mobile = grab(/\b([6-9]\d{9})\b/);
      f.operator = grab(/\b(jio|airtel|vi|bsnl)\b/i);
      f.circle = grab(/(?:circle[: ]+|in )([a-z]+)/i);
      break;
    case "PAY_BILL":
    case "PAY_INSURANCE":
      f.biller =
        grab(
          /\b(bescom|lic|electricity|water|fastag|dth|broadband|gas|emi)\b/i,
        ) ?? grab(/biller[: ]+([\w-]+)/i);
      f.consumerId = grab(
        /(?:consumer|policy|account)\s*(?:id|number|no)?[: #]+([\w-]+)/i,
      );
      break;
    case "PAY_CREDIT_CARD":
      f.cardLast4 = grab(/(?:ending(?: in)?|last four|card)[: ]+(\d{4})\b/i);
      break;
    case "GOLD_SILVER":
      f.metal = /silver/i.test(s) ? "Silver" : "Gold";
      f.amount = amountOf(s);
      break;
    case "BOOK_TRAVEL":
    case "HOTELS": {
      f.travelMode =
        selected === "HOTELS"
          ? "Hotels"
          : /\bbus\b/i.test(s)
            ? "Bus"
            : /train/i.test(s)
              ? "Trains"
              : "Flights";
      f.from = grab(
        /(?:from|flight(?: from)?|bus(?: from)?|train(?: from)?)\s+([\p{L}\p{M} ]+?)\s+to\s/iu,
      );
      f.to = grab(/\b(?:to|in)\s+([\p{L}\p{M} ]+?)(?=\s+(?:on|from|\d)|$)/iu);
      const dates =
        s
          .match(/\d{4}-\d\d-\d\d/g)
          ?.filter((d) => z.iso.date().safeParse(d).success) ?? [];
      f.depart = dates[0];
      f.returnDate = dates[1];
      break;
    }
    case "TRACK_SPENDS":
    case "ANALYZE_BUSINESS": {
      const d = Number(grab(/(\d+)\s*(?:days?|din|दिन|দিন|ದಿನ)/i) ?? 30);
      if (d < 7 || d > 365) return stop(false);
      f.days = d;
      break;
    }
    case "SET_REMINDER": {
      const date = grab(/(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d))/);
      if (z.iso.datetime({ offset: true }).safeParse(date).success)
        f.dueAt = date;
      f.title =
        s
          .replace(/^remind me (?:to )?/i, "")
          .replace(date ?? "", "")
          .trim()
          .slice(0, 100) || s.slice(0, 100);
      f.category = /restock|stock/i.test(s)
        ? "RESTOCK"
        : /bill/i.test(s)
          ? "BILL"
          : /settlement/i.test(s)
            ? "SETTLEMENT"
            : /refund|dispute/i.test(s)
              ? "DISPUTE"
              : "CUSTOM";
      break;
    }
  }
  const match = rules[selected].exec(s)?.[0] ?? selected;
  const detail = [
    match,
    f.contactName,
    f.operator,
    f.biller,
    f.consumerId && "••" + f.consumerId.slice(-3),
    f.cardLast4 && "••" + f.cardLast4,
    f.from,
    f.to,
    f.amount && "₹" + f.amount,
  ]
    .filter(Boolean)
    .join(" · ");
  const incomplete =
    (selected === "PAY_CONTACT" && (!f.contactName || !f.amount)) ||
    (selected === "SET_REMINDER" && !f.dueAt) ||
    (selected === "RECHARGE_MOBILE" && (!f.amount || !f.mobile)) ||
    (selected === "PAY_CREDIT_CARD" && (!f.cardLast4 || !f.amount)) ||
    (["PAY_BILL", "PAY_INSURANCE"].includes(selected) &&
      (!f.consumerId || !f.amount));
  return actionSchema.parse({
    intent: selected,
    extractedFields: f,
    matchExplanation: l.match + " — " + detail,
    confirmationQuestion: incomplete ? l.unknown : detail + " — " + l.question,
    detectedLocale: l.locale,
    requiresConfirmation: true,
    executed: false,
    needsClarification: incomplete,
  });
}
