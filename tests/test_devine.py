"""Tests du jeu Devine le chiffre."""

import pytest

from casino import devine


class FixedRng:
    def __init__(self, value):
        self.value = value

    def randint(self, a, b):
        return self.value


def test_start_state():
    state = devine.start(50, rng=FixedRng(23))
    assert state["target"] == 23
    assert state["tries_left"] == devine.MAX_TRIES
    assert state["phase"] == "play"


def test_correct_guess_first_try_pays_5x():
    state = devine.start(40, rng=FixedRng(23))
    result = devine.guess(state, 23)
    assert result["won"] is True
    assert result["hint"] == "egal"
    assert state["return"] == 200  # 40 × 5 (6 essais restants → 2 + 3)


def test_hint_plus_haut_et_plus_bas():
    state = devine.start(10, rng=FixedRng(25))
    assert devine.guess(state, 10)["hint"] == "plus_haut"
    assert devine.guess(state, 40)["hint"] == "plus_bas"
    assert state["tries_left"] == devine.MAX_TRIES - 2
    assert state["phase"] == "play"


def test_out_of_tries_loses():
    state = devine.start(10, rng=FixedRng(50))
    for _ in range(devine.MAX_TRIES):
        result = devine.guess(state, 1)
    assert state["phase"] == "done"
    assert state["won"] is False
    assert state["return"] == 0


def test_invalid_guess_rejected():
    state = devine.start(10, rng=FixedRng(1))
    with pytest.raises(ValueError):
        devine.guess(state, 0)
    with pytest.raises(ValueError):
        devine.guess(state, 51)
    with pytest.raises(ValueError):
        devine.guess(state, "abc")


def test_guess_after_done_rejected():
    state = devine.start(10, rng=FixedRng(1))
    devine.guess(state, 1)
    with pytest.raises(ValueError):
        devine.guess(state, 1)
