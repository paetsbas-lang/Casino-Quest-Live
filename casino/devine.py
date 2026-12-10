"""Devine le chiffre : Jemo pense à un nombre entre 1 et 50.

Le joueur a MAX_TRIES essais ; à chaque proposition Jemo répond
« plus haut » ou « plus bas ». Plus on trouve vite, plus le gain est fort :
gagner au 1er essai paie ×5, au dernier essai ×2.
"""

import random

MAX_NUMBER = 50
MAX_TRIES = 7


def multiplier_for(tries_left):
    """Multiplicateur selon le nombre d'essais restants après la bonne réponse."""
    return 2 + 0.5 * tries_left


def start(bet, rng=random):
    return {
        "bet": bet,
        "target": rng.randint(1, MAX_NUMBER),
        "tries_left": MAX_TRIES,
        "history": [],
        "phase": "play",
        "won": False,
        "return": 0,
    }


def guess(state, value):
    if state["phase"] != "play":
        raise ValueError("La partie est déjà terminée.")
    if not isinstance(value, int) or not 1 <= value <= MAX_NUMBER:
        raise ValueError(f"Choisis un nombre entre 1 et {MAX_NUMBER}.")
    state["tries_left"] -= 1
    if value == state["target"]:
        state["phase"] = "done"
        state["won"] = True
        state["return"] = int(state["bet"] * multiplier_for(state["tries_left"]))
        state["history"].append([value, "egal"])
        return {"hint": "egal", "phase": "done", "won": True, "return": state["return"], "target": state["target"]}
    hint = "plus_haut" if value < state["target"] else "plus_bas"
    state["history"].append([value, hint])
    if state["tries_left"] <= 0:
        state["phase"] = "done"
        state["return"] = 0
        return {"hint": hint, "phase": "done", "won": False, "return": 0, "target": state["target"]}
    return {"hint": hint, "phase": "play", "won": False, "return": 0}


def public_view(state):
    return {
        "bet": state["bet"],
        "tries_left": state["tries_left"],
        "history": state["history"],
        "phase": state["phase"],
        "won": state["won"],
        "return": state["return"],
        "target": state["target"] if state["phase"] == "done" else None,
    }
