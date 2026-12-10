"""Solitaire Casino (Golf) : vide les 5 colonnes en enchaînant ±1 sur la carte visible.

- Une carte de colonne jouable si son rang est juste au-dessus ou juste en dessous
  de la carte visible (l'As et le Roi se suivent en boucle).
- Le talon (stock) donne une nouvelle carte visible quand tu es bloqué.
- Encaisse quand tu veux : ×4 proportionnel aux cartes dégagées, ×5 si table vide !
"""

import random

from casino.cards import RANKS, shuffled_deck

COLS = 5
ROWS = 5
TOTAL_TABLE = COLS * ROWS
FULL_MULT = 5
BASE_MULT = 4


def _rank_index(card):
    return RANKS.index(card[0])


def _adjacent(rank_a, rank_b):
    ia, ib = _rank_index((rank_a, "")), _rank_index((rank_b, ""))
    diff = abs(ia - ib)
    return diff == 1 or diff == len(RANKS) - 1  # l'As suit le Roi


def start(bet, deck=None):
    deck = list(deck) if deck is not None else shuffled_deck()
    columns = [deck[i * ROWS : (i + 1) * ROWS] for i in range(COLS)]
    waste = deck[TOTAL_TABLE]
    stock = deck[TOTAL_TABLE + 1 :]
    return {
        "bet": bet,
        "columns": columns,
        "waste": waste,
        "stock": stock,
        "cleared": 0,
        "phase": "play",
        "return": None,
    }


def play_card(state, col):
    if state["phase"] != "play":
        raise ValueError("La manche est terminée.")
    if not isinstance(col, int) or not 0 <= col < COLS:
        raise ValueError("Colonne invalide.")
    pile = state["columns"][col]
    if not pile:
        raise ValueError("Cette colonne est vide.")
    card = pile[-1]
    if not _adjacent(card[0], state["waste"][0]):
        raise ValueError("Cette carte n'est ni juste au-dessus ni juste en dessous de la carte visible.")
    pile.pop()
    state["waste"] = card
    state["cleared"] += 1
    finished = all(not pile for pile in state["columns"])
    if finished:
        return _finish(state)
    return {"cleared": state["cleared"], "phase": "play", "finished": False, "card": card}


def draw_stock(state):
    if state["phase"] != "play":
        raise ValueError("La manche est terminée.")
    if not state["stock"]:
        raise ValueError("Le talon est vide.")
    state["waste"] = state["stock"].pop(0)
    return {"cleared": state["cleared"], "phase": "play", "waste": state["waste"]}


def cashout(state):
    if state["phase"] != "play":
        raise ValueError("La manche est terminée.")
    return _finish(state)


def _finish(state):
    state["phase"] = "done"
    mult = BASE_MULT * state["cleared"] / TOTAL_TABLE
    if state["cleared"] == TOTAL_TABLE:
        mult = FULL_MULT
    state["return"] = int(state["bet"] * mult)
    return {
        "cleared": state["cleared"],
        "phase": "done",
        "finished": True,
        "return": state["return"],
    }


def payout_view(state):
    return int(state["bet"] * (BASE_MULT * state["cleared"] / TOTAL_TABLE))


def public_view(state):
    return {
        "bet": state["bet"],
        "columns": state["columns"],
        "waste": state["waste"],
        "stock": len(state["stock"]),
        "cleared": state["cleared"],
        "phase": state["phase"],
        "return": state["return"],
        "potential": payout_view(state),
    }
