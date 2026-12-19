import { randomUUID } from "node:crypto";
import express from "express";
import request from "supertest";
import { expect, it } from "vitest";
import { z } from "zod";
import { parseEnv } from "../config/env.js";
import { installSecurity, handleErrors } from "../middleware/security.js";
import { validate } from "../middleware/validate.js";
import { idempotency } from "../middleware/idempotency.js";
it("validates settings without printing secrets", () => {
  expect(parseEnv({}).MDR_FRAMEWORK_LIVE).toBe(false);
  expect(
    parseEnv({
      GEMINI_API_KEYS: "one, two,one",
      CORS_ORIGIN: "https://a.test, https://b.test",
    }),
  ).toMatchObject({
    GEMINI_API_KEYS: ["one", "two"],
    CORS_ORIGIN: ["https://a.test", "https://b.test"],
  });
  for (const bad of [
    { PORT: "0" },
    { CORS_ORIGIN: "*" },
    { NODE_ENV: "production" },
    { MDR_FRAMEWORK_LIVE: "true" },
    { MDR_FRAMEWORK_LIVE: "yes" },
    { AI_PROVIDER_ORDER: "unknown" },
    { AI_MAX_REQUESTS_PER_HOUR: "0" },
  ])
    expect(() => parseEnv(bad)).toThrow();
  expect(() => parseEnv({ SUPABASE_SERVICE_ROLE_KEY: "private" })).toThrow(
    /^Invalid configuration: SUPABASE_URL$/,
  );
});
function fixture(limit = 100, ttl = 60000) {
  const app = express();
  installSecurity(app, ["https://app.test"], limit);
  let count = 0;
  let user = "first";
  app.get(
    "/days",
    validate(
      z.strictObject({ days: z.coerce.number().int().min(7).max(365) }),
      "query",
    ),
    (_, res) => {
      res.json(res.locals.query);
    },
  );
  app.post(
    "/intent",
    (_, res, next) => {
      res.locals.userId = user;
      next();
    },
    validate(z.strictObject({ text: z.string().min(1) })),
    idempotency(ttl),
    async (_, res) => {
      const id = ++count;
      await new Promise((resolve) => setTimeout(resolve, 20));
      res.status(201).json({ id });
    },
  );
  app.use(handleErrors);
  return {
    api: request(app),
    changeUser: (id: string) => {
      user = id;
    },
  };
}
it("enforces origins, security headers and rate limits", async () => {
  const { api } = fixture(1);
  await api
    .get("/days?days=7")
    .set("Origin", "https://app.test.invalid")
    .expect(403);
  await api
    .get("/days?days=7")
    .set("Origin", "https://app.test")
    .expect("Access-Control-Allow-Origin", "https://app.test")
    .expect("X-Content-Type-Options", "nosniff")
    .expect(200, { days: 7 });
  await api.get("/days?days=7").expect(429);
});
it("rejects invalid query, malformed, oversized and unexpected bodies", async () => {
  const { api } = fixture();
  await api.get("/days?days=366").expect(400);
  await api.post("/intent").type("json").send("{").expect(400);
  await api
    .post("/intent")
    .send({ text: "a".repeat(65536) })
    .expect(413);
  await api.post("/intent").send({ text: 1 }).expect(400);
  await api.post("/intent").send({ text: "pay" }).expect(400);
});
it("replays for same owner only and detects changed payload", async () => {
  const { api, changeUser } = fixture();
  const key = randomUUID();
  const send = (text = "pay") =>
    api.post("/intent").set("Idempotency-Key", key).send({ text });
  await send().expect(201, { id: 1 });
  await send().expect(201, { id: 1 });
  await send("different").expect(409);
  changeUser("second");
  await send().expect(201, { id: 2 });
  changeUser("");
  await send().expect(401);
});
it("reserves a key synchronously and expires cached responses", async () => {
  const { api } = fixture(30, 50);
  const key = randomUUID();
  const send = () =>
    api.post("/intent").set("Idempotency-Key", key).send({ text: "pay" });
  const replies = await Promise.all([send(), send()]);
  expect(replies.map((r) => r.status).sort()).toEqual([201, 409]);
  await new Promise((resolve) => setTimeout(resolve, 80));
  await send().expect(201, { id: 2 });
});
