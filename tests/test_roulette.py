"""Tests de la roulette européenne."""

import random

import pytest

from casino import roulette

class FixedRng:
    """Générateur qui renvoie toujours le même numéro."""

    def __init__(self, number):
        self.number = number

    def randint(self, low, high):
        return self.number



def test_colors():
    assert roulette.color_of(0) == "green"
    assert roulette.color_of(32) == "red"
    assert roulette.color_of(33) == "black"


def test_straight_payout_36x():
    result = roulette.spin("straight", 17, 10, rng=FixedRng(17))
    assert result["number"] == 17
    assert result["payout"] == 360


def test_zero_loses_outside_bets():
    for bet_type in ("red", "black", "even", "odd", "low", "high"):
        assert not roulette._bet_wins(bet_type, None, 0)


def test_outside_bets_consistency():
    rng = random.Random(42)
    for _ in range(300):
        number = rng.randint(0, 36)
        color = roulette.color_of(number)
        assert roulette._bet_wins("red", None, number) == (color == "red")
        assert roulette._bet_wins("black", None, number) == (color == "black")
        if number:
            assert roulette._bet_wins("even", None, number) == (number % 2 == 0)
            assert roulette._bet_wins("odd", None, number) == (number % 2 == 1)
            assert roulette._bet_wins("low", None, number) == (number <= 18)
            assert roulette._bet_wins("high", None, number) == (number >= 19)


def test_dozen_and_column():
    rng = random.Random(7)
    for _ in range(200):
        number = rng.randint(1, 36)
        dozen = (number - 1) // 12 + 1
        column = (number - 1) % 3 + 1
        assert roulette._bet_wins("dozen", dozen, number)
        assert roulette._bet_wins("column", column, number)
        assert not roulette._bet_wins("dozen", dozen % 3 + 1, number)


def test_even_money_payout():
    result = roulette.spin("red", None, 25, rng=FixedRng(32))
    assert result["number"] == 32
    assert result["payout"] == 50


def test_invalid_bet_type():
    with pytest.raises(ValueError):
        roulette.spin("magic", None, 10)


def test_invalid_straight_value():
    with pytest.raises(ValueError):
        roulette.spin("straight", 37, 10)
    with pytest.raises(ValueError):
        roulette.spin("straight", "17", 10)


def test_invalid_dozen_value():
    with pytest.raises(ValueError):
        roulette.spin("dozen", 4, 10)


def test_spin_always_returns_number_in_range():
    rng = random.Random(99)
    for _ in range(500):
        result = roulette.spin("red", None, 5, rng=rng)
        assert 0 <= result["number"] <= 36
        assert result["color"] == roulette.color_of(result["number"])


# ---------- Variante américaine (double zéro) ----------


def test_american_color_of_00():
    assert roulette.color_of(37) == "green"


def test_american_straight_00_pays_36x():
    result = roulette.spin("straight", "00", 10, variant="us", rng=FixedRng(37))
    assert result["number"] == "00"
    assert result["color"] == "green"
    assert result["payout"] == 360


def test_american_double_zero_loses_outside_bets():
    for bet_type in ("red", "black", "even", "odd", "low", "high"):
        assert not roulette._bet_wins(bet_type, None, 37)


def test_american_odd_37_is_not_a_win():
    # 37 est impair en interne mais représente le 00 : les paris extérieurs perdent.
    assert not roulette._bet_wins("odd", None, 37)
    assert not roulette._bet_wins("high", None, 37)


def test_american_random_numbers_in_range():
    rng = random.Random(5)
    for _ in range(300):
        result = roulette.spin("red", None, 5, variant="us", rng=rng)
        assert result["number"] == "00" or 0 <= result["number"] <= 36
        assert result["color"] in ("red", "black", "green")


def test_european_rejects_00():
    with pytest.raises(ValueError):
        roulette.spin("straight", "00", 10)


def test_american_rejects_integer_37():
    with pytest.raises(ValueError):
        roulette.spin("straight", 37, 10, variant="us")


def test_unknown_variant():
    with pytest.raises(ValueError):
        roulette.spin("red", None, 10, variant="martienne")
