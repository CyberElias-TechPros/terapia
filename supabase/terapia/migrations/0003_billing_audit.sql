-- Terapia 0003 — subscriptions, payments, audit trail
-- docs/04-database-design.md §B

-- ---------- billing (separate from AceMinds Paystack account usage) ----------

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_code text not null check (plan_code in ('free', 'basic', 'premium')),
  status text not null default 'active' check (status in ('active', 'past_due', 'cancelled', 'expired')),
  provider text not null default 'paystack',
  provider_subscription_id text unique,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_user_idx on public.subscriptions(user_id, status);

create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reference text not null unique,          -- webhook idempotency
  amount_kobo int not null check (amount_kobo >= 0),
  currency text not null default 'NGN',
  plan_code text not null,
  status text not null default 'pending' check (status in ('pending', 'success', 'failed', 'refunded')),
  provider_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payment_transactions_user_idx on public.payment_transactions(user_id, created_at desc);

-- ---------- audit trail (privileged actions) ----------

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,                          -- auth.users id or null for service role
  action text not null,                   -- e.g. 'content.publish', 'consent.withdraw'
  entity text not null,                   -- table name
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_entity_idx on public.audit_logs(entity, created_at desc);
create index audit_logs_actor_idx on public.audit_logs(actor_id, created_at desc);

-- ---------- triggers ----------

create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();
create trigger payment_transactions_updated_at before update on public.payment_transactions
  for each row execute function public.set_updated_at();

-- ---------- RLS ----------

alter table public.subscriptions enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.audit_logs enable row level security;

create policy "subscriptions_read_own" on public.subscriptions
  for select using (user_id = auth.uid());
-- writes happen via service role (Paystack webhook / edge functions)

create policy "payments_read_own" on public.payment_transactions
  for select using (user_id = auth.uid());

create policy "audit_admin_read" on public.audit_logs
  for select using (public.is_admin());
create policy "audit_admin_insert" on public.audit_logs
  for insert with check (public.is_admin());
-- service role bypasses RLS for webhook-driven writes
