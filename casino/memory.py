"""Memory : retrouve les 6 paires de cartes cachées.

- Retourne 2 cartes : si même rang, la paire reste visible.
- Sinon les cartes se retournent de nouveau.
- Encaisse quand tu veux : ×⅓ de la mise par paire trouvée, ×2 si les 6 paires.
"""

import random

from casino.cards import SUITS, shuffled_deck

PAIRS = 6
FULL_MULT = 2


def _board(deck=None, rng=random):
    if deck is not None:
        return list(deck[: PAIRS * 2])
    ranks = ["A", "K", "Q", "J", "10", "9"]
    cards = []
    for i, rank in enumerate(ranks):
        cards.append((rank, SUITS[i % len(SUITS)]))
        cards.append((rank, SUITS[(i + 1) % len(SUITS)]))
    rng.shuffle(cards)
    return cards


def start(bet, deck=None, rng=random):
    return {
        "bet": bet,
        "cards": _board(deck, rng),
        "revealed": [False] * (PAIRS * 2),
        "first": None,
        "pairs": 0,
        "moves": 0,
        "phase": "play",
        "return": None,
    }


def pick(state, index):
    if state["phase"] != "play":
        raise ValueError("La manche est terminée.")
    if not isinstance(index, int) or not 0 <= index < PAIRS * 2:
        raise ValueError("Carte invalide.")
    if state["revealed"][index] or state["first"] == index:
        raise ValueError("Cette carte est déjà retournée.")
    card = state["cards"][index]
    if state["first"] is None:
        state["first"] = index
        return {"first": index, "card": card, "matched": False, "phase": "play"}
    first = state["first"]
    first_card = state["cards"][first]
    state["first"] = None
    state["moves"] += 1
    if first_card[0] == card[0]:
        state["revealed"][first] = True
        state["revealed"][index] = True
        state["pairs"] += 1
        if state["pairs"] == PAIRS:
            state["phase"] = "done"
            state["return"] = state["bet"] * FULL_MULT
            return {"first": first, "card": card, "second": index, "matched": True, "phase": "done", "return": state["return"]}
        return {"first": first, "card": card, "second": index, "matched": True, "phase": "play", "pairs": state["pairs"]}
    # Paire ratée : les deux cartes se retournent de nouveau.
    return {"first": first, "card": card, "second": index, "matched": False, "phase": "play", "pairs": state["pairs"]}


def cashout(state):
    if state["phase"] != "play":
        raise ValueError("La manche est terminée.")
    state["phase"] = "done"
    state["return"] = int(state["bet"] * state["pairs"] / 3)
    return state["return"]


def public_view(state):
    return {
        "bet": state["bet"],
        "revealed": state["revealed"],
        "pairs": state["pairs"],
        "moves": state["moves"],
        "phase": state["phase"],
        "return": state["return"],
        "potential": int(state["bet"] * state["pairs"] / 3),
    }
