import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
it("applies the migration and isolates two authenticated users", async () => {
  const db = new PGlite();
  const a = "00000000-0000-4000-8000-000000000001";
  const b = "00000000-0000-4000-8000-000000000002";
  try {
    await db.exec(`
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('${a}'),('${b}');
create function auth.uid() returns uuid language sql stable as $$select current_setting('test.uid')::uuid$$;
grant usage on schema auth to authenticated;`);
    await db.exec(
      readFileSync(
        new URL("../../supabase/schema.sql", import.meta.url),
        "utf8",
      ),
    );
    await db.exec(
      `insert into transactions(id,user_id,payee_vpa,verified_name,amount_inr,risk_score,idempotency_key) values ('${a}','${a}','demo@ptyes','Demo',10,0,gen_random_uuid())`,
    );
    const pack = (id: string) =>
      db.exec(
        `insert into dispute_packs(user_id,transaction_id,owner_entity,evidence_json) values ('${id}','${a}','PSP_BANK','{}')`,
      );
    await expect(pack(b)).rejects.toThrow(/foreign key/);
    await pack(a);
    await db.exec(`set role authenticated; set test.uid='${a}';
insert into consent_ledger(user_id,purpose,is_granted) values ('${a}','doc_scan',true);
update consent_ledger set is_granted=false;
insert into reminders(user_id,title,category,due_at,source) values ('${a}','Tea','RESTOCK',now(),'USER');`);
    await expect(
      db.exec("update transactions set status='SUCCESS'"),
    ).rejects.toThrow(/permission denied/);
    for (const uid of [a, b]) {
      await db.exec(`set test.uid='${uid}'`);
      for (const table of [
        "transactions",
        "dispute_packs",
        "consent_ledger",
        "reminders",
      ]) {
        expect((await db.query("select * from " + table)).rows).toHaveLength(
          uid === a ? 1 : 0,
        );
      }
    }
    await expect(
      db.exec(
        `insert into consent_ledger(user_id,purpose) values ('${a}','weekly_check')`,
      ),
    ).rejects.toThrow(/row-level security/);
  } finally {
    await db.close();
  }
}, 30000);
