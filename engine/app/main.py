from __future__ import annotations

import os

from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .providers import PROVIDERS, fetch_ohlcv, fetch_ticker, provider_status
from .strategies import evaluate_breakout, evaluate_mean_reversion, evaluate_sma_crossover
from . import paper, exchange_connections, exchange_execution

app = FastAPI(
    title="JOES TradeBot Engine",
    version="0.1.0",
    description="Real market-data and strategy-evaluation API. Order execution is intentionally disabled.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in os.getenv("APP_ORIGINS", "https://quranhub1.github.io").split(",") if origin.strip()],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)


class StrategyRequest(BaseModel):
    provider: str = Field(pattern="^(binance|bybit)$")
    symbol: str = Field(min_length=3, max_length=32)
    timeframe: str = Field(default="15m", pattern="^(1m|3m|5m|15m|30m|1h|2h|4h|6h|12h|1d|1w)$")
    fast_period: int = Field(default=20, ge=2, le=100)
    slow_period: int = Field(default=50, ge=3, le=300)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "joes-tradebot-engine", "execution": "disabled"}


@app.get("/v1/providers")
async def providers():
    return {"providers": provider_status()}


@app.get("/v1/market/{provider}/ticker")
async def market_ticker(provider: str, symbol: str = Query(min_length=3, max_length=32)):
    if provider not in {"binance", "bybit"}:
        raise HTTPException(409, "This provider requires its dedicated gateway connector.")
    try:
        ticker = await fetch_ticker(provider, symbol)
        return {
            "provider": provider,
            "symbol": symbol,
            "timestamp": ticker.get("timestamp"),
            "datetime": ticker.get("datetime"),
            "last": ticker.get("last"),
            "bid": ticker.get("bid"),
            "ask": ticker.get("ask"),
            "base_volume": ticker.get("baseVolume"),
            "quote_volume": ticker.get("quoteVolume"),
            "source": "exchange_api",
        }
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(502, f"Market-data provider request failed: {type(exc).__name__}") from exc


@app.post("/v1/strategies/sma-crossover/evaluate")
async def evaluate_strategy(request: StrategyRequest):
    if request.provider not in PROVIDERS:
        raise HTTPException(400, "Unsupported provider.")
    try:
        candles = await fetch_ohlcv(
            request.provider, request.symbol, request.timeframe,
            limit=max(request.slow_period + 2, 100),
        )
        result = evaluate_sma_crossover(candles, request.fast_period, request.slow_period)
        result.update({
            "provider": request.provider,
            "symbol": request.symbol,
            "timeframe": request.timeframe,
            "data_source": "exchange_api",
            "market_data_is_delayed_or_subject_to_provider_limits": True,
        })
        return result
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(502, f"Strategy evaluation could not retrieve market data: {type(exc).__name__}") from exc

class MeanReversionRequest(BaseModel):
    provider: str = Field(pattern="^(binance|bybit)$")
    symbol: str = Field(min_length=3, max_length=32)
    timeframe: str = Field(default="15m", pattern="^(1m|3m|5m|15m|30m|1h|2h|4h|6h|12h|1d|1w)$")
    period: int = Field(default=20, ge=5, le=300)
    deviations: float = Field(default=2.0, ge=0.5, le=4.0)


class BreakoutRequest(BaseModel):
    provider: str = Field(pattern="^(binance|bybit)$")
    symbol: str = Field(min_length=3, max_length=32)
    timeframe: str = Field(default="15m", pattern="^(1m|3m|5m|15m|30m|1h|2h|4h|6h|12h|1d|1w)$")
    lookback_period: int = Field(default=20, ge=5, le=300)


@app.post("/v1/strategies/mean-reversion/evaluate")
async def evaluate_mean_reversion_strategy(request: MeanReversionRequest):
    try:
        candles = await fetch_ohlcv(request.provider, request.symbol, request.timeframe, limit=max(request.period + 2, 100))
        result = evaluate_mean_reversion(candles, request.period, request.deviations)
        result.update({"provider": request.provider, "symbol": request.symbol, "timeframe": request.timeframe, "data_source": "exchange_api", "market_data_is_delayed_or_subject_to_provider_limits": True})
        return result
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(502, f"Mean-reversion evaluation could not retrieve market data: {type(exc).__name__}") from exc


@app.post("/v1/strategies/breakout/evaluate")
async def evaluate_breakout_strategy(request: BreakoutRequest):
    try:
        candles = await fetch_ohlcv(request.provider, request.symbol, request.timeframe, limit=max(request.lookback_period + 2, 100))
        result = evaluate_breakout(candles, request.lookback_period)
        result.update({"provider": request.provider, "symbol": request.symbol, "timeframe": request.timeframe, "data_source": "exchange_api", "market_data_is_delayed_or_subject_to_provider_limits": True})
        return result
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(502, f"Breakout evaluation could not retrieve market data: {type(exc).__name__}") from exc


