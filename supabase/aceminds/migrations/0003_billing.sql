-- ============================================================
-- AceMinds 0003 — plans, subscriptions, Paystack transactions
-- Entitlements are enforced server-side only (never a frontend boolean).
-- ============================================================
create table plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,            -- free | basic | premium
  name text not null,
  price_kobo int not null default 0 check (price_kobo >= 0), -- Paystack amounts in kobo
  currency text not null default 'NGN',
  duration_days int not null check (duration_days > 0),
  entitlements jsonb not null default '{}',
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id uuid not null references plans (id) on delete restrict,
  status text not null default 'active'
    check (status in ('active', 'trialing', 'past_due', 'cancelled', 'expired')),
  started_at timestamptz not null default now(),
  current_period_end timestamptz not null,
  cancel_at_period_end boolean not null default false,
  paystack_subscription_code text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_user_idx on subscriptions (user_id, status);

create table payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reference text not null unique,       -- idempotency key from Paystack
  amount_kobo int not null check (amount_kobo >= 0),
  currency text not null default 'NGN',
  status text not null default 'pending'
    check (status in ('pending', 'success', 'failed', 'refunded')),
  plan_id uuid references plans (id) on delete set null,
  provider text not null default 'paystack',
  raw jsonb not null default '{}',
  created_at timestamptz not null default now(),
  verified_at timestamptz
);

create index payment_transactions_user_idx on payment_transactions (user_id, created_at desc);

create trigger subscriptions_set_updated_at
  before update on subscriptions
  for each row execute function set_updated_at();

-- Server-side entitlement check (used by Edge Functions and gated endpoints)
create or replace function has_active_subscription(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from subscriptions
    where user_id = p_user_id
      and status in ('active', 'trialing')
      and current_period_end > now()
  );
$$;

revoke all on function has_active_subscription(uuid) from public;
grant execute on function has_active_subscription(uuid) to authenticated, service_role;

-- ============================================================
-- RLS
-- ============================================================
alter table plans enable row level security;
alter table subscriptions enable row level security;
alter table payment_transactions enable row level security;

create policy plans_select_active on plans
  for select to anon, authenticated using (active or is_admin());
create policy plans_admin on plans
  for all to authenticated using (is_admin()) with check (is_admin());

-- Users read their own subscriptions; writes happen in payment webhooks
-- (service role) only.
create policy subscriptions_select_own on subscriptions
  for select to authenticated using (user_id = auth.uid() or is_admin());

create policy transactions_select_own on payment_transactions
  for select to authenticated using (user_id = auth.uid() or is_admin());
