"""Tests de Plinko, Yam's Express, Loto Express, Pile ou Face et Chifoumi."""

import random

import pytest

from casino import flip, loto, plinko, rps, yams


class FixedInts:
    """randint → valeurs fournies ; choice → valeurs fournies."""

    def __init__(self, ints=(), choices=()):
        self.ints = list(ints)
        self.choices = list(choices)

    def randint(self, a, b):
        return self.ints.pop(0) if self.ints else a

    def choice(self, seq):
        return self.choices.pop(0) if self.choices else seq[0]

    def sample(self, seq, k):
        return self.ints[:k]


# ---------- Plinko ----------

def test_plinko_all_left_pays_edge():
    result = plinko.drop(10, rng=FixedInts(ints=[0] * 8))
    assert result["bucket"] == 0
    assert result["payout"] == 150  # 10 × 15


def test_plinko_center_pays_little():
    result = plinko.drop(10, rng=FixedInts(ints=[1, 0] * 4))
    assert result["bucket"] == 4
    assert result["payout"] == 2  # 10 × 0.2


def test_plinko_path_length():
    result = plinko.drop(10, rng=random)
    assert len(result["path"]) == plinko.ROWS
    assert 0 <= result["bucket"] <= plinko.ROWS


# ---------- Yam's ----------

def test_yams_pays_30x():
    result = yams.roll(10, rng=FixedInts(ints=[3, 3, 3, 3, 3]))
    assert result["combination"] == "Yams"
    assert result["payout"] == 300


def test_carre_pays_10x():
    result = yams.roll(10, rng=FixedInts(ints=[6, 6, 6, 6, 2]))
    assert result["combination"] == "Carré"
    assert result["payout"] == 100


def test_full_pays_5x():
    result = yams.roll(20, rng=FixedInts(ints=[2, 2, 2, 5, 5]))
    assert result["combination"] == "Full"
    assert result["payout"] == 100


def test_grande_suite_pays_4x():
    result = yams.roll(25, rng=FixedInts(ints=[1, 2, 3, 4, 5]))
    assert result["combination"] == "Grande suite"
    assert result["payout"] == 100


def test_brelan_et_double_paire():
    assert yams.roll(10, rng=FixedInts(ints=[4, 4, 4, 1, 2]))["mult"] == 2
    assert yams.roll(10, rng=FixedInts(ints=[4, 4, 2, 2, 6]))["mult"] == 1


def test_nothing_pays_zero():
    # 1-2-4-5-6 : pas de paire, pas de suite (3 manque)
    result = yams.roll(10, rng=FixedInts(ints=[1, 2, 4, 5, 6]))
    assert result["combination"] is None
    assert result["payout"] == 0


# ---------- Loto ----------

def test_loto_validation():
    with pytest.raises(ValueError):
        loto.play([1, 2, 3], 10)
    with pytest.raises(ValueError):
        loto.play([1, 2, 3, 4, 5, 6], 10)
    with pytest.raises(ValueError):
        loto.play([1, 1, 2, 3, 4], 10)
    with pytest.raises(ValueError):
        loto.play([0, 1, 2, 3, 4], 10)


def test_loto_five_hits_pays_500x():
    rng = FixedInts(ints=[7, 11, 22, 3, 15])
    result = loto.play([7, 11, 22, 3, 15], 20, rng=rng)
    assert result["hits"] == 5
    assert result["payout"] == 20 * 500


def test_loto_two_hits_pays_3x():
    rng = FixedInts(ints=[1, 2, 20, 21, 22])
    result = loto.play([1, 2, 3, 4, 5], 10, rng=rng)
    assert result["hits"] == 2
    assert result["payout"] == 30


def test_loto_no_hits_loses():
    rng = FixedInts(ints=[10, 11, 12, 13, 14])
    result = loto.play([1, 2, 3, 4, 5], 10, rng=rng)
    assert result["hits"] == 0
    assert result["payout"] == 0


# ---------- Pile ou Face ----------

def test_flip_wins():
    result = flip.flip(50, "pile", rng=FixedInts(choices=["pile"]))
    assert result["won"] is True
    assert result["payout"] == 100


def test_flip_loses():
    result = flip.flip(50, "pile", rng=FixedInts(choices=["face"]))
    assert result["won"] is False
    assert result["payout"] == 0


def test_flip_invalid_choice():
    with pytest.raises(ValueError):
        flip.flip(10, "tranche")


# ---------- Chifoumi ----------

def test_chifoumi_win():
    result = rps.play(40, "pierre", rng=FixedInts(choices=["ciseaux"]))
    assert result["result"] == "win"
    assert result["payout"] == 80


def test_chifoumi_push():
    result = rps.play(40, "pierre", rng=FixedInts(choices=["pierre"]))
    assert result["result"] == "push"
    assert result["payout"] == 40


def test_chifoumi_lose():
    result = rps.play(40, "pierre", rng=FixedInts(choices=["feuille"]))
    assert result["result"] == "lose"
    assert result["payout"] == 0


def test_chifoumi_invalid():
    with pytest.raises(ValueError):
        rps.play(10, "puits")
