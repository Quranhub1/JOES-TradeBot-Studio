# JOES TradeBot Engine

This service replaces illustrative market data with exchange-sourced data and computes strategy signals from fetched candles. It does **not** submit orders.

## Current implementation

- Binance: public ticker and OHLCV through CCXT.
- Bybit: public ticker and OHLCV through CCXT.
- SMA crossover: evaluates real candles fetched at request time.
- MT5: requires a separate terminal-side bridge; not reported as connected until that bridge exists.
- Interactive Brokers: requires TWS or IB Gateway; not reported as connected until an authenticated gateway connector exists.
- Order endpoint: deliberately returns HTTP 423. It never pretends an order was submitted.

## Run locally

```bash
cd engine
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Endpoints:
- `GET /health`
- `GET /v1/providers`
- `GET /v1/market/binance/BTC\/USDT/ticker`
- `POST /v1/strategies/sma-crossover/evaluate`

Example request:

```json
{
  "provider": "binance",
  "symbol": "BTC/USDT",
  "timeframe": "15m",
  "fast_period": 20,
  "slow_period": 50
}
```

## Security and rollout constraints

Do not put exchange API credentials in the browser, Git, logs, query strings, or this service's public environment. Per-customer credential storage must be encrypted at rest and scoped to the authenticated customer before private account endpoints are enabled. Start with read-only credentials and exchange test environments.

MT5 requires an installed and logged-in MetaTrader terminal. IBKR's TWS API requires TWS or IB Gateway. These are persistent gateway processes, not browser-side JavaScript integrations.

Live order execution remains unavailable until each adapter has authenticated account access, instrument precision and trading-rule validation, idempotent order submission, reconciliation, kill-switch handling, and independently enforced account risk limits.
