"""Chifoumi : pierre-feuille-ciseaux contre Jemo.

Gagné ×2, égalité : mise remboursée, perdu : rien.
"""

import random

MOVES = ("pierre", "feuille", "ciseaux")
BEATS = {"pierre": "ciseaux", "feuille": "pierre", "ciseaux": "feuille"}


def play(amount, move, rng=random):
    if move not in MOVES:
        raise ValueError("Coup inconnu : pierre, feuille ou ciseaux.")
    jemo_move = rng.choice(MOVES)
    if move == jemo_move:
        result, payout = "push", amount
    elif BEATS[move] == jemo_move:
        result, payout = "win", amount * 2
    else:
        result, payout = "lose", 0
    return {"player": move, "jemo": jemo_move, "result": result, "payout": payout}
