import { randomUUID } from "node:crypto";
import { it, expect } from "vitest";
import request from "supertest";
import { parseEnv } from "../config/env.js";
import { createApp } from "../routes/app.js";
const fixture = () => request(createApp(parseEnv({})));
it("handles local opt-in, retry and revocation before cache access", async () => {
  const api = fixture();
  await api.get("/api/health").expect(200);
  const { body } = await api.get("/api/consent").expect(200);
  expect(body).toHaveLength(4);
  const key = randomUUID();
  const voice = () =>
    api
      .post("/api/voice/parse-intent")
      .set("Idempotency-Key", key)
      .send({ text: "₹10 to Ramu" });
  const grant = (is_granted: boolean) =>
    api
      .patch("/api/consent")
      .send({ purpose: "voice_assistant", is_granted })
      .expect(200);
  await voice().expect(403);
  await grant(true);
  await api.post("/api/voice/parse-intent").send({ text: "hello" }).expect(400);
  const initial = await voice().expect(200);
  expect(initial.body.intent).toBe("PAY_CONTACT");
  await voice().expect(200, initial.body);
  await grant(false);
  await voice().expect(403);
});
it("validates scans and evaluates localized risk", async () => {
  const api = fixture();
  for (const purpose of ["doc_scan", "fraud_shield"])
    await api
      .patch("/api/consent")
      .send({ purpose, is_granted: true })
      .expect(200);
  const doc = await api
    .post("/api/document/extract-and-verify")
    .send({ text: "demo@ptsbi ₹100" })
    .expect(200);
  expect(doc.body.amount).toBe(100);
  const risk = await api
    .post("/api/risk/evaluate")
    .send({
      amountInr: 100,
      newPayee: true,
      verified: false,
      collect: true,
      vpa: "demo@ptsbi",
      locale: "bn-IN",
    })
    .expect(200);
  expect(risk.body).toMatchObject({ score: 45, detectedLocale: "bn-IN" });
});
it("returns only aggregates, validates range and does not auto-save suggestions", async () => {
  const api = fixture();
  await api.get("/api/merchant/analytics-deep?days=366").expect(400);
  const { body } = await api
    .get("/api/merchant/analytics-deep?days=365")
    .expect(200);
  expect(body.daily).toHaveLength(365);
  expect(JSON.stringify(body)).not.toMatch(
    /user_id|payee_vpa|utr_rrn|mobile|account_number/,
  );
  expect(body.suggestions.length).toBeGreaterThan(0);
  const weekly = await api.get("/api/merchant/net-acceptance").expect(200);
  expect(weekly.body).toMatchObject({ eligibleFees: 0, mdrMode: "DEFERRED" });
  const answer = await api
    .post("/api/merchant/analyst-chat")
    .send({ message: "Profit/Loss Forecast", days: 7 })
    .expect(200);
  expect(answer.body.answer).toContain(
    String(answer.body.analytics.forecast.baseline.profitLossInr),
  );
  expect(answer.body.analytics.totals.gmv).toBe(weekly.body.gmv);
  await api.get("/api/reminders").expect(200, []);
});
it("creates, reads, edits and deletes reminders", async () => {
  const api = fixture();
  const { body } = await api
    .post("/api/reminders")
    .send({
      title: "Restock tea",
      category: "RESTOCK",
      due_at: "2027-01-02T10:00:00Z",
    })
    .expect(201);
  const url = "/api/reminders/" + body.id;
  await api.get("/api/reminders").expect(200, [body]);
  await api.patch(url).send({ user_id: randomUUID() }).expect(400);
  await api
    .patch(url)
    .send({ status: "DONE" })
    .expect(200, { ...body, status: "DONE" });
  await api.delete(url).expect(204);
  await api.delete(url).expect(404);
});
it("requires an exact dispute match and creates unshared drafts", async () => {
  const api = fixture();
  const create = (opts: object) =>
    api.post("/api/dispute/evidence-pack").send({
      consent: true,
      issue: "TRANSFER",
      utr_rrn: "612345678901",
      amount_inr: 850,
      ...opts,
    });
  await create({ consent: false }).expect(400);
  await create({ amount_inr: 100 }).expect(404);
  await create({ issue: "ESCALATION" }).expect(400);
  for (const [issue, owner_entity] of Object.entries({
    TRANSFER: "PSP_BANK",
    MERCHANT: "PPSL",
    ESCALATION: "RB_IOS",
    UNAUTHORIZED: "NCRP_1930",
  })) {
    const { body } = await create({
      issue,
      priorComplaintConfirmed: true,
    }).expect(201);
    expect(body).toMatchObject({
      owner_entity,
      status: "DRAFT",
      shared: false,
      evidence_json: { status: "REFUNDED", refund_reference: "DEMO-RF-850" },
    });
  }
});
it("requires verified identity in configured mode", async () => {
  const api = request(
    createApp(
      parseEnv({
        SUPABASE_URL: "https://example.test",
        SUPABASE_SERVICE_ROLE_KEY: "test",
      }),
    ),
  );
  await api.get("/api/reminders").expect(401);
});
