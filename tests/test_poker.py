"""Tests du poker vidéo (Jacks or Better)."""

import pytest

from casino import poker


def test_royal_flush():
    hand = [("10", "♠"), ("J", "♠"), ("Q", "♠"), ("K", "♠"), ("A", "♠")]
    name, mult = poker.evaluate(hand)
    assert name == "Quinte flush royale"
    assert mult == 250


def test_straight_flush():
    hand = [("5", "♥"), ("6", "♥"), ("7", "♥"), ("8", "♥"), ("9", "♥")]
    assert poker.evaluate(hand) == ("Quinte flush", 50)


def test_wheel_straight_flush_is_straight_flush():
    hand = [("A", "♦"), ("2", "♦"), ("3", "♦"), ("4", "♦"), ("5", "♦")]
    assert poker.evaluate(hand) == ("Quinte flush", 50)


def test_four_of_a_kind():
    hand = [("7", "♠"), ("7", "♥"), ("7", "♦"), ("7", "♣"), ("K", "♠")]
    assert poker.evaluate(hand) == ("Carré", 25)


def test_full_house():
    hand = [("7", "♠"), ("7", "♥"), ("7", "♦"), ("K", "♣"), ("K", "♠")]
    assert poker.evaluate(hand) == ("Full", 9)


def test_flush():
    hand = [("2", "♣"), ("5", "♣"), ("9", "♣"), ("J", "♣"), ("K", "♣")]
    assert poker.evaluate(hand) == ("Couleur", 6)


def test_straight():
    hand = [("5", "♥"), ("6", "♦"), ("7", "♠"), ("8", "♣"), ("9", "♥")]
    assert poker.evaluate(hand) == ("Quinte", 4)


def test_wheel_straight():
    hand = [("A", "♥"), ("2", "♦"), ("3", "♠"), ("4", "♣"), ("5", "♥")]
    assert poker.evaluate(hand) == ("Quinte", 4)


def test_three_of_a_kind():
    hand = [("9", "♠"), ("9", "♥"), ("9", "♦"), ("2", "♣"), ("K", "♠")]
    assert poker.evaluate(hand) == ("Brelan", 3)


def test_two_pair():
    hand = [("9", "♠"), ("9", "♥"), ("2", "♦"), ("2", "♣"), ("K", "♠")]
    assert poker.evaluate(hand) == ("Double paire", 2)


def test_jacks_or_better_pair():
    assert poker.evaluate([("J", "♠"), ("J", "♥"), ("2", "♦"), ("5", "♣"), ("K", "♠")]) == (
        "Paire de valets ou mieux",
        1,
    )
    assert poker.evaluate([("A", "♠"), ("A", "♥"), ("2", "♦"), ("5", "♣"), ("K", "♠")])[1] == 1


def test_low_pair_loses():
    assert poker.evaluate([("9", "♠"), ("9", "♥"), ("2", "♦"), ("5", "♣"), ("K", "♠")]) == (None, 0)


def test_deal_and_draw():
    state = poker.deal(10)
    assert len(state["hand"]) == 5
    assert len(state["deck"]) == 47
    original = list(state["hand"])
    result = poker.draw(state, [0, 2])
    assert result["hand"][0] == original[0]
    assert result["hand"][2] == original[2]
    assert len(result["hand"]) == 5


def test_draw_replaces_all_when_no_holds():
    state = poker.deal(10)
    result = poker.draw(state, [])
    assert len(result["hand"]) == 5


def test_invalid_hold_index():
    state = poker.deal(10)
    with pytest.raises(ValueError):
        poker.draw(state, [7])
