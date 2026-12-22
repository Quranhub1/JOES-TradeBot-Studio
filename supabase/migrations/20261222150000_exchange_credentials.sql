create table if not exists public.exchange_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('binance','bybit')),
  api_key_ciphertext text not null,
  api_secret_ciphertext text not null,
  testnet boolean not null default true check (testnet = true),
  enabled boolean not null default false check (enabled = false),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

alter table public.exchange_credentials enable row level security;
revoke all on public.exchange_credentials from public, anon, authenticated;
grant select, insert, update, delete on public.exchange_credentials to service_role;
