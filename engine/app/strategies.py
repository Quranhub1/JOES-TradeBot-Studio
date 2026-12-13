from __future__ import annotations

from statistics import mean
from typing import Sequence


def evaluate_sma_crossover(candles: Sequence[Sequence[float]], fast: int, slow: int) -> dict:
    if fast < 2 or slow <= fast:
        raise ValueError("Require 2 <= fast period < slow period.")
    closes = [float(row[4]) for row in candles if len(row) >= 5]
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

    return {
        "strategy": "sma_crossover",
        "signal": signal,
        "fast_period": fast,
        "slow_period": slow,
        "fast_sma": current_fast,
        "slow_sma": current_slow,
        "last_close": closes[-1],
        "candle_count": len(closes),
        "execution": "not_submitted",
    }
