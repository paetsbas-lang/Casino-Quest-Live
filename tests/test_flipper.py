"""Tests du flipper (casino/flipper.py)."""

import pytest

from casino import flipper


class FixedRng:
    """random() → prochaine valeur de rands (puis 0.99)."""

    def __init__(self, rands=()):
        self.rands = list(rands)

    def random(self):
        return self.rands.pop(0) if self.rands else 0.99


def test_flipper_center_lane_pays_base_plus_bonus():
    # r = 0.5 → chute dans le 3e couloir (cumul 0.15+0.25+0.30 = 0.70 ≥ 0.5) pour "moyenne"
    # 12 tirages à 0.99 → aucun bumper touché
    result = flipper.launch("moyenne", 100, rng=FixedRng(rands=[0.5] + [0.99] * 12))
    assert result["lane"] == 2
    assert result["hits"] == 0
    assert result["base"] == 200
    assert result["bonus"] == 0
    assert result["payout"] == 200


def test_flipper_soft_power_leans_left():
    # r = 0.1 → cumul 0.35 ≥ 0.1 pour "douce" → couloir 0 (bord gauche)
    result = flipper.launch("douce", 50, rng=FixedRng(rands=[0.1] + [0.99] * 12))
    assert result["lane"] == 0
    assert result["payout"] == 0


def test_flipper_strong_power_leans_right():
    # r = 0.6 → cumuls "puissante" : 0.05, 0.15, 0.35, 0.65 → couloir 3
    result = flipper.launch("puissante", 50, rng=FixedRng(rands=[0.6] + [0.99] * 12))
    assert result["lane"] == 3
    assert result["base"] == 50


def test_flipper_bumper_hits_add_bonus():
    # 3 bumpers touchés (0.1 < 0.4, puis 0.99) → bonus = int(100*0.03)*3 = 9
    rands = [0.5] + [0.1, 0.1, 0.1] + [0.99] * 9
    result = flipper.launch("moyenne", 100, rng=FixedRng(rands=rands))
    assert result["hits"] == 3
    assert result["bonus"] == 9
    assert result["payout"] == result["base"] + result["bonus"]


def test_flipper_jackpot_on_many_bumpers():
    # 9 bumpers touchés → jackpot (+5×) en plus de la base
    rands = [0.5] + [0.1] * 9 + [0.99] * 3
    result = flipper.launch("moyenne", 100, rng=FixedRng(rands=rands))
    assert result["hits"] == 9
    assert result["jackpot"] is True
    assert result["jackpot_gain"] == 500
    assert result["payout"] == 200 + result["bonus"] + 500


def test_flipper_invalid_power():
    with pytest.raises(ValueError):
        flipper.launch("ultra", 10)
