import express, { type Express, type ErrorRequestHandler } from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
export function installSecurity(
  app: Express,
  origins = env.CORS_ORIGIN,
  limit = 100,
) {
  app.disable("x-powered-by");
  app.use(helmet());
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    const origin = req.get("Origin");
    if (origin !== undefined && !origins.includes(origin)) {
      res.status(403).json({ error: "Origin denied" });
      return;
    }
    next();
  });
  app.use(
    cors({
      origin: origins,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key"],
    }),
  );
  app.use(
    rateLimit({
      windowMs: 60000,
      limit,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      message: { error: "Too many requests" },
    }),
  );
  app.use(express.json({ limit: "64kb", inflate: false }));
}
export const handleErrors: ErrorRequestHandler = (
  err: unknown,
  _req,
  res,
  next,
) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  const status =
    err && typeof err === "object" && "status" in err ? err.status : null;
  const code =
    status === 413 || status === 415 || status === 400 ? status : 500;
  res.status(code).json({
    error:
      code === 413
        ? "Body too large"
        : code === 500
          ? "Internal error"
          : "Invalid request",
  });
};
