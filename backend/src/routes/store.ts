import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { RequestHandler } from "express";
import { z } from "zod";
import { category } from "../ai/actionRouter.js";
import { unsafe } from "../ai/language.js";
import type { env } from "../config/env.js";
export const purpose = z.enum([
  "voice_assistant",
  "doc_scan",
  "fraud_shield",
  "weekly_check",
]);
export const consent = z.strictObject({ purpose, is_granted: z.boolean() });
export const reminder = z.strictObject({
  title: z
    .string()
    .trim()
    .min(1)
    .max(150)
    .refine((s) => !unsafe(s) && !/\d{6,}/.test(s)),
  category,
  due_at: z.iso.datetime({ offset: true }),
  source: z.enum(["USER", "AI_SUGGESTED"]).default("USER"),
});
export const patch = reminder
  .omit({ source: true })
  .extend({ status: z.enum(["PENDING", "DONE", "DISMISSED"]) })
  .partial()
  .refine((v) => Object.keys(v).length > 0);
type Reminder = z.infer<typeof reminder> & {
  id: string;
  created_at: string;
  status: "PENDING" | "DONE" | "DISMISSED";
};
type Consent = z.infer<typeof consent>;
type Transaction = {
  id: string;
  utr_rrn: string;
  amount_inr: number;
  created_at: string;
  status: string;
};
export const demoTransaction: Transaction = {
  id: "10000000-0000-4000-8000-000000000001",
  utr_rrn: "612345678901",
  amount_inr: 850,
  created_at: "2026-01-12T10:00:00Z",
  status: "REFUNDED",
};
export const evidence = z.strictObject({
  consent: z.literal(true),
  utr_rrn: z.string().regex(/^[A-Za-z0-9-]{6,64}$/),
  amount_inr: z.number().positive(),
  issue: z.enum(["UNAUTHORIZED", "MERCHANT", "TRANSFER", "ESCALATION"]),
  priorComplaintConfirmed: z.boolean().default(false),
  refund_reference: z
    .string()
    .regex(/^[A-Za-z0-9-]{4,64}$/)
    .optional(),
});
type Pack = {
  transaction_id: string;
  owner_entity: string;
  evidence_json: Record<string, unknown>;
};
const demoUser = "10000000-0000-4000-8000-000000000002";
function checked<T>(result: { error: unknown; data: T }) {
  if (result.error) throw new Error("Storage operation failed");
  return result.data;
}
export class Store {
  private db: SupabaseClient | null;
  private permissions = new Map<string, boolean>();
  private items = new Map<string, Reminder>();
  private packs = new Map<string, Pack>();
  constructor(config: typeof env) {
    this.db = config.SUPABASE_URL
      ? createClient(config.SUPABASE_URL, config.SUPABASE_SERVICE_ROLE_KEY, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;
  }
  get demo() {
    return !this.db;
  }
  authenticate: RequestHandler = async (req, res, next) => {
    if (!this.db) {
      res.locals.userId = demoUser;
      res.set("X-Rakshak-Mode", "single-user-demo");
      next();
      return;
    }
    const token = req.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    const user = token ? (await this.db.auth.getUser(token)).data.user : null;
    if (!user) {
      res.status(401).json({ error: "Sign in required" });
      return;
    }
    res.locals.userId = user.id;
    next();
  };
  async consents(uid: string) {
    const rows: Consent[] = this.db
      ? (checked(
          await this.db
            .from("consent_ledger")
            .select("purpose,is_granted")
            .eq("user_id", uid),
        ) ?? [])
      : [];
    return purpose.options.map((p) => ({
      purpose: p,
      is_granted: this.db
        ? (rows.find((r) => r.purpose === p)?.is_granted ?? false)
        : (this.permissions.get(p) ?? false),
    }));
  }
  async setConsent(uid: string, value: Consent) {
    if (this.db)
      checked(
        await this.db
          .from("consent_ledger")
          .upsert(
            { ...value, user_id: uid },
            { onConflict: "user_id,purpose" },
          ),
      );
    else this.permissions.set(value.purpose, value.is_granted);
    return value;
  }
  async list(uid: string): Promise<Reminder[]> {
    if (this.db)
      return (
        checked(
          await this.db
            .from("reminders")
            .select("id,title,category,due_at,status,source,created_at")
            .eq("user_id", uid)
            .order("due_at"),
        ) ?? []
      );
    return [...this.items.values()].sort(
      (a, b) => Date.parse(a.due_at) - Date.parse(b.due_at),
    );
  }
  async add(uid: string, value: z.infer<typeof reminder>) {
    const row: Reminder = {
      ...value,
      id: randomUUID(),
      status: "PENDING",
      created_at: new Date().toISOString(),
    };
    if (this.db)
      checked(await this.db.from("reminders").insert({ ...row, user_id: uid }));
    else this.items.set(row.id, row);
    return row;
  }
  async change(uid: string, id: string, value?: z.infer<typeof patch>) {
    if (this.db) {
      const t = this.db.from("reminders");
      return checked(
        await (value ? t.update(value) : t.delete())
          .eq("user_id", uid)
          .eq("id", id)
          .select("id,title,category,due_at,status,source,created_at")
          .maybeSingle(),
      );
    }
    const current = this.items.get(id);
    if (!current) return null;
    if (!value) {
      this.items.delete(id);
      return current;
    }
    const updated = Object.assign({}, current, value);
    this.items.set(id, updated);
    return updated;
  }
  async activity(uid:string){
    if(!this.db)return null;
    const {data,error,count}=await this.db.from("transactions").select("status,amount_inr,fee_inr",{count:"exact"}).eq("user_id",uid).gte("created_at",new Date(Date.now()-604800000).toISOString()).lte("created_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(1000);
    if(error||!data)throw Error("Activity unavailable");
    const n=(status:string)=>data.filter(r=>r.status===status).length;
    const total=(key:"amount_inr"|"fee_inr")=>data.reduce((a,r)=>a+(r.status==="SUCCESS"?Math.round(Number(r[key])*100):0),0)/100;
    return {pending:n("PENDING"),failed:n("FAILED"),refunded:n("REFUNDED"),success:total("amount_inr"),fees:total("fee_inr"),partial:count===null||count>data.length}
  }
  async transaction(uid: string, rrn: string): Promise<Transaction | null> {
    if (!this.db)
      return rrn === demoTransaction.utr_rrn ? demoTransaction : null;
    return checked(
      await this.db
        .from("transactions")
        .select("id,utr_rrn,amount_inr,status,created_at")
        .eq("user_id", uid)
        .eq("utr_rrn", rrn)
        .maybeSingle(),
    );
  }
  async draft(uid: string, pack: Pack) {
    const id = randomUUID();
    if (this.db)
      checked(
        await this.db
          .from("dispute_packs")
          .insert({ ...pack, id, user_id: uid }),
      );
    else this.packs.set(id, pack);
    return id;
  }
}