class OrderRequest(BaseModel):
    provider: str = Field(pattern="^(binance|bybit)$")
    symbol: str = Field(min_length=3, max_length=32)
    side: str = Field(pattern="^(buy|sell)$")
    order_type: str = Field(default="limit", pattern="^limit$")
    quantity: float = Field(gt=0, le=1000000000)
    price: float = Field(gt=0)
    client_order_id: str = Field(min_length=32, max_length=36)
    environment: str = Field(default="testnet", pattern="^(testnet|live)$")


def _execution_error(exc: exchange_execution.ExecutionError):
    message = str(exc)
    status = 503 if "not configured" in message.lower() else 400
    raise HTTPException(status, message) from exc


@app.post("/v1/orders")
async def submit_order(request: OrderRequest, authorization: str | None = Header(default=None)):
    if request.environment == "live":
        raise HTTPException(423, "Live execution remains locked until live-account authorization, enforced protective orders, reconciliation, and kill-switch validation are complete. Testnet execution is available.")
    user = await _paper_user(authorization)
    try:
        return await exchange_execution.submit_testnet_order(
            user["id"], request.provider, request.symbol, request.side,
            request.quantity, request.price, request.client_order_id,
        )
    except exchange_execution.ExecutionError as exc:
        _execution_error(exc)
    except paper.PaperServiceError as exc:
        _paper_error(exc)


@app.get("/v1/orders/{provider}/{order_id}")
async def get_order(provider: str, order_id: str, authorization: str | None = Header(default=None)):
    user = await _paper_user(authorization)
    try:
        return await exchange_execution.get_testnet_order(user["id"], provider, order_id)
    except exchange_execution.ExecutionError as exc:
        _execution_error(exc)
    except paper.PaperServiceError as exc:
        _paper_error(exc)


@app.delete("/v1/orders/{provider}/{order_id}")
async def cancel_order(provider: str, order_id: str, symbol: str = Query(min_length=3, max_length=32), authorization: str | None = Header(default=None)):
    user = await _paper_user(authorization)
    try:
        return await exchange_execution.cancel_testnet_order(user["id"], provider, symbol, order_id)
    except exchange_execution.ExecutionError as exc:
        _execution_error(exc)
    except paper.PaperServiceError as exc:
        _paper_error(exc)


class PaperAccountRequest(BaseModel):
    name: str = Field(default='Paper account', min_length=1, max_length=60)
    starting_balance: float = Field(default=10000, ge=100, le=10000000)


class PaperOpenPositionRequest(BaseModel):
    provider: str = Field(pattern='^(binance|bybit)$')
    symbol: str = Field(min_length=3, max_length=32)
    quantity: float = Field(gt=0, le=1000000000)
    stop_loss: float = Field(gt=0)
    take_profit: float | None = Field(default=None, gt=0)
    client_order_id: str


def _paper_error(exc: paper.PaperServiceError):
    message = str(exc)
    status = 503 if 'not configured' in message.lower() else 401 if 'sign in' in message.lower() or 'session is invalid' in message.lower() else 400
    raise HTTPException(status, message) from exc


async def _paper_user(authorization: str | None):
    try:
        return await paper.authenticate_user(authorization)
    except paper.PaperServiceError as exc:
        _paper_error(exc)


@app.get('/v1/paper/accounts')
async def list_paper_accounts(authorization: str | None = Header(default=None)):
    user = await _paper_user(authorization)
    try:
        return await paper.rest_request('GET', 'paper_accounts', params={'select': '*', 'user_id': 'eq.' + user['id'], 'order': 'created_at.desc'})
    except paper.PaperServiceError as exc:
        _paper_error(exc)


@app.post('/v1/paper/accounts')
async def create_paper_account(request: PaperAccountRequest, authorization: str | None = Header(default=None)):
    user = await _paper_user(authorization)
    try:
        rows = await paper.rest_request('POST', 'paper_accounts', body={'user_id': user['id'], 'name': request.name, 'starting_balance': request.starting_balance, 'cash_balance': request.starting_balance}, prefer='return=representation')
        if not rows:
            raise HTTPException(502, 'Paper account was not returned after creation.')
        return rows[0]
    except paper.PaperServiceError as exc:
        _paper_error(exc)


