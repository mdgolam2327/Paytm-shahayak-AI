import type { RequestHandler } from "express";
import type { ZodType } from "zod";
export function validate<T>(
  schema: ZodType<T>,
  target: "body" | "query" = "body",
): RequestHandler {
  return (req, res, next) => {
    const parsed = schema.safeParse(req[target]);
    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid " + target,
        issues: parsed.error.issues.map((i) => ({
          path: i.path,
          code: i.code,
        })),
      });
      return;
    }
    res.locals[target] = parsed.data;
    next();
  };
}
