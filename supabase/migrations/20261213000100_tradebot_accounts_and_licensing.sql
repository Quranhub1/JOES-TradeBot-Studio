-- JOES TradeBot Studio: account, configuration, licensing and audit foundation.
-- Apply only to the intended Supabase project after reviewing its existing schema.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bot_configs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  strategy_key text not null check (strategy_key in ('trend', 'mean', 'breakout')),
  market_symbol text not null check (char_length(market_symbol) between 1 and 32),
  timeframe text not null check (timeframe in ('5m', '15m', '1h', '4h', '1d')),
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  mode text not null default 'paper' check (mode = 'paper'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bot_configs_user_created_idx
  on public.bot_configs (user_id, created_at desc);

create table if not exists public.licenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete restrict,
  plan_key text not null check (plan_key in ('starter', 'professional', 'business')),
  purchase_type text not null check (purchase_type in ('monthly', 'lifetime')),
  status text not null default 'pending'
    check (status in ('pending', 'active', 'past_due', 'canceled', 'expired', 'refunded')),
  starts_at timestamptz,
  ends_at timestamptz,
  provider text not null default 'stripe',
  provider_customer_id text,
  provider_subscription_id text,
  provider_checkout_session_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create index if not exists licenses_user_status_idx
  on public.licenses (user_id, status);

-- Written only by trusted server-side payment webhook code.
create table if not exists public.billing_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null,
  event_type text not null,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);

-- Internal audit trail. Do not expose writes to browser clients.
create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  actor_type text not null check (actor_type in ('customer', 'admin', 'system', 'webhook')),
  action text not null,
  entity_type text,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists audit_events_user_created_idx
  on public.audit_events (user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.bot_configs enable row level security;
alter table public.licenses enable row level security;
alter table public.billing_events enable row level security;
alter table public.audit_events enable row level security;

-- Explicit table grants are required on newer Supabase projects where public
-- schema tables are not automatically exposed through the Data API.
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.bot_configs to authenticated;
grant select on public.licenses to authenticated;
revoke all on public.billing_events from anon, authenticated;
revoke all on public.audit_events from anon, authenticated;

create policy "Customers can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Customers can create their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "Customers can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Customers can manage their own paper configurations"
  on public.bot_configs for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Customers can read their own licences"
  on public.licenses for select to authenticated
  using ((select auth.uid()) = user_id);

-- No client policies for billing_events or audit_events:
-- trusted server-side code using a secret key handles those tables.
