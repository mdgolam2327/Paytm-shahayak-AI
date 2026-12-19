import { createHash } from "node:crypto";
import type { RequestHandler } from "express";
import { z } from "zod";
type Entry = { digest: string; reply?: { status: number; json: string } };
// Mount after authentication and validation, on JSON response routes only.
export function idempotency(ttlMs = 60000, capacity = 1000): RequestHandler {
  const cache = new Map<string, Entry>();
  return (req, res, next) => {
    const uuid = z.uuid().safeParse(req.get("Idempotency-Key"));
    if (!uuid.success) {
      res.status(400).json({ error: "UUID Idempotency-Key required" });
      return;
    }
    const owner: unknown = res.locals.userId;
    if (typeof owner !== "string" || !owner) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    const key = JSON.stringify([owner, uuid.data.toLowerCase()]);
    const digest = createHash("sha256")
      .update(
        JSON.stringify([
          req.method,
          req.originalUrl,
          res.locals.body ?? req.body,
        ]),
      )
      .digest("hex");
    const existing = cache.get(key);
    if (existing) {
      if (existing.digest !== digest || !existing.reply) {
        res.status(409).json({
          error:
            existing.digest !== digest
              ? "Key reused with different input"
              : "Request in progress",
        });
        return;
      }
      res.status(existing.reply.status).type("json").send(existing.reply.json);
      return;
    }
    if (cache.size >= capacity) {
      res.status(503).json({ error: "Retry later" });
      return;
    }
    const entry: Entry = { digest };
    cache.set(key, entry);
    const expire = () => setTimeout(() => cache.delete(key), ttlMs).unref();
    res.once("close", expire);
    const send = res.json.bind(res);
    res.json = (body: unknown) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const json = JSON.stringify(body);
        if (json && Buffer.byteLength(json) <= 32768)
          entry.reply = { status: res.statusCode, json };
      }
      return send(body);
    };
    next();
  };
}
