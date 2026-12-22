from __future__ import annotations

from statistics import mean, pstdev
from typing import Sequence


def _closes(candles: Sequence[Sequence[float]]) -> list[float]:
    return [float(row[4]) for row in candles if len(row) >= 5]


def evaluate_sma_crossover(candles: Sequence[Sequence[float]], fast: int, slow: int) -> dict:
    if fast < 2 or slow <= fast:
        raise ValueError("Require 2 <= fast period < slow period.")
    closes = _closes(candles)
    if len(closes) < slow + 1:
        raise ValueError(f"Need at least {slow + 1} completed candles; received {len(closes)}.")
    previous_fast = mean(closes[-fast - 1:-1])
    previous_slow = mean(closes[-slow - 1:-1])
    current_fast = mean(closes[-fast:])
    current_slow = mean(closes[-slow:])
    if previous_fast <= previous_slow and current_fast > current_slow:
        signal = "bullish_crossover"
    elif previous_fast >= previous_slow and current_fast < current_slow:
        signal = "bearish_crossover"
    elif current_fast > current_slow:
        signal = "bullish_bias"
    elif current_fast < current_slow:
        signal = "bearish_bias"
    else:
        signal = "neutral"
    return {"strategy": "sma_crossover", "signal": signal, "fast_period": fast, "slow_period": slow, "fast_sma": current_fast, "slow_sma": current_slow, "last_close": closes[-1], "candle_count": len(closes), "execution": "not_submitted"}


def evaluate_mean_reversion(candles: Sequence[Sequence[float]], period: int = 20, deviations: float = 2.0) -> dict:
    if period < 5 or period > 300:
        raise ValueError("Mean-reversion period must be between 5 and 300.")
    if not 0.5 <= deviations <= 4:
        raise ValueError("Band deviations must be between 0.5 and 4.")
    closes = _closes(candles)
    if len(closes) < period:
        raise ValueError(f"Need at least {period} candles; received {len(closes)}.")
    window = closes[-period:]
    middle = mean(window)
    volatility = pstdev(window)
    upper = middle + deviations * volatility
    lower = middle - deviations * volatility
    last_close = closes[-1]
    signal = "below_lower_band" if last_close < lower else "above_upper_band" if last_close > upper else "inside_bands"
    return {"strategy": "mean_reversion_bollinger", "signal": signal, "period": period, "deviations": deviations, "middle_band": middle, "upper_band": upper, "lower_band": lower, "last_close": last_close, "candle_count": len(closes), "execution": "not_submitted"}


def evaluate_breakout(candles: Sequence[Sequence[float]], lookback: int = 20) -> dict:
    if lookback < 5 or lookback > 300:
        raise ValueError("Breakout lookback must be between 5 and 300.")
    valid = [row for row in candles if len(row) >= 5]
    if len(valid) < lookback + 1:
        raise ValueError(f"Need at least {lookback + 1} candles; received {len(valid)}.")
    reference = valid[-lookback - 1:-1]
    latest = valid[-1]
    range_high = max(float(row[2]) for row in reference)
    range_low = min(float(row[3]) for row in reference)
    last_close = float(latest[4])
    signal = "bullish_breakout" if last_close > range_high else "bearish_breakdown" if last_close < range_low else "inside_range"
    return {"strategy": "range_breakout", "signal": signal, "lookback_period": lookback, "reference_high": range_high, "reference_low": range_low, "last_close": last_close, "candle_count": len(valid), "execution": "not_submitted"}