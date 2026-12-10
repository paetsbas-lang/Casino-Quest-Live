"""Tests des 8 mini-jeux du fichier casino-v2 : crash, grattage, roue,
craps, mines, poker flash, défi 7 et pair ou impair."""


import pytest

from casino import minis


class FixedRng:
    """RNG déterministe : random() → valeur fournie, randint → valeurs fournies."""

    def __init__(self, rands=(), ints=(), shuffles=None):
        self.rands = list(rands)
        self.ints = list(ints)
        self._shuffles = list(shuffles) if shuffles else None

    def random(self):
        return self.rands.pop(0) if self.rands else 0.99

    def randint(self, a, b):
        return self.ints.pop(0) if self.ints else a

    def shuffle(self, seq):
        if self._shuffles:
            order = self._shuffles.pop(0)
            copy = [seq[i] for i in order]
            seq[:] = copy


# ---------- Crash ----------

def test_crash_survives_and_pays():
    # pas d'explosion précoce (0.5 ≥ 0.4), crash_at = 1 + 0.99*4 = 4.96 → survit à x2
    result = minis.crash("x2", 10, rng=FixedRng(rands=[0.5, 0.99]))
    assert result["survived"] is True
    assert result["payout"] == 20


def test_crash_early_explosion_loses():
    # 40 % de chance : crash_at entre 1 et 1.3 → explose avant x1.5
    result = minis.crash("x15", 20, rng=FixedRng(rands=[0.0, 0.0]))
    assert result["survived"] is False
    assert result["payout"] == 0
    assert result["crash_at"] < 1.5


def test_crash_invalid_target():
    with pytest.raises(ValueError):
        minis.crash("x100", 10)


# ---------- Grattage ----------

def test_scratch_three_same_symbol():
    class ChoiceRng:
        def __init__(self, seq):
            self.seq = list(seq)

        def choice(self, pool):
            return self.seq.pop(0)

    result = minis.scratch(10, rng=ChoiceRng(["💎", "💎", "💎"]))
    assert result["won"] is True
    assert result["mult"] == 50
    assert result["payout"] == 500


def test_scratch_no_match_loses():
    class ChoiceRng:
        def __init__(self, seq):
            self.seq = list(seq)

        def choice(self, pool):
            return self.seq.pop(0)

    result = minis.scratch(10, rng=ChoiceRng(["🍒", "🍋", "🔔"]))
    assert result["won"] is False
    assert result["payout"] == 0


# ---------- Roue de la fortune ----------

def test_fortune_segment_range():
    result = minis.fortune(10, rng=FixedRng(ints=[15]))
    assert result["index"] == 15
    assert result["mult"] == 8
    assert result["payout"] == 80


def test_fortune_zero_segment_loses():
    result = minis.fortune(10, rng=FixedRng(ints=[3]))
    assert result["mult"] == 0
    assert result["payout"] == 0


# ---------- Craps ----------

def test_craps_pass_natural_wins():
    rng = FixedRng(ints=[3, 4])  # 3+4 = 7 → natural
    result = minis.craps("pass", 10, rng=rng)
    assert result["result"] == "win"
    assert result["payout"] == 20
    assert result["rolls"] == [7]


def test_craps_pass_craps_loses():
    rng = FixedRng(ints=[1, 1])  # 2 → craps
    result = minis.craps("pass", 10, rng=rng)
    assert result["result"] == "lose"
    assert result["payout"] == 0


def test_craps_point_then_hit():
    rng = FixedRng(ints=[2, 3, 2, 4, 2, 3])  # point 5, puis 6, puis 5
    result = minis.craps("pass", 10, rng=rng)
    assert result["point"] == 5
    assert result["result"] == "win"
    assert result["rolls"] == [5, 6, 5]


def test_craps_dont_pass_seven_out_wins():
    rng = FixedRng(ints=[3, 2, 3, 4])  # point 5, puis 7 → dont_pass gagne
    result = minis.craps("dont_pass", 10, rng=rng)
    assert result["point"] == 5
    assert result["result"] == "win"
    assert result["payout"] == 20


