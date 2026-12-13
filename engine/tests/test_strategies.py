import pytest

from app.strategies import evaluate_sma_crossover


def candle(close: float):
    return [0, close, close, close, close, 1]


def test_rejects_invalid_periods():
    with pytest.raises(ValueError):
        evaluate_sma_crossover([candle(1)] * 60, 50, 20)


def test_requires_enough_candles():
    with pytest.raises(ValueError):
        evaluate_sma_crossover([candle(1)] * 10, 5, 20)


def test_returns_explicit_non_execution_state():
    closes = [float(x) for x in range(1, 61)]
    result = evaluate_sma_crossover([candle(x) for x in closes], 5, 20)
    assert result["execution"] == "not_submitted"
    assert result["signal"] in {"bullish_crossover", "bearish_crossover", "bullish_bias", "bearish_bias", "neutral"}
