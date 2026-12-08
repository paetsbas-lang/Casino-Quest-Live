"""Hi-Lo (Plus ou Moins) : devine si la prochaine carte sera plus haute ou plus basse.

- On mise au départ, une carte est visible.
- À chaque bonne réponse la mise potentielle est multipliée par GAIN_PER_GUESS (×1,85).
- Égalité de rang = gagné (règle favorable au joueur).
- On peut encaisser (« cashout ») à tout moment, sinon la mauvaise réponse perd tout.
"""

import random

from casino.cards import RANKS, shuffled_deck

GAIN_PER_GUESS = 1.85


def _rank_index(card):
    return RANKS.index(card[0])


def start(bet, deck=None):
    """Ouvre une manche : débite la mise (fait par l'appelant) et tire la 1re carte."""
    deck = list(deck) if deck is not None else shuffled_deck()
    return {
        "bet": bet,
        "deck": deck,
        "current": deck.pop(0),
        "streak": 0,
        "phase": "guess",
        "return": None,
    }


def potential(state):
    return int(state["bet"] * GAIN_PER_GUESS ** state["streak"])


def guess(state, direction, rng=random):
    """Joue « up » ou « down » : renvoie le résultat du coup et met l'état à jour."""
    if state["phase"] != "guess":
        raise ValueError("La manche est déjà terminée.")
    if direction not in ("up", "down"):
        raise ValueError("Direction inconnue : 'up' ou 'down'.")
    if not state["deck"]:
        # Paquet épuisé : on remélange un paquet neuf (sans la carte visible).
        fresh = shuffled_deck(rng)
        state["deck"] = [card for card in fresh if card != state["current"]] or fresh
    next_card = state["deck"].pop(0)
    current_index = _rank_index(state["current"])
    next_index = _rank_index(next_card)
    won = next_index == current_index or (
        next_index > current_index if direction == "up" else next_index < current_index
    )
    if not won:
        state["phase"] = "done"
        state["return"] = 0
        return {"won": False, "next_card": next_card, "streak": state["streak"], "return": 0}
    state["current"] = next_card
    state["streak"] += 1
    return {"won": True, "next_card": next_card, "streak": state["streak"], "return": potential(state)}


def cashout(state):
    """Encaisse le gain accumulé (rend la mise si aucune bonne réponse)."""
    if state["phase"] != "guess":
        raise ValueError("La manche est déjà terminée.")
    state["phase"] = "done"
    state["return"] = potential(state)
    return state["return"]


def public_view(state):
    return {
        "bet": state["bet"],
        "current": state["current"],
        "streak": state["streak"],
        "potential": potential(state),
        "phase": state["phase"],
        "return": state["return"],
    }
