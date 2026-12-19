import dotenv from "dotenv";
import { z } from "zod";
import { fileURLToPath } from "node:url";
dotenv.config({
  path: fileURLToPath(new URL("../../.env", import.meta.url)),
  quiet: true,
});
const providers = z.enum([
  "gemini",
  "openrouter",
  "cloudflare",
  "nvidia",
  "gpt_oss",
]);
const split = (s: string) => s.split(",").map((k) => k.trim());
const keys = z
  .string()
  .default("")
  .transform((s) => (s ? split(s) : []))
  .pipe(
    z.array(z.string().regex(/^[^\s,]+$/)).transform((a) => [...new Set(a)]),
  );
const model = z.string().trim().default("");
const origin = z.string().refine((s) => {
  try {
    const u = new URL(s);
    return /^https?:$/.test(u.protocol) && u.origin === s;
  } catch {
    return false;
  }
});
const schema = z
  .object({
    NODE_ENV: z
      .enum(["production", "development", "test"])
      .default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    CORS_ORIGIN: z
      .string()
      .default("http://localhost:5173")
      .transform(split)
      .pipe(z.array(origin)),
    SUPABASE_URL: z.union([z.literal(""), origin]).default(""),
    SUPABASE_SERVICE_ROLE_KEY: z.string().regex(/^\S*$/).default(""),
    AI_PROVIDER_ORDER: z
      .string()
      .default(providers.options.join(","))
      .transform(split)
      .pipe(z.array(providers).refine((a) => a.length === new Set(a).size)),
    AI_MAX_REQUESTS_PER_HOUR: z.coerce.number().int().positive().default(100),
    GEMINI_API_KEYS: keys,
    GEMINI_MODEL: model,
    OPENROUTER_API_KEYS: keys,
    OPENROUTER_MODEL: model,
    CLOUDFLARE_ACCOUNT_ID: z
      .string()
      .regex(/^(?:[0-9a-f]{32})?$/i)
      .default(""),
    CLOUDFLARE_API_KEYS: keys,
    CLOUDFLARE_MODEL: model,
    NVIDIA_API_KEYS: keys,
    NVIDIA_NIM_MODEL: model,
    GPT_OSS_API_KEYS: keys,
    GPT_OSS_MODEL: model,
    MDR_FRAMEWORK_LIVE: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
    MDR_EFFECTIVE_FROM: z.union([z.literal(""), z.iso.date()]).default(""),
  })
  .refine(
    (e) =>
      !!e.SUPABASE_URL === !!e.SUPABASE_SERVICE_ROLE_KEY &&
      (e.NODE_ENV !== "production" || e.SUPABASE_URL.startsWith("https://")),
    { path: ["SUPABASE_URL"] },
  )
  .refine((e) => !e.MDR_FRAMEWORK_LIVE || !!e.MDR_EFFECTIVE_FROM, {
    path: ["MDR_EFFECTIVE_FROM"],
  });
export function parseEnv(raw: NodeJS.ProcessEnv) {
  const r = schema.safeParse(raw);
  if (!r.success)
    throw new Error(
      "Invalid configuration: " +
        r.error.issues.map((i) => i.path.join(".")).join(", "),
    );
  return r.data;
}
export const env = parseEnv(process.env);
