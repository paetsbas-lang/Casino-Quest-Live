"""Pile ou Face : choisis pile ou face, la pièce tourne. Gagné ×2."""

import random

SIDES = ("pile", "face")


def flip(amount, choice, rng=random):
    if choice not in SIDES:
        raise ValueError("Choisis pile ou face.")
    side = rng.choice(SIDES)
    won = side == choice
    return {
        "side": side,
        "won": won,
        "payout": amount * 2 if won else 0,
    }
