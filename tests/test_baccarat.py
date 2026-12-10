"""Tests du baccarat : totaux, règles de tirage, paiements.

Paquets listés dans l'ordre de distribution : joueur (2 cartes),
banque (2 cartes), puis cartes de tirage éventuelles.
"""

import pytest

from casino import baccarat


def test_card_scores():
    assert baccarat.card_score(("9", "♠")) == 9
    assert baccarat.card_score(("A", "♠")) == 1
    assert baccarat.card_score(("K", "♠")) == 0
    assert baccarat.card_score(("10", "♠")) == 0


def test_hand_total_modulo_10():
    assert baccarat.hand_total([("9", "♠"), ("7", "♦")]) == 6
    assert baccarat.hand_total([("9", "♠"), ("9", "♦"), ("5", "♣")]) == 3


def test_natural_nine_no_third_card():
    deck = [("9", "♠"), ("K", "♥"), ("3", "♦"), ("4", "♣")]
    result = baccarat.play("player", 100, deck=deck)
    assert len(result["player"]) == 2
    assert result["playerTotal"] == 9
    assert result["winner"] == "player"
    assert result["payout"] == 200


def test_natural_banker_stops_drawing():
    deck = [("5", "♠"), ("K", "♥"), ("8", "♦"), ("Q", "♣")]
    result = baccarat.play("player", 100, deck=deck)
    assert len(result["player"]) == 2
    assert len(result["banker"]) == 2
    assert result["winner"] == "banker"


def test_player_draws_on_five():
    deck = [("5", "♠"), ("K", "♥"), ("2", "♦"), ("2", "♣"), ("9", "♦")]
    result = baccarat.play("player", 100, deck=deck)
    assert len(result["player"]) == 3
    assert len(result["banker"]) == 2
    assert result["winner"] == "tie"


def test_banker_stands_on_7():
    deck = [("5", "♠"), ("K", "♥"), ("6", "♦"), ("A", "♣"), ("9", "♦")]
    result = baccarat.play("player", 100, deck=deck)
    assert len(result["banker"]) == 2
    assert result["bankerTotal"] == 7


def test_payouts_player():
    deck = [("9", "♠"), ("K", "♥"), ("3", "♦"), ("4", "♣")]
    assert baccarat.play("player", 100, deck=deck)["payout"] == 200
    assert baccarat.play("banker", 100, deck=deck)["payout"] == 0
    assert baccarat.play("tie", 100, deck=deck)["payout"] == 0


def test_banker_payout_with_commission():
    deck = [("9", "♠"), ("4", "♣"), ("9", "♦"), ("K", "♥")]
    result = baccarat.play("banker", 100, deck=deck)
    assert result["winner"] == "banker"
    assert result["payout"] == 195


def test_tie_payout():
    deck = [("9", "♠"), ("K", "♥"), ("9", "♦"), ("Q", "♣")]
    result = baccarat.play("tie", 100, deck=deck)
    assert result["winner"] == "tie"
    assert result["payout"] == 900


def test_invalid_bet_type():
    with pytest.raises(ValueError):
        baccarat.play("dragon", 100)


def test_play_returns_bet_type():
    """Le serveur doit renvoyer betType pour que le front sache si le pari gagne."""
    result = baccarat.play("player", 50)
    assert result["betType"] == "player"
    assert result["betType"] in ("player", "banker", "tie")
