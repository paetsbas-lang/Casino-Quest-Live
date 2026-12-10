"""Tests du Memory et de la course de chevaux."""

import random

import pytest

from casino import horses, memory


class FixedRng:
    def __init__(self, shuffles=(), ints=(), choices=()):
        self.shuffles = list(shuffles)
        self.ints = list(ints)
        self.choices = list(choices)

    def shuffle(self, seq):
        order = self.shuffles.pop(0) if self.shuffles else range(len(seq))
        copy = [seq[i] for i in order]
        seq[:] = copy

    def randint(self, a, b):
        return self.ints.pop(0) if self.ints else a

    def choice(self, seq):
        return self.choices.pop(0) if self.choices else seq[0]


# ---------- Memory ----------

def test_memory_start():
    state = memory.start(60, rng=FixedRng(shuffles=[list(range(12))]))
    assert len(state["cards"]) == 12
    assert state["pairs"] == 0
    assert state["phase"] == "play"


def test_memory_pair_match():
    # Rangs fixés : A(0,1), K(2,3), Q(4,5), J(6,7), 10(8,9), 9(10,11) ; shuffle identité
    state = memory.start(60, rng=FixedRng(shuffles=[list(range(12))]))
    state["cards"] = [("A", "♠"), ("A", "♥"), ("K", "♠"), ("7", "♦")] + state["cards"][4:]
    r1 = memory.pick(state, 0)
    assert r1["matched"] is False
    r2 = memory.pick(state, 1)
    assert r2["matched"] is True
    assert state["pairs"] == 1
    assert state["revealed"][:2] == [True, True]


def test_memory_mismatch_rehides():
    state = memory.start(60, rng=FixedRng(shuffles=[list(range(12))]))
    state["cards"] = [("A", "♠"), ("K", "♥")] + state["cards"][2:]
    memory.pick(state, 0)
    result = memory.pick(state, 1)
    assert result["matched"] is False
    assert state["pairs"] == 0
    assert state["first"] is None


def test_memory_full_board_pays_2x():
    state = memory.start(60, rng=FixedRng(shuffles=[list(range(12))]))
    for pair in range(0, 12, 2):
        memory.pick(state, pair)
        memory.pick(state, pair + 1)
    assert state["phase"] == "done"
    assert state["return"] == 120  # 60 × 2


def test_memory_cashout_proportional():
    state = memory.start(60, rng=FixedRng(shuffles=[list(range(12))]))
    memory.pick(state, 0)
    memory.pick(state, 1)
    returned = memory.cashout(state)
    assert returned == 20  # 60 × 1/3


def test_memory_invalid_picks():
    state = memory.start(60, rng=FixedRng(shuffles=[list(range(12))]))
    with pytest.raises(ValueError):
        memory.pick(state, 12)
    memory.pick(state, 0)
    with pytest.raises(ValueError):
        memory.pick(state, 0)  # déjà retournée


# ---------- Chevaux ----------

def test_horse_invalid():
    with pytest.raises(ValueError):
        horses.race(0, 10)
    with pytest.raises(ValueError):
        horses.race(7, 10)
    with pytest.raises(ValueError):
        horses.race("x", 10)


def test_race_returns_winner_and_snapshots():
    result = horses.race(1, 100, rng=random)
    assert 1 <= result["winner"] <= 6
    assert len(result["snapshots"]) >= 2
    assert all(len(snap) == 6 for snap in result["snapshots"])
    assert result["snapshots"][-1][result["winner"] - 1] >= horses.FINISH


def test_race_payout():
    class WinnerRng:
        def __init__(self):
            self.calls = 0

        def randint(self, a, b):
            self.calls += 1
            return 3 if (self.calls - 1) % 6 == 0 else 1  # le cheval 1 court plus vite

    result = horses.race(1, 100, rng=WinnerRng())
    assert result["winner"] == 1
    assert result["payout"] == 550  # 100 × 5,5
