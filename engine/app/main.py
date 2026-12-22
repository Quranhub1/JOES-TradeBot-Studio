from __future__ import annotations

import os

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .providers import PROVIDERS, fetch_ohlcv, fetch_ticker, provider_status
from .strategies import evaluate_breakout, evaluate_mean_reversion, evaluate_sma_crossover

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


@app.post("/v1/orders")
async def submit_order():
    raise HTTPException(
        423,
        "Order execution is disabled. Broker authentication, account-level risk enforcement, test-environment validation, and explicit live-trading authorization are not yet implemented.",
    )
