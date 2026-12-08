"""Tests du Hi-Lo (Plus ou Moins)."""

import pytest

from casino import hilo


def test_start_deals_first_card():
    state = hilo.start(100, deck=[("5", "♠"), ("9", "♥"), ("2", "♣")])
    assert state["current"] == ("5", "♠")
    assert state["streak"] == 0
    assert state["phase"] == "guess"
    view = hilo.public_view(state)
    assert view["potential"] == 100
    assert view["bet"] == 100


def test_guess_higher_wins():
    state = hilo.start(100, deck=[("5", "♠"), ("9", "♥")])
    result = hilo.guess(state, "up")
    assert result["won"] is True
    assert state["current"] == ("9", "♥")
    assert state["streak"] == 1
    assert result["return"] == 185  # int(100 * 1.85)


def test_guess_lower_loses_everything():
    state = hilo.start(100, deck=[("9", "♠"), ("2", "♣")])
    result = hilo.guess(state, "up")
    assert result["won"] is False
    assert state["phase"] == "done"
    assert state["return"] == 0


def test_tie_counts_as_win():
    state = hilo.start(100, deck=[("7", "♠"), ("7", "♥")])
    result = hilo.guess(state, "down")
    assert result["won"] is True


def test_streak_multiplies_potential():
    state = hilo.start(100, deck=[("2", "♠"), ("4", "♥"), ("6", "♦")])
    hilo.guess(state, "up")
    hilo.guess(state, "up")
    assert state["streak"] == 2
    assert hilo.potential(state) == 342  # int(100 * 1.85**2)


def test_cashout_after_win():
    state = hilo.start(100, deck=[("5", "♠"), ("9", "♥")])
    hilo.guess(state, "up")
    assert hilo.cashout(state) == 185
    assert state["phase"] == "done"
    with pytest.raises(ValueError):
        hilo.guess(state, "up")


def test_cashout_without_guess_returns_bet():
    state = hilo.start(50)
    assert hilo.cashout(state) == 50


def test_invalid_direction():
    state = hilo.start(100)
    with pytest.raises(ValueError):
        hilo.guess(state, "sideways")


def test_deck_exhaustion_reshuffles():
    state = hilo.start(100, deck=[("5", "♠")])
    result = hilo.guess(state, "up")  # le paquet est vide : remélange interne
    assert "won" in result
    assert result["won"] in (True, False)
