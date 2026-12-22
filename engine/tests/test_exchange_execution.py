import pytest

from app import exchange_execution


def test_safe_order_omits_raw_exchange_info():
    safe = exchange_execution._safe_order({
        "id": "123", "symbol": "BTC/USDT", "type": "limit",
        "side": "buy", "amount": 0.001, "price": 50000,
        "status": "open", "info": {"apiKey": "must-not-leak", "clientOrderId": "client-1"},
    })
    assert safe["id"] == "123"
    assert safe["client_order_id"] == "client-1"
    assert "info" not in safe
    assert "apiKey" not in str(safe)


@pytest.mark.asyncio
async def test_order_notional_limit_checked_before_exchange(monkeypatch):
    async def fail_if_called(*args, **kwargs):
        raise AssertionError("exchange should not be initialized for an over-limit order")
    monkeypatch.setattr(exchange_execution, "_exchange_for_user", fail_if_called)
    monkeypatch.setenv("MAX_TESTNET_ORDER_NOTIONAL", "100")
    with pytest.raises(exchange_execution.ExecutionError, match="exceeds"):
        await exchange_execution.submit_testnet_order(
            "user", "binance", "BTC/USDT", "buy", 1, 101, "12345678-1234-1234-1234-123456789012"
        )


@pytest.mark.asyncio
async def test_invalid_provider_rejected_before_credentials(monkeypatch):
    async def fail_if_called(*args, **kwargs):
        raise AssertionError("credentials should not be read")
    monkeypatch.setattr(exchange_execution.paper, "rest_request", fail_if_called)
    with pytest.raises(exchange_execution.ExecutionError, match="Binance and Bybit"):
        await exchange_execution._exchange_for_user("user", "mt5")
