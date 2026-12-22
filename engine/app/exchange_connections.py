from __future__ import annotations

import os
from typing import Any

import ccxt.async_support as ccxt
from cryptography.fernet import Fernet, InvalidToken

from . import paper


class ExchangeConnectionError(Exception):
    pass


def _cipher() -> Fernet:
    key = os.getenv("EXCHANGE_CREDENTIALS_ENCRYPTION_KEY", "")
    if not key:
        raise ExchangeConnectionError("Exchange credential encryption is not configured on the engine.")
    try:
        return Fernet(key.encode("ascii"))
    except Exception as exc:
        raise ExchangeConnectionError("Exchange credential encryption key is invalid.") from exc


def encrypt_secret(value: str) -> str:
    if not value or len(value) > 512:
        raise ExchangeConnectionError("Exchange credentials are empty or too long.")
    return _cipher().encrypt(value.encode("utf-8")).decode("ascii")


def decrypt_secret(value: str) -> str:
    try:
        return _cipher().decrypt(value.encode("ascii")).decode("utf-8")
    except (InvalidToken, ValueError, UnicodeError) as exc:
        raise ExchangeConnectionError("Stored exchange credentials could not be decrypted.") from exc


async def save_connection(user_id: str, provider: str, api_key: str, api_secret: str) -> dict[str, Any]:
    if provider not in {"binance", "bybit"}:
        raise ExchangeConnectionError("Only Binance and Bybit are supported for exchange account connections.")
    payload = {
        "user_id": user_id,
        "provider": provider,
        "api_key_ciphertext": encrypt_secret(api_key.strip()),
        "api_secret_ciphertext": encrypt_secret(api_secret.strip()),
        "testnet": True,
        "enabled": False,
    }
    rows = await paper.rest_request(
        "POST", "exchange_credentials", params={"on_conflict": "user_id,provider"},
        body=payload, prefer="resolution=merge-duplicates,return=representation",
    )
    if not rows:
        raise ExchangeConnectionError("Exchange connection was not saved.")
    return {"provider": provider, "testnet": True, "enabled": False, "created_at": rows[0].get("created_at")}


async def list_connections(user_id: str) -> list[dict[str, Any]]:
    rows = await paper.rest_request(
        "GET", "exchange_credentials",
        params={"select": "provider,testnet,enabled,created_at,updated_at", "user_id": "eq." + user_id},
    )
    return rows or []


async def test_connection(user_id: str, provider: str) -> dict[str, Any]:
    if provider not in {"binance", "bybit"}:
        raise ExchangeConnectionError("Only Binance and Bybit are supported.")
    rows = await paper.rest_request(
        "GET", "exchange_credentials",
        params={"select": "api_key_ciphertext,api_secret_ciphertext,testnet", "user_id": "eq." + user_id, "provider": "eq." + provider},
    )
    if not rows:
        raise ExchangeConnectionError("Connect this exchange before testing it.")
    row = rows[0]
    exchange_class = getattr(ccxt, provider)
    exchange = exchange_class({
        "apiKey": decrypt_secret(row["api_key_ciphertext"]),
        "secret": decrypt_secret(row["api_secret_ciphertext"]),
        "enableRateLimit": True,
        "timeout": 15000,
    })
    try:
        # This connection test is deliberately restricted to the exchange sandbox.
        exchange.set_sandbox_mode(True)
        balance = await exchange.fetch_balance()
        return {
            "provider": provider,
            "connected": True,
            "environment": "testnet",
            "account_type": "authenticated",
            "assets_returned": len(balance.get("total") or {}),
            "live_trading_enabled": False,
        }
    except Exception as exc:
        raise ExchangeConnectionError(f"Exchange testnet authentication failed: {type(exc).__name__}") from exc
    finally:
        await exchange.close()
