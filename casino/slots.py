"""Machine à sous : 3 rouleaux de symboles, gains fictifs.

Symboles pondérés (le 🍒 est le plus fréquent, 💎 le plus rare).
Gains (en multiple de la mise) :
- 3 symboles identiques : 🍒 ×6, 🍋 ×8, 🔔 ×12, ⭐ ×20, 7️⃣ ×50, 💎 ×100
- exactement 2 🍒 : ×2
"""

import random

CHERRY = "🍒"

# (symbole, poids, gain si triple)
REELS = [
    (CHERRY, 5, 6),
    ("🍋", 4, 8),
    ("🔔", 3, 12),
    ("⭐", 2, 20),
    ("7️⃣", 1, 50),
    ("💎", 1, 100),
]

PAIR_CHERRY_MULT = 2

SYMBOLS = tuple(sym for sym, _, _ in REELS)
WEIGHTED_POOL = tuple(sym for sym, weight, _ in REELS for _ in range(weight))


def spin(amount=0, rng=random):
    """Fait tourner les 3 rouleaux et retourne le résultat de la manche."""
    reels = [rng.choice(WEIGHTED_POOL) for _ in range(3)]
    payout = 0
    if reels[0] == reels[1] == reels[2]:
        payout = amount * next(mult for sym, _, mult in REELS if sym == reels[0])
    elif reels.count(CHERRY) == 2:
        payout = amount * PAIR_CHERRY_MULT
    return {
        "reels": reels,
        "payout": payout,
        "won": payout > 0,
        "mult": payout // amount if amount else 0,
    }
