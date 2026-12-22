# JOES TradeBot Engine

The API fetches public exchange candles through CCXT and evaluates three deterministic strategies. It returns research signals only and never submits orders.

## Current implementation

- Binance and Bybit public ticker and OHLCV market data.
- Trend following: SMA fast/slow crossover evaluation (default 20/50).
- Mean reversion: rolling mean and population-standard-deviation bands (default 20/2).
- Breakout monitoring: close compared with the prior lookback high/low (default 20 candles).
- MT5 requires a separately installed terminal-side bridge.
- Interactive Brokers requires TWS or IB Gateway.
- POST /v1/orders deliberately returns HTTP 423. No order is submitted.

## Endpoints

- GET /health
- GET /v1/providers
- GET /v1/market/{provider}/ticker?symbol=BTC%2FUSDT
- POST /v1/strategies/sma-crossover/evaluate
- POST /v1/strategies/mean-reversion/evaluate
- POST /v1/strategies/breakout/evaluate
- POST /v1/orders (locked; HTTP 423)

All strategy endpoints require a provider (binance or bybit), symbol and timeframe. Strategy-specific parameters are optional and have defaults in the API schema at /docs.

## Run locally

```bash
cd engine
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Security and rollout constraints

Do not put exchange API credentials in the browser, Git, logs, query strings, or this service's public environment. Per-customer credential storage must be encrypted at rest and scoped to the authenticated customer before private account endpoints are enabled. Start with read-only credentials and exchange test environments.

MT5 requires an installed and logged-in MetaTrader terminal. IBKR's TWS API requires TWS or IB Gateway. These are persistent gateway processes, not browser-side JavaScript integrations.

Signals are rule-based indicators, not investment recommendations. Public exchange data may be delayed, incomplete, rate-limited or include a candle that has not closed. Validate strategies with a separate historical backtest and forward paper-trading process before relying on them.

Live order execution remains unavailable until each adapter has authenticated account access, instrument precision and trading-rule validation, idempotent order submission, reconciliation, kill-switch handling, and independently enforced account risk limits.