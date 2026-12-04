"""Tests du blackjack : valeurs de mains, règles de paiement, déroulé de manche.

Dans ces tests, les paquets sont listés dans l'ordre de distribution :
joueur (2 cartes), croupier (2 cartes), puis cartes de tirage.
"""

import pytest

from casino import blackjack


def test_hand_value_with_aces():
    assert blackjack.hand_value([("A", "♠"), ("K", "♥")]) == 21
    assert blackjack.hand_value([("A", "♠"), ("A", "♥")]) == 12
    assert blackjack.hand_value([("A", "♠"), ("A", "♥"), ("9", "♦")]) == 21
    assert blackjack.hand_value([("A", "♠"), ("A", "♥"), ("A", "♦"), ("A", "♣")]) == 14


def test_is_blackjack():
    assert blackjack.is_blackjack([("A", "♠"), ("K", "♥")])
    assert not blackjack.is_blackjack([("9", "♠"), ("Q", "♥"), ("2", "♦")])
    assert not blackjack.is_blackjack([("A", "♠"), ("A", "♥")])


def test_start_distributes_four_cards():
    state = blackjack.start(100, deck=[("2", "♠"), ("3", "♥"), ("4", "♦"), ("5", "♣")])
    assert len(state["player"]) == 2
    assert len(state["dealer"]) == 2
    assert state["phase"] == "player"
    assert state["bet"] == 100


def test_start_with_player_natural_pays_32():
    deck = [("A", "♠"), ("K", "♥"), ("2", "♦"), ("5", "♣")]
    state = blackjack.start(100, deck=deck)
    assert state["result"] == "blackjack"
    assert state["return"] == 250


def test_start_double_natural_is_push():
    deck = [("A", "♠"), ("K", "♥"), ("A", "♦"), ("Q", "♣")]
    state = blackjack.start(100, deck=deck)
    assert state["result"] == "push"
    assert state["return"] == 100


def test_player_bust_loses():
    deck = [("K", "♠"), ("Q", "♥"), ("2", "♦"), ("3", "♣"), ("10", "♦")]
    state = blackjack.start(100, deck=deck)
    blackjack.hit(state)
    assert state["result"] == "lose"
    assert state["return"] == 0


def test_dealer_hits_until_17():
    deck = [("10", "♠"), ("9", "♥"), ("10", "♦"), ("5", "♣"), ("2", "♦")]
    state = blackjack.start(100, deck=deck)
    blackjack.stand(state)
    assert blackjack.hand_value(state["dealer"]) == 17
    assert state["result"] == "win"


def test_dealer_bust_player_wins():
    deck = [("10", "♠"), ("9", "♥"), ("10", "♦"), ("6", "♣"), ("10", "♦")]
    state = blackjack.start(100, deck=deck)
    blackjack.stand(state)
    assert state["result"] == "win"
    assert state["return"] == 200


def test_push_returns_bet():
    deck = [("10", "♠"), ("K", "♥"), ("10", "♦"), ("Q", "♣")]
    state = blackjack.start(100, deck=deck)
    blackjack.stand(state)
    assert state["result"] == "push"
    assert state["return"] == 100


def test_double_doubles_bet_and_settles():
    deck = [("5", "♠"), ("10", "♦"), ("Q", "♥"), ("7", "♣"), ("6", "♦")]
    state = blackjack.start(100, deck=deck)
    blackjack.double(state)
    assert state["bet"] == 200
    assert state["phase"] == "done"
    assert blackjack.hand_value(state["player"]) == 21


def test_action_after_done_raises():
    deck = [("10", "♠"), ("K", "♥"), ("10", "♦"), ("Q", "♣")]
    state = blackjack.start(100, deck=deck)
    blackjack.stand(state)
    with pytest.raises(ValueError):
        blackjack.hit(state)


def test_public_view_hides_hole_card():
    deck = [("10", "♠"), ("6", "♦"), ("9", "♥"), ("8", "♣")]
    state = blackjack.start(100, deck=deck)
    view = blackjack.public_view(state)
    assert view["dealer"][1] == ["?", "?"]
    assert view["dealerValue"] == "?"
    blackjack.stand(state)
    view = blackjack.public_view(state)
    assert view["dealer"][1] == ("8", "♣")
    assert view["dealerValue"] == "17"


def test_soft_value_display():
    deck = [("A", "♠"), ("6", "♦"), ("9", "♥"), ("6", "♣")]
    state = blackjack.start(100, deck=deck)
    assert blackjack.hand_value_display(state["player"]) == "7/17"
