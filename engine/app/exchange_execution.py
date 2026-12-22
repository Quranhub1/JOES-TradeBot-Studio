from __future__ import annotations

import os
import re
from typing import Any

import ccxt.async_support as ccxt

from . import exchange_connections, paper


class ExecutionError(Exception):
    pass


def _safe_order(order: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": order.get("id"),
        "client_order_id": order.get("clientOrderId") or (order.get("info") or {}).get("orderLinkId") or (order.get("info") or {}).get("clientOrderId"),
        "symbol": order.get("symbol"),
        "type": order.get("type"),
        "side": order.get("side"),
        "amount": order.get("amount"),
        "price": order.get("price"),
        "average": order.get("average"),
        "filled": order.get("filled"),
        "remaining": order.get("remaining"),
        "cost": order.get("cost"),
        "status": order.get("status"),
        "timestamp": order.get("timestamp"),
        "environment": "testnet",
    }


async def _exchange_for_user(user_id: str, provider: str):
    if provider not in {"binance", "bybit"}:
        raise ExecutionError("Only Binance and Bybit spot testnet are supported.")
    rows = await paper.rest_request(
        "GET", "exchange_credentials",
        params={
            "select": "api_key_ciphertext,api_secret_ciphertext,testnet,enabled",
            "user_id": "eq." + user_id,
            "provider": "eq." + provider,
        },
    )
    if not rows:
        raise ExecutionError("Connect and test your exchange testnet credentials first.")
    row = rows[0]
    if row.get("testnet") is not True:
        raise ExecutionError("Only testnet credentials are accepted by this execution service.")
    exchange_class = getattr(ccxt, provider)
    exchange = exchange_class({
        "apiKey": exchange_connections.decrypt_secret(row["api_key_ciphertext"]),
        "secret": exchange_connections.decrypt_secret(row["api_secret_ciphertext"]),
        "enableRateLimit": True,
        "timeout": 15000,
    })
    exchange.set_sandbox_mode(True)
    return exchange


async def submit_testnet_order(
    user_id: str, provider: str, symbol: str, side: str,
    quantity: float, price: float, client_order_id: str,
) -> dict[str, Any]:
    if side not in {"buy", "sell"}:
        raise ExecutionError("Only buy and sell spot orders are supported.")
    if not re.fullmatch(r"[0-9a-fA-F-]{32,36}", client_order_id):
        raise ExecutionError("client_order_id must be a UUID-style idempotency key.")
    max_notional = float(os.getenv("MAX_TESTNET_ORDER_NOTIONAL", "100"))
    if max_notional <= 0:
        raise ExecutionError("The testnet order notional limit is not configured correctly.")
    if quantity * price > max_notional:
        raise ExecutionError(f"Order notional exceeds the configured testnet limit of {max_notional:g} quote units.")
    exchange = await _exchange_for_user(user_id, provider)
    try:
        await exchange.load_markets()
        market = exchange.markets.get(symbol)
        if not market or market.get("active") is False:
            raise ExecutionError("Unknown or inactive exchange market symbol.")
        if not market.get("spot", False):
            raise ExecutionError("Only spot markets are allowed; derivatives and leverage are blocked.")
        amount = float(exchange.amount_to_precision(symbol, quantity))
        limit_price = float(exchange.price_to_precision(symbol, price))
        if amount <= 0 or limit_price <= 0:
            raise ExecutionError("Order quantity or price rounds to zero at exchange precision.")
        limits = market.get("limits") or {}
        amount_min = ((limits.get("amount") or {}).get("min"))
        cost_min = ((limits.get("cost") or {}).get("min"))
        if amount_min is not None and amount < float(amount_min):
            raise ExecutionError("Order quantity is below the exchange minimum.")
        notional = amount * limit_price
        if cost_min is not None and notional < float(cost_min):
            raise ExecutionError("Order value is below the exchange minimum.")
        if notional > max_notional:
            raise ExecutionError("Rounded order value exceeds the configured testnet limit.")
        params = {"newClientOrderId": client_order_id.replace("-", "")[:32]} if provider == "binance" else {"orderLinkId": client_order_id.replace("-", "")[:36]}
        order = await exchange.create_order(symbol, "limit", side, amount, limit_price, params)
        return _safe_order(order)
    except ExecutionError:
        raise
    except Exception as exc:
        # Never return exchange request payloads: they may contain credential or account details.
        raise ExecutionError(f"Testnet order submission failed: {type(exc).__name__}") from exc
    finally:
        await exchange.close()


async def get_testnet_order(user_id: str, provider: str, order_id: str) -> dict[str, Any]:
    exchange = await _exchange_for_user(user_id, provider)
    try:
        order = await exchange.fetch_order(order_id)
        return _safe_order(order)
    except Exception as exc:
        raise ExecutionError(f"Testnet order lookup failed: {type(exc).__name__}") from exc
    finally:
        await exchange.close()


async def cancel_testnet_order(user_id: str, provider: str, symbol: str, order_id: str) -> dict[str, Any]:
    exchange = await _exchange_for_user(user_id, provider)
    try:
        order = await exchange.cancel_order(order_id, symbol)
        return _safe_order(order)
    except Exception as exc:
        raise ExecutionError(f"Testnet order cancellation failed: {type(exc).__name__}") from exc
    finally:
        await exchange.close()
