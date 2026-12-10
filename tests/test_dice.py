"""Tests du duel de dés."""

import pytest

from casino import dice


class FixedRng:
    def __init__(self, values):
        self.values = list(values)

    def randint(self, a, b):
        return self.values.pop(0)


def test_player_wins_x2():
    # Joueur 5+4=9, Jemo 2+3=5
    result = dice.play(50, rng=FixedRng([5, 4, 2, 3]))
    assert result["result"] == "win"
    assert result["payout"] == 100


def test_player_double_wins_x3():
    # Joueur double 6+6=12, Jemo 3+4=7
    result = dice.play(20, rng=FixedRng([6, 6, 3, 4]))
    assert result["result"] == "win"
    assert result["payout"] == 60


def test_jemo_double_does_not_boost():
    # Joueur 6+5=11, Jemo double 5+5=10 → simple victoire du joueur
    result = dice.play(20, rng=FixedRng([6, 5, 5, 5]))
    assert result["result"] == "win"
    assert result["payout"] == 40


def test_push_refunds():
    result = dice.play(30, rng=FixedRng([4, 3, 6, 1]))
    assert result["result"] == "push"
    assert result["payout"] == 30


def test_lose_pays_nothing():
    result = dice.play(30, rng=FixedRng([1, 2, 6, 6]))
    assert result["result"] == "lose"
    assert result["payout"] == 0
