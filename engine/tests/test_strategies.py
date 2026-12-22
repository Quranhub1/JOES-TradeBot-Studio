import pytest

from app.strategies import evaluate_breakout, evaluate_mean_reversion, evaluate_sma_crossover


def candle(close: float, high: float | None = None, low: float | None = None):
    return [0, close, high if high is not None else close, low if low is not None else close, close, 1]


def test_sma_rejects_invalid_periods():
    with pytest.raises(ValueError):
        evaluate_sma_crossover([candle(1)] * 60, 50, 20)


def test_sma_requires_enough_candles():
    with pytest.raises(ValueError):
        evaluate_sma_crossover([candle(1)] * 10, 5, 20)


def test_sma_returns_explicit_non_execution_state():
    closes = [float(x) for x in range(1, 61)]
    result = evaluate_sma_crossover([candle(x) for x in closes], 5, 20)
    assert result["execution"] == "not_submitted"
    assert result["signal"] in {"bullish_crossover", "bearish_crossover", "bullish_bias", "bearish_bias", "neutral"}


def test_mean_reversion_flags_close_below_lower_band():
    values = [100.0] * 19 + [80.0]
    result = evaluate_mean_reversion([candle(x) for x in values], period=20, deviations=2)
    assert result["signal"] == "below_lower_band"
    assert result["execution"] == "not_submitted"


def test_mean_reversion_rejects_invalid_parameters():
    with pytest.raises(ValueError):
        evaluate_mean_reversion([candle(1)] * 30, period=4)


def test_breakout_flags_close_above_prior_range():
    history = [candle(100, high=101, low=99) for _ in range(20)]
    history.append(candle(103, high=104, low=102))
    result = evaluate_breakout(history, lookback=20)
    assert result["signal"] == "bullish_breakout"
    assert result["reference_high"] == 101
    assert result["execution"] == "not_submitted"


def test_breakout_flags_breakdown_and_validates_history():
    history = [candle(100, high=101, low=99) for _ in range(20)]
    history.append(candle(97, high=98, low=96))
    assert evaluate_breakout(history, lookback=20)["signal"] == "bearish_breakdown"
    with pytest.raises(ValueError):
        evaluate_breakout(history[:10], lookback=20)