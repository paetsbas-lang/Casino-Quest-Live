"""Tests du Duel (Bataille + Uno) contre Jemo."""

import pytest

from casino import duel

R = "rouge"
B = "bleu"
V = "vert"


def test_deck_composition():
    deck = duel.new_deck()
    assert len(deck) == 44
    assert sum(1 for c in deck if c[0] == duel.JOKER) == 4


def test_new_game_splits_piles():
    deck = [(str(i), R) for i in range(10)] + [(str(i), B) for i in range(10)]
    deck += [(str(i), V) for i in range(10)] + [("4", "jaune")] * 14
    state = duel.new_game(deck=deck)
    assert len(state["playerPile"]) == 22
    assert len(state["aiPile"]) == 22


def test_higher_card_wins():
    deck = [("9", R), ("3", R), ("5", B), ("2", B)]
    state = duel.new_game(deck=deck)
    result = duel.play(state)
    assert result["winner"] == "player"
    assert result["playerWon"] == 2
    assert result["aiWon"] == 0


def test_lower_card_loses():
    deck = [("1", R), ("3", R), ("5", B), ("9", B)]
    state = duel.new_game(deck=deck)
    result = duel.play(state)
    assert result["winner"] == "ai"
    assert result["aiWon"] == 2


def test_joker_beats_everything():
    deck = [(duel.JOKER, R), ("3", R), ("9", B), ("2", B)]
    state = duel.new_game(deck=deck)
    result = duel.play(state)
    assert result["winner"] == "player"
    assert len(result["flips"]) == 1


def test_tie_triggers_war():
    deck = [("7", R), ("2", R), ("1", R), ("7", B), ("9", B), ("4", B)]
    state = duel.new_game(deck=deck)
    result = duel.play(state)
    assert any(f["war"] for f in result["flips"])
    assert result["winner"] == "ai"
    assert result["aiWon"] == 4
    assert result["playerWon"] == 0


def test_bonus_with_active_color():
    deck = [("9", R), ("3", R), ("5", B), ("2", B), ("8", V), ("4", V), ("6", R), ("1", B)]
    state = duel.new_game(deck=deck)
    state["aiWon"].append(("3", V))
    state["activeColor"] = R
    result = duel.play(state)
    assert result["winner"] == "player"
    assert result["bonus"] is True
    assert result["playerWon"] == 3


def test_finished_when_pile_empty():
    deck = [("9", R), ("3", R), ("5", B), ("2", B)]
    state = duel.new_game(deck=deck)
    duel.play(state)
    result = duel.play(state)
    assert result["finished"] is True
    assert result["finalWinner"] == "player"


def test_play_after_finished_raises():
    deck = [("9", R), ("3", R), ("5", B), ("2", B)]
    state = duel.new_game(deck=deck)
    duel.play(state)
    duel.play(state)
    with pytest.raises(ValueError):
        duel.play(state)


def test_public_view():
    deck = [("9", R), ("3", R), ("5", B), ("2", B)]
    state = duel.new_game(deck=deck)
    duel.play(state)
    duel.play(state)
    view = duel.public_view(state)
    assert view["playerPile"] == 0
    assert view["finalWinner"] == "player"
    assert view["lastFlips"][0]["player"] == ("3", R)