@app.get('/v1/paper/accounts/{account_id}')
async def get_paper_account(account_id: str, authorization: str | None = Header(default=None)):
    user = await _paper_user(authorization)
    try:
        account_id = paper.validate_uuid(account_id)
        params = {'select': '*', 'id': 'eq.' + account_id, 'user_id': 'eq.' + user['id']}
        accounts = await paper.rest_request('GET', 'paper_accounts', params=params)
        if not accounts:
            raise HTTPException(404, 'Paper account not found.')
        positions = await paper.rest_request('GET', 'paper_positions', params={'select': '*', 'account_id': 'eq.' + account_id, 'user_id': 'eq.' + user['id'], 'order': 'opened_at.desc'})
        trades = await paper.rest_request('GET', 'paper_trades', params={'select': '*', 'account_id': 'eq.' + account_id, 'user_id': 'eq.' + user['id'], 'order': 'created_at.desc', 'limit': '100'})
        return {'account': accounts[0], 'positions': positions, 'trades': trades}
    except paper.PaperServiceError as exc:
        _paper_error(exc)
    except ValueError as exc:
        raise HTTPException(400, 'Invalid paper account identifier.') from exc


@app.post('/v1/paper/accounts/{account_id}/positions')
async def open_paper_position(account_id: str, request: PaperOpenPositionRequest, authorization: str | None = Header(default=None)):
    user = await _paper_user(authorization)
    try:
        account_id = paper.validate_uuid(account_id)
        client_order_id = paper.validate_uuid(request.client_order_id)
        ticker = await fetch_ticker(request.provider, request.symbol)
        entry_price = float(ticker.get('last') or 0)
        if entry_price <= 0:
            raise HTTPException(502, 'The exchange did not return a valid market price.')
        return await paper.rpc('paper_open_position', {
            'p_user_id': user['id'], 'p_account_id': account_id, 'p_client_order_id': client_order_id,
            'p_provider': request.provider, 'p_symbol': request.symbol, 'p_quantity': request.quantity,
            'p_entry_price': entry_price, 'p_stop_loss': request.stop_loss, 'p_take_profit': request.take_profit
        })
    except paper.PaperServiceError as exc:
        _paper_error(exc)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@app.post('/v1/paper/accounts/{account_id}/positions/{position_id}/close')
async def close_paper_position(account_id: str, position_id: str, authorization: str | None = Header(default=None)):
    user = await _paper_user(authorization)
    try:
        account_id = paper.validate_uuid(account_id)
        position_id = paper.validate_uuid(position_id)
        rows = await paper.rest_request('GET', 'paper_positions', params={'select': 'provider,symbol,status', 'id': 'eq.' + position_id, 'account_id': 'eq.' + account_id, 'user_id': 'eq.' + user['id']})
        if not rows:
            raise HTTPException(404, 'Paper position not found.')
        if rows[0]['status'] == 'closed':
            return rows[0]
        ticker = await fetch_ticker(rows[0]['provider'], rows[0]['symbol'])
        exit_price = float(ticker.get('last') or 0)
        if exit_price <= 0:
            raise HTTPException(502, 'The exchange did not return a valid market price.')
        return await paper.rpc('paper_close_position', {'p_user_id': user['id'], 'p_account_id': account_id, 'p_position_id': position_id, 'p_exit_price': exit_price})
    except paper.PaperServiceError as exc:
        _paper_error(exc)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


class ExchangeCredentialsRequest(BaseModel):
    api_key: str = Field(min_length=8, max_length=512)
    api_secret: str = Field(min_length=8, max_length=512)


def _exchange_error(exc: exchange_connections.ExchangeConnectionError):
    message = str(exc)
    status = 503 if "not configured" in message.lower() else 400
    raise HTTPException(status, message) from exc


@app.get("/v1/exchanges")
async def list_exchange_connections(authorization: str | None = Header(default=None)):
    user = await _paper_user(authorization)
    try:
        return {"connections": await exchange_connections.list_connections(user["id"])}
    except (paper.PaperServiceError, exchange_connections.ExchangeConnectionError) as exc:
        if isinstance(exc, paper.PaperServiceError):
            _paper_error(exc)
        _exchange_error(exc)


@app.post("/v1/exchanges/{provider}/connect")
async def connect_exchange(provider: str, request: ExchangeCredentialsRequest, authorization: str | None = Header(default=None)):
    user = await _paper_user(authorization)
    try:
        return await exchange_connections.save_connection(user["id"], provider, request.api_key, request.api_secret)
    except exchange_connections.ExchangeConnectionError as exc:
        _exchange_error(exc)
    except paper.PaperServiceError as exc:
        _paper_error(exc)


@app.post("/v1/exchanges/{provider}/test")
async def test_exchange_connection(provider: str, authorization: str | None = Header(default=None)):
    user = await _paper_user(authorization)
    try:
        return await exchange_connections.test_connection(user["id"], provider)
    except exchange_connections.ExchangeConnectionError as exc:
        _exchange_error(exc)
    except paper.PaperServiceError as exc:
        _paper_error(exc)
