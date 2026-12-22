create table if not exists public.paper_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Paper account',
  starting_balance numeric(20,8) not null check (starting_balance >= 100 and starting_balance <= 10000000),
  cash_balance numeric(20,8) not null,
  max_risk_pct numeric(5,2) not null default 1.00 check (max_risk_pct between 0.25 and 3.00),
  max_daily_drawdown_pct numeric(5,2) not null default 3.00 check (max_daily_drawdown_pct between 1 and 20),
  max_open_positions integer not null default 3 check (max_open_positions between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.paper_positions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.paper_accounts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  client_order_id uuid not null unique,
  provider text not null check (provider in ('binance','bybit')),
  symbol text not null,
  side text not null default 'long' check (side = 'long'),
  quantity numeric(30,12) not null check (quantity > 0),
  entry_price numeric(30,12) not null check (entry_price > 0),
  stop_loss numeric(30,12) not null check (stop_loss > 0 and stop_loss < entry_price),
  take_profit numeric(30,12),
  status text not null default 'open' check (status in ('open','closed')),
  exit_price numeric(30,12),
  realized_pnl numeric(30,12),
  opened_at timestamptz not null default now(),
  closed_at timestamptz
);

create index if not exists paper_accounts_user_created_idx on public.paper_accounts(user_id, created_at desc);
create index if not exists paper_positions_user_status_idx on public.paper_positions(user_id, status, opened_at desc);

create table if not exists public.paper_trades (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.paper_accounts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  position_id uuid not null references public.paper_positions(id) on delete cascade,
  action text not null check (action in ('open','close')),
  provider text not null check (provider in ('binance','bybit')),
  symbol text not null,
  quantity numeric(30,12) not null,
  price numeric(30,12) not null,
  realized_pnl numeric(30,12),
  created_at timestamptz not null default now()
);
create index if not exists paper_trades_account_created_idx on public.paper_trades(account_id, created_at desc);

alter table public.paper_accounts enable row level security;
alter table public.paper_positions enable row level security;
alter table public.paper_trades enable row level security;
revoke all on public.paper_accounts, public.paper_positions, public.paper_trades from anon, authenticated;
grant select, insert, update, delete on public.paper_accounts, public.paper_positions, public.paper_trades to service_role;

create or replace function public.paper_open_position(
  p_user_id uuid, p_account_id uuid, p_client_order_id uuid, p_provider text,
  p_symbol text, p_quantity numeric, p_entry_price numeric, p_stop_loss numeric, p_take_profit numeric default null
) returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare
  a public.paper_accounts%rowtype;
  existing public.paper_positions%rowtype;
  position_id uuid;
  daily_loss numeric;
  risk_amount numeric;
begin
  select * into existing from public.paper_positions where client_order_id = p_client_order_id;
  if found then
    if existing.user_id <> p_user_id or existing.account_id <> p_account_id then raise exception 'Idempotency key already used'; end if;
    return to_jsonb(existing);
  end if;
  select * into a from public.paper_accounts where id = p_account_id and user_id = p_user_id for update;
  if not found then raise exception 'Paper account not found'; end if;
  if p_provider not in ('binance','bybit') then raise exception 'Unsupported paper market provider'; end if;
  if p_quantity <= 0 or p_entry_price <= 0 or p_stop_loss <= 0 or p_stop_loss >= p_entry_price then raise exception 'Invalid quantity, entry price, or stop loss'; end if;
  if p_take_profit is not null and p_take_profit <= p_entry_price then raise exception 'Take profit must be above entry price for a long position'; end if;
  risk_amount := (p_entry_price - p_stop_loss) * p_quantity;
  if risk_amount > a.starting_balance * a.max_risk_pct / 100 then raise exception 'Trade exceeds the configured per-trade risk limit'; end if;
  if p_entry_price * p_quantity > a.cash_balance then raise exception 'Insufficient paper cash balance'; end if;
  if (select count(*) from public.paper_positions where account_id = p_account_id and status = 'open') >= a.max_open_positions then raise exception 'Maximum open positions reached'; end if;
  select coalesce(sum(realized_pnl), 0) into daily_loss from public.paper_trades where account_id = p_account_id and action = 'close' and created_at >= date_trunc('day', now());
  if daily_loss <= -(a.starting_balance * a.max_daily_drawdown_pct / 100) then raise exception 'Daily drawdown limit reached'; end if;
  insert into public.paper_positions(user_id, account_id, client_order_id, provider, symbol, quantity, entry_price, stop_loss, take_profit)
  values(p_user_id, p_account_id, p_client_order_id, p_provider, p_symbol, p_quantity, p_entry_price, p_stop_loss, p_take_profit)
  returning id into position_id;
  update public.paper_accounts set cash_balance = cash_balance - (p_entry_price * p_quantity), updated_at = now() where id = p_account_id;
  insert into public.paper_trades(account_id,user_id,position_id,action,provider,symbol,quantity,price)
  values(p_account_id,p_user_id,position_id,'open',p_provider,p_symbol,p_quantity,p_entry_price);
  select * into existing from public.paper_positions where id = position_id;
  return to_jsonb(existing);
end; $$;

create or replace function public.paper_close_position(p_user_id uuid, p_account_id uuid, p_position_id uuid, p_exit_price numeric)
returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare
  a public.paper_accounts%rowtype;
  p public.paper_positions%rowtype;
  pnl numeric;
begin
  select * into a from public.paper_accounts where id = p_account_id and user_id = p_user_id for update;
  if not found then raise exception 'Paper account not found'; end if;
  select * into p from public.paper_positions where id = p_position_id and account_id = p_account_id and user_id = p_user_id for update;
  if not found then raise exception 'Paper position not found'; end if;
  if p.status = 'closed' then return to_jsonb(p); end if;
  if p_exit_price <= 0 then raise exception 'Invalid exit price'; end if;
  pnl := (p_exit_price - p.entry_price) * p.quantity;
  update public.paper_positions set status='closed', exit_price=p_exit_price, realized_pnl=pnl, closed_at=now() where id=p.id;
  update public.paper_accounts set cash_balance = cash_balance + (p_exit_price * p.quantity), updated_at=now() where id=p_account_id;
  insert into public.paper_trades(account_id,user_id,position_id,action,provider,symbol,quantity,price,realized_pnl)
  values(p_account_id,p_user_id,p.id,'close',p.provider,p.symbol,p.quantity,p_exit_price,pnl);
  select * into p from public.paper_positions where id=p.id;
  return to_jsonb(p);
end; $$;

revoke all on function public.paper_open_position(uuid,uuid,uuid,text,text,numeric,numeric,numeric,numeric) from public, anon, authenticated;
revoke all on function public.paper_close_position(uuid,uuid,uuid,numeric) from public, anon, authenticated;
grant execute on function public.paper_open_position(uuid,uuid,uuid,text,text,numeric,numeric,numeric,numeric) to service_role;
grant execute on function public.paper_close_position(uuid,uuid,uuid,numeric) to service_role;