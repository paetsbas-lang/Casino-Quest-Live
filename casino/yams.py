"""Yam's Express : 5 dés, un seul lancer, gains selon la combinaison.

Table des gains (multiplicateur de la mise) :
- Yams (5 dés identiques) ×30
- Carré ×10
- Full (brelan + paire) ×5
- Grande suite (1-2-3-4-5 ou 2-3-4-5-6) ×4
- Brelan ×2
- Double paire ×1 (mise remboursée)
RTP ≈ 93 %.
"""

import random

PAYOUT_TABLE = [
    ("Yams", 30),
    ("Carré", 10),
    ("Full", 5),
    ("Grande suite", 4),
    ("Brelan", 2),
    ("Double paire", 1),
]


def _evaluate(dice):
    counts = sorted((dice.count(v) for v in set(dice)), reverse=True)
    uniq = sorted(set(dice))
    if counts[0] == 5:
        return "Yams", 30
    if counts[0] == 4:
        return "Carré", 10
    if counts[0] == 3 and counts[1] == 2:
        return "Full", 5
    if uniq == [1, 2, 3, 4, 5] or uniq == [2, 3, 4, 5, 6]:
        return "Grande suite", 4
    if counts[0] == 3:
        return "Brelan", 2
    if counts[0] == 2 and counts[1] == 2:
        return "Double paire", 1
    return None, 0


def roll(amount, rng=random):
    dice = [rng.randint(1, 6) for _ in range(5)]
    combination, mult = _evaluate(dice)
    payout = amount * mult
    return {
        "dice": dice,
        "combination": combination,
        "mult": mult,
        "payout": payout,
        "won": payout > 0,
    }