def test_craps_dont_pass_twelve_pushes():
    rng = FixedRng(ints=[6, 6])  # 12 → push
    result = minis.craps("dont_pass", 10, rng=rng)
    assert result["result"] == "push"
    assert result["payout"] == 10


def test_craps_invalid_side():
    with pytest.raises(ValueError):
        minis.craps("milieu", 10)


# ---------- Mines ----------

def test_mines_safe_cell_pays_14x():
    rng = FixedRng(shuffles=[[3, 4, 5, 0, 1, 2, 6, 7, 8]])
    result = minis.mines(0, 10, rng=rng)
    assert result["hit"] is False
    assert result["payout"] == 14


def test_mines_bomb_loses():
    rng = FixedRng(shuffles=[[0, 1, 2, 3, 4, 5, 6, 7, 8]])
    result = minis.mines(0, 10, rng=rng)
    assert result["hit"] is True
    assert result["bombs"] == [0, 1, 2]
    assert result["payout"] == 0


def test_mines_invalid_pick():
    with pytest.raises(ValueError):
        minis.mines(9, 10)
    with pytest.raises(ValueError):
        minis.mines(-1, 10)


# ---------- Poker flash ----------

def _hand(hand):
    return hand


def test_pflash_paire_wins():
    deck = [("A", "♠"), ("A", "♥"), ("2", "♦"), ("7", "♣"), ("9", "♠")] + [("2", "♣")] * 47
    result = minis.poker_flash("paire", 10, deck=deck)
    assert result["won"] is True
    assert result["payout"] == 20
    assert result["label"] == "Paire"


def test_pflash_nothing_loses():
    deck = [("A", "♠"), ("3", "♥"), ("5", "♦"), ("7", "♣"), ("9", "♠")] + [("2", "♣")] * 47
    result = minis.poker_flash("brelan", 10, deck=deck)
    assert result["won"] is False
    assert result["payout"] == 0


def test_pflash_couleur_pays_25x():
    deck = [("A", "♠"), ("3", "♠"), ("5", "♠"), ("7", "♠"), ("9", "♠")] + [("2", "♣")] * 47
    result = minis.poker_flash("couleur", 10, deck=deck)
    assert result["won"] is True
    assert result["payout"] == 250


def test_pflash_quinte_pays_20x():
    deck = [("2", "♠"), ("3", "♥"), ("4", "♦"), ("5", "♣"), ("6", "♠")] + [("7", "♣")] * 47
    result = minis.poker_flash("quinte", 10, deck=deck)
    assert result["won"] is True
    assert result["payout"] == 200


def test_pflash_invalid_choice():
    with pytest.raises(ValueError):
        minis.poker_flash("carré", 10)


# ---------- Défi 7 ----------

def test_dice7_exact_seven_pays_5x():
    rng = FixedRng(ints=[3, 4])
    result = minis.dice7("exact", 10, rng=rng)
    assert result["total"] == 7
    assert result["won"] is True
    assert result["payout"] == 50


def test_dice7_more_loses_on_seven():
    rng = FixedRng(ints=[3, 4])
    result = minis.dice7("more", 10, rng=rng)
    assert result["won"] is False


def test_dice7_less_wins():
    rng = FixedRng(ints=[2, 3])
    result = minis.dice7("less", 10, rng=rng)
    assert result["total"] == 5
    assert result["won"] is True
    assert result["payout"] == 20


def test_dice7_invalid():
    with pytest.raises(ValueError):
        minis.dice7("egal", 10)


# ---------- Pair ou impair ----------

def test_parimp_pair_wins():
    rng = FixedRng(ints=[14])
    result = minis.parimp("pair", 10, rng=rng)
    assert result["number"] == 14
    assert result["won"] is True
    assert result["payout"] == 20


def test_parimp_loses():
    rng = FixedRng(ints=[7])
    result = minis.parimp("pair", 10, rng=rng)
    assert result["won"] is False
    assert result["payout"] == 0


def test_parimp_invalid():
    with pytest.raises(ValueError):
        minis.parimp("les-deux", 10)
