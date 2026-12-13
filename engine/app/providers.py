from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import ccxt.async_support as ccxt


@dataclass(frozen=True)
class ProviderInfo:
    key: str
    name: str
    market_data: str
    account_access: str
    order_execution: str
    requirement: str


PROVIDERS = {
    "binance": ProviderInfo(
        "binance", "Binance", "available", "not_connected", "disabled",
        "Public market data is available. Private account access requires per-user API credentials.",
    ),
    "bybit": ProviderInfo(
        "bybit", "Bybit", "available", "not_connected", "disabled",
        "Public market data is available. Private account access requires per-user API credentials.",
    ),
    "mt5": ProviderInfo(
        "mt5", "MetaTrader 5", "gateway_required", "not_connected", "disabled",
        "Requires a separately installed MT5 terminal and authenticated bridge agent.",
    ),
    "ibkr": ProviderInfo(
        "ibkr", "Interactive Brokers", "gateway_required", "not_connected", "disabled",
        "Requires TWS or IB Gateway with an authenticated API session.",
    ),
}


def provider_status() -> list[dict[str, str]]:
    return [
        {
            "id": p.key,
            "name": p.name,
            "market_data": p.market_data,
            "account_access": p.account_access,
            "order_execution": p.order_execution,
            "requirement": p.requirement,
        }
        for p in PROVIDERS.values()
    ]


def create_public_exchange(provider: str) -> Any:
    if provider not in {"binance", "bybit"}:
        raise ValueError("Live public market data is not available for this provider through this service.")
    exchange_class = getattr(ccxt, provider)
    return exchange_class({"enableRateLimit": True, "timeout": 15000})


async def fetch_ohlcv(provider: str, symbol: str, timeframe: str, limit: int = 200):
    exchange = create_public_exchange(provider)
    try:
        await exchange.load_markets()
        if symbol not in exchange.markets:
            raise ValueError(f"Unknown {provider} market symbol: {symbol}")
        return await exchange.fetch_ohlcv(symbol, timeframe=timeframe, limit=limit)
    finally:
        await exchange.close()


async def fetch_ticker(provider: str, symbol: str):
    exchange = create_public_exchange(provider)
    try:
        await exchange.load_markets()
        if symbol not in exchange.markets:
            raise ValueError(f"Unknown {provider} market symbol: {symbol}")
        return await exchange.fetch_ticker(symbol)
    finally:
        await exchange.close()
