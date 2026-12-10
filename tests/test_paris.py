"""Tests du mini jeu de paris (carnet de paris)."""

import pytest

from casino.paris import BY_ID, PROPS, play


class FixedRng:
    def __init__(self, values):
        self.values = list(values)

    def randint(self, a, b):
        return self.values.pop(0)


def test_props_catalog():
    ids = [p["id"] for p in PROPS]
    assert len(ids) == len(set(ids)) == 8
    for prop in PROPS:
        assert prop["odds"] > 1
        assert prop["kind"] in ("card", "dice")


def test_unknown_prop_rejected():
    with pytest.raises(ValueError):
        play("marche_lune", 10)
    with pytest.raises(ValueError):
        play("rouge", 0)


def test_rouge_win_with_fixed_deck():
    deck = [("7", "\u2665"), ("2", "\u2660")]
    result = play("rouge", 100, deck=deck)
    assert result["won"] is True
    assert result["payout"] == 190
    assert result["card"] == ["7", "\u2665"]
    assert deck[0] == ("2", "\u2660")  # pop(0) : la carte vient du debut


def test_noir_lose():
    result = play("noir", 50, deck=[("K", "\u2666"), ("3", "\u2663")])
    assert result["won"] is False
    assert result["payout"] == 0


def test_ace_pays_eleven():
    result = play("as", 100, deck=[("A", "\u2663")])
    assert result["won"] is True
    assert result["payout"] == 1100


def test_figure_win():
    result = play("figure", 25, deck=[("Q", "\u2660")])
    assert result["won"] is True
    assert result["payout"] == 100


def test_somme7_with_fixed_rng():
    result = play("somme7", 100, rng=FixedRng([3, 4]))
    assert result["dice"] == [3, 4]
    assert result["won"] is True
    assert result["payout"] == 550


def test_double_win():
    result = play("double", 20, rng=FixedRng([6, 6]))
    assert result["won"] is True
    assert result["payout"] == 110


def test_six_win_and_lose():
    won = play("six", 10, rng=FixedRng([2, 6]))
    assert won["won"] is True
    assert won["payout"] == 31
    lost = play("six", 10, rng=FixedRng([2, 5]))
    assert lost["won"] is False
    assert lost["payout"] == 0


def test_every_prop_id_has_kind_and_label():
    for prop_id, prop in BY_ID.items():
        assert prop["id"] == prop_id
        assert prop["label"]
        assert prop["detail"]
