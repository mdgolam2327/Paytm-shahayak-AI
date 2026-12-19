-- Initial migration for an empty Supabase project.
begin;
create table public.consent_ledger (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 purpose text not null check (purpose in ('voice_assistant','doc_scan','fraud_shield','weekly_check')),
 is_granted boolean not null default false,
 updated_at timestamptz not null default now(),
 unique(user_id,purpose)
);
create function public.stamp_consent() returns trigger language plpgsql set search_path = '' as $$
begin
 new.updated_at := clock_timestamp();
 return new;
end $$;
create trigger consent_time before insert or update on public.consent_ledger
for each row execute function public.stamp_consent();

create table public.transactions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id),
 merchant_id uuid,
 utr_rrn text unique check (length(trim(utr_rrn)) between 1 and 64),
 payee_vpa text not null,
 verified_name text not null,
 amount_inr numeric(14,2) not null check (amount_inr > 0 and amount_inr <> 'NaN'::numeric),
 fee_inr numeric(14,2) not null default 0 check (fee_inr between 0 and amount_inr),
 status text not null default 'PENDING' check (status in ('PENDING','SUCCESS','FAILED','REFUNDED')),
 risk_score smallint not null check (risk_score between 0 and 100),
 idempotency_key uuid not null unique,
 created_at timestamptz not null default now(),
 unique(user_id,id)
);
create table public.dispute_packs (
 id uuid primary key default gen_random_uuid(),
 transaction_id uuid not null,
 user_id uuid not null references auth.users(id),
 owner_entity text not null check(owner_entity in ('PSP_BANK','PPSL','NCRP_1930','RB_IOS')),
 evidence_json jsonb not null check(jsonb_typeof(evidence_json)='object'),
 status text not null default 'DRAFT' check(status in ('DRAFT','SHARED','CLOSED')),
 created_at timestamptz not null default now(),
 foreign key(user_id,transaction_id) references public.transactions(user_id,id)
);
create table public.reminders (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 150),
 category text not null check(category in ('RESTOCK','BILL','SETTLEMENT','DISPUTE','CUSTOM')),
 due_at timestamptz not null,
 source text not null check(source in ('AI_SUGGESTED','USER')),
 status text not null default 'PENDING' check(status in ('PENDING','DONE','DISMISSED')),
 created_at timestamptz not null default now()
);
create index reminders_owner_due on public.reminders(user_id,due_at);
create index transactions_owner_time on public.transactions(user_id,created_at);
create index disputes_owner on public.dispute_packs(user_id,transaction_id);

alter table public.consent_ledger enable row level security;
alter table public.transactions enable row level security;
alter table public.dispute_packs enable row level security;
alter table public.reminders enable row level security;
revoke all on public.consent_ledger,public.transactions,public.dispute_packs,public.reminders from public,anon,authenticated;
grant select on public.consent_ledger,public.transactions,public.dispute_packs,public.reminders to authenticated;
grant insert(user_id,purpose,is_granted),update(is_granted) on public.consent_ledger to authenticated;
grant insert(user_id,title,category,due_at,source),update(title,category,due_at,status),delete on public.reminders to authenticated;
grant select,insert,update,delete on public.consent_ledger,public.transactions,public.dispute_packs,public.reminders to service_role;
create policy own_consent on public.consent_ledger for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy own_reminders on public.reminders for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy own_transactions on public.transactions for select to authenticated using ((select auth.uid())=user_id);
create policy own_disputes on public.dispute_packs for select to authenticated using ((select auth.uid())=user_id);
commit;
