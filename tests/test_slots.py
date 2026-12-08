"""Tests de la machine à sous."""

import random

import pytest

from casino import slots


class FixedRng:
    """Générateur qui renvoie les symboles donnés dans l'ordre."""

    def __init__(self, symbols):
        self.symbols = list(symbols)
        self.calls = 0

    def choice(self, seq):
        symbol = self.symbols[self.calls]
        self.calls += 1
        return symbol


def test_triple_diamond_pays_100x():
    result = slots.spin(10, rng=FixedRng(["💎", "💎", "💎"]))
    assert result["reels"] == ["💎", "💎", "💎"]
    assert result["payout"] == 1000
    assert result["won"] is True
    assert result["mult"] == 100


def test_triple_cherry_pays_6x():
    result = slots.spin(50, rng=FixedRng(["🍒", "🍒", "🍒"]))
    assert result["payout"] == 300
    assert result["mult"] == 6


def test_pair_of_cherries_pays_2x():
    result = slots.spin(10, rng=FixedRng(["🍒", "🍋", "🍒"]))
    assert result["payout"] == 20
    assert result["mult"] == 2


def test_other_pairs_pay_nothing():
    result = slots.spin(10, rng=FixedRng(["🍋", "🍋", "🔔"]))
    assert result["payout"] == 0
    assert result["won"] is False


def test_all_different_pays_nothing():
    result = slots.spin(25, rng=FixedRng(["⭐", "🔔", "💎"]))
    assert result["payout"] == 0


def test_reels_always_known_symbols():
    rng = random.Random(4)
    for _ in range(300):
        result = slots.spin(10, rng=rng)
        assert len(result["reels"]) == 3
        assert all(sym in slots.SYMBOLS for sym in result["reels"])
        assert result["payout"] >= 0


def test_weighted_pool_matches_weights():
    for symbol, weight, _ in slots.REELS:
        assert slots.WEIGHTED_POOL.count(symbol) == weight


def test_zero_amount_is_safe():
    result = slots.spin(0, rng=FixedRng(["💎", "💎", "💎"]))
    assert result["payout"] == 0
    assert result["mult"] == 0
