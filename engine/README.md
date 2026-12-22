# JOES TradeBot Engine

The API fetches public exchange candles through CCXT and evaluates three deterministic strategies. It also provides authenticated, database-backed paper accounts and simulated long positions. It never submits live orders.

## Current implementation

- Binance and Bybit public ticker and OHLCV market data.
- Trend following: SMA fast/slow crossover evaluation (default 20/50).
- Mean reversion: rolling mean and population-standard-deviation bands (default 20/2).
- Breakout monitoring: close compared with the prior lookback high/low (default 20 candles).
- Authenticated paper accounts with virtual balances, simulated long positions, manual market closes, and trade history.
- Paper position opens require a stop-loss level and enforce a per-trade risk cap, cash availability, maximum open positions, and daily realized-loss limit in an atomic database transaction. Stop-loss and take-profit levels are recorded but are not automatically monitored or triggered yet.
- Paper fills use the exchange's last ticker price. Spread, fees, slippage and latency are not yet modelled.
- MT5 requires a separately installed terminal-side bridge; IBKR requires TWS or IB Gateway.
- POST /v1/orders deliberately returns HTTP 423. No live order is submitted.

## Paper trading setup

Apply supabase/migrations/20261222120000_paper_trading.sql to the TradeBot Studio Supabase project. Then configure these environment variables on the Render engine service:

- SUPABASE_URL
- SUPABASE_ANON_KEY (the project's publishable key)
- SUPABASE_SERVICE_ROLE_KEY (server-only secret; never expose it to GitHub Pages or browser code)

The engine validates each user's Supabase access token against Auth and uses the server-only service role to access the paper tables. The paper tables have RLS enabled and no direct anon/authenticated grants. The service role is only used server-side.

## Endpoints

- GET /health
- GET /v1/providers
- GET /v1/market/{provider}/ticker?symbol=BTC%2FUSDT
- POST /v1/strategies/sma-crossover/evaluate
- POST /v1/strategies/mean-reversion/evaluate
- POST /v1/strategies/breakout/evaluate
- GET/POST /v1/paper/accounts
- GET /v1/paper/accounts/{account_id}
- POST /v1/paper/accounts/{account_id}/positions
- POST /v1/paper/accounts/{account_id}/positions/{position_id}/close
- POST /v1/orders (locked; HTTP 423)

## Run locally

```bash
cd engine
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Safety and rollout constraints

Paper trading is a simulation, not a guarantee of executable prices or trading performance. Public exchange data may be delayed, incomplete, rate-limited or include a candle that has not closed. Position sizing is constrained by a mandatory stop-loss risk calculation and account-level limits; paper results do not prove a strategy is profitable.

Do not put exchange API credentials in the browser, Git, logs, query strings, or this service's public environment. Private broker account access and live execution remain unavailable until per-customer credentials are encrypted and scoped, each adapter is validated, and execution safeguards are independently reviewed.

Live order execution remains unavailable until each adapter has authenticated account access, instrument precision and trading-rule validation, idempotent order submission, reconciliation, kill-switch handling, and independently enforced account risk limits.