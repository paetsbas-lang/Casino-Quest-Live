"""Tests du Solitaire Casino (Golf)."""

import pytest

from casino import golf
from casino.cards import new_deck


def make_state(bet=50, waste=None, columns=None, stock=()):
    """Construit un état contrôlé pour les tests (cartes = tuples (rang, couleur))."""
    if columns is None:
        columns = [[("3", "♠"), ("2", "♠")], [("4", "♠")], [], [("5", "♠")], [("6", "♠")]]
    if waste is None:
        waste = ("A", "♠")
    return {
        "bet": bet,
        "columns": columns,
        "waste": waste,
        "stock": list(stock),
        "cleared": 0,
        "phase": "play",
        "return": None,
    }


def test_play_adjacent_card():
    state = make_state()
    result = golf.play_card(state, 0)  # 2 au-dessus de l'As
    assert result["finished"] is False
    assert state["cleared"] == 1
    assert state["waste"][0] == "2"
    assert state["columns"][0] == [("3", "♠")]


def test_play_card_below_also_allowed():
    state = make_state(columns=[[("K", "♠")], [], [], [], []], waste=("A", "♠"))
    result = golf.play_card(state, 0)  # Roi sur As : boucle autorisée
    assert state["cleared"] == 1


def test_play_non_adjacent_rejected():
    state = make_state(columns=[[("7", "♠")], [], [], [], []], waste=("A", "♠"))
    with pytest.raises(ValueError):
        golf.play_card(state, 0)


def test_empty_column_rejected():
    state = make_state()
    with pytest.raises(ValueError):
        golf.play_card(state, 2)


def test_invalid_column():
    state = make_state()
    with pytest.raises(ValueError):
        golf.play_card(state, 9)


def test_draw_stock():
    state = make_state(stock=[("9", "♠")])
    result = golf.draw_stock(state)
    assert result["waste"][0] == "9"
    assert state["stock"] == []


def test_draw_empty_stock_rejected():
    state = make_state()
    with pytest.raises(ValueError):
        golf.draw_stock(state)


def test_cashout_proportional():
    state = make_state()
    golf.play_card(state, 0)  # 1 carte dégagée sur 25 → ×4 × 1/25
    result = golf.cashout(state)
    assert result["return"] == int(50 * 4 * 1 / 25)  # 8


def test_full_clear_pays_5x():
    state = make_state(bet=100, columns=[[], [], [], [], []], waste=("A", "♠"))
    state["cleared"] = golf.TOTAL_TABLE
    result = golf.cashout(state)
    assert result["return"] == 500  # 100 × 5


def test_start_deals_full_layout():
    deck = new_deck()
    state = golf.start(50, deck=deck)
    assert len(state["columns"]) == 5
    assert all(len(col) == 5 for col in state["columns"])
    assert len(state["stock"]) == 52 - 25 - 1
