import express, { type RequestHandler } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { installSecurity, handleErrors } from "../middleware/security.js";
import { validate } from "../middleware/validate.js";
import { idempotency } from "../middleware/idempotency.js";
import { configuredAI, KeyManager } from "../ai/keyManager.js";
import { parseIntent } from "../ai/actionRouter.js";
import { copy, language, explainReasons } from "../ai/language.js";
import { inputSchema, scoreRisk } from "../rules/riskScoring.js";
import { extract } from "./documents.js";
import { analyst, report } from "./merchant.js";
import {
  Store,
  consent,
  reminder,
  patch,
  evidence,
  type purpose,
} from "./store.js";
import {transcribe} from "./transcribe.js";
const message = z.string().trim().min(1).max(500);
const range = z.coerce.number().int().min(7).max(365).default(30);
export function createApp(config = env, ai = configuredAI(config)) {
  const app = express(),
    store = new Store(config);
  installSecurity(app, config.CORS_ORIGIN);
  const router = express.Router();
  router.get("/health", (_, res) => {
    res.json({
      ok: true,
      mode: store.demo ? "single-user-demo" : "supabase",
      merchantData: "synthetic",
    });
  });
  router.use(store.authenticate);
  const requireConsent =
    (p: z.infer<typeof purpose>): RequestHandler =>
    async (_, res, next) => {
      const rows = await store.consents(res.locals.userId);
      if (!rows.some((x) => x.purpose === p && x.is_granted)) {
        res.status(403).json({ error: "Consent required", purpose: p });
        return;
      }
      next();
    };
  router.post("/voice/transcribe",requireConsent("voice_assistant"),express.raw({type:"audio/*",limit:"2mb"}),transcribe);
  router.get("/activity",requireConsent("weekly_check"),async(_,res)=>{res.json(await store.activity(res.locals.userId))});
  router.get("/consent", async (_, res) => {
    res.json(await store.consents(res.locals.userId));
  });
  router.patch("/consent", validate(consent), async (_, res) => {
    res.json(
      await store.setConsent(res.locals.userId, consent.parse(res.locals.body)),
    );
  });
  router.post(
    "/voice/parse-intent",
    requireConsent("voice_assistant"),
    validate(z.strictObject({ text: message })),
    idempotency(),
    async (_, res) => {
      res.json(await parseIntent(res.locals.body.text, ai));
    },
  );
  router.post(
    "/document/extract-and-verify",
    requireConsent("doc_scan"),
    validate(z.strictObject({ text: z.string().trim().min(1).max(16000) })),
    (_, res) => {
      res.json(extract(res.locals.body.text));
    },
  );
  router.post(
    "/risk/evaluate",
    requireConsent("fraud_shield"),
    validate(
      inputSchema.extend({
        locale: z
          .enum(["kn-IN", "bn-IN", "hi-IN", "en-IN", "hi-Latn-IN"])
          .optional(),
      }),
    ),
    (_, res) => {
      const { locale, ...input } = res.locals.body;
      const result = scoreRisk(input);
      const l =
        locale === "hi-Latn-IN"
          ? copy.mix
          : locale === "hi-IN"
            ? copy.hi
            : locale === "bn-IN"
              ? copy.bn
              : locale === "kn-IN"
                ? copy.kn
                : locale === "en-IN"
                  ? copy.en
                  : copy[language(input.message)];
      res.json({
        ...result,
        detectedLocale: l.locale,
        explanation:
          result.score +
          "/100 — " +
          l.risk +
          " " +
          explainReasons(l, result.reasonCodes),
      });
    },
  );
  router.get("/merchant/net-acceptance", (_, res) => {
    const { totals, mdrMode } = report(7, config);
    res.json({
      ...totals,
      days: 7,
      demo: true,
      mdrMode,
      note: "Soundbox alerts and screenshots are not proof of bank credit.",
    });
  });
  router.get(
    "/merchant/analytics-deep",
    validate(z.strictObject({ days: range }), "query"),
    (_, res) => {
      res.json(report(res.locals.query.days, config));
    },
  );
  router.post(
    "/merchant/analyst-chat",
    validate(z.strictObject({ message, days: range })),
    async (_, res) => {
      const allowed = (await store.consents(res.locals.userId)).some(
        (c) => c.purpose === "voice_assistant" && c.is_granted,
      );
      res.json(
        await analyst(
          res.locals.body.message,
          report(res.locals.body.days, config),
          allowed ? ai : new KeyManager([]),
        ),
      );
    },
  );
  router.get("/reminders", async (_, res) => {
    res.json(await store.list(res.locals.userId));
  });
  router.post("/reminders", validate(reminder), async (_, res) => {
    res
      .status(201)
      .json(
        await store.add(res.locals.userId, reminder.parse(res.locals.body)),
      );
  });
  const change =
    (remove: boolean): RequestHandler =>
    async (req, res) => {
      const id = z.uuid().safeParse(req.params.id);
      if (!id.success) {
        res.status(400).json({ error: "Invalid reminder ID" });
        return;
      }
      const result = await store.change(
        res.locals.userId,
        id.data,
        remove ? undefined : patch.parse(res.locals.body),
      );
      if (!result) {
        res.status(404).json({ error: "Reminder not found" });
        return;
      }
      if (remove) res.status(204).end();
      else res.json(result);
    };
  router.patch("/reminders/:id", validate(patch), change(false));
  router.delete("/reminders/:id", change(true));
  router.post("/dispute/evidence-pack", validate(evidence), async (_, res) => {
    const b = evidence.parse(res.locals.body),
      uid: string = res.locals.userId;
    const tx = await store.transaction(uid, b.utr_rrn);
    if (!tx || Number(tx.amount_inr) !== b.amount_inr) {
      res.status(404).json({ error: "No matching transaction" });
      return;
    }
    if (b.issue === "ESCALATION" && !b.priorComplaintConfirmed) {
      res.status(400).json({
        error: "Confirm prior complaint and check escalation eligibility",
      });
      return;
    }
    const owner_entity = (
      {
        UNAUTHORIZED: "NCRP_1930",
        MERCHANT: "PPSL",
        TRANSFER: "PSP_BANK",
        ESCALATION: "RB_IOS",
      } as const
    )[b.issue];
    const evidence_json = {
      utr_rrn: tx.utr_rrn,
      amount_inr: tx.amount_inr,
      timestamp: tx.created_at,
      status: tx.status,
      refund_reference:
        b.refund_reference ?? (store.demo ? "DEMO-RF-850" : null),
      refund_source: b.refund_reference
        ? "USER_UNVERIFIED"
        : store.demo
          ? "DEMO"
          : "UNAVAILABLE",
      issue: b.issue,
      timeline: [
        { event: "TRANSACTION_CREATED", at: tx.created_at },
        { event: "DRAFT_CREATED", at: new Date().toISOString() },
      ],
    };
    const id = await store.draft(uid, {
      transaction_id: tx.id,
      owner_entity,
      evidence_json,
    });
    res.status(201).json({
      id,
      demo: store.demo,
      status: "DRAFT",
      owner_entity,
      evidence_json,
      shared: false,
      requiresShareConfirmation: true,
      note: "Suggested route only. Eligibility and timelines depend on the responsible entity. No refund, freeze or FIR is guaranteed.",
    });
  });
  app.use("/api", router);
  app.use((_, res) => {
    res.status(404).json({ error: "Route not found" });
  });
  app.use(handleErrors);
  return app;
}
