"""Loto Express : choisis 5 numéros parmi 30, on tire 5 numéros.

Gains (multiplicateur de la mise) selon le nombre de bons numéros :
0-1 bons : perdu · 2 bons ×3 · 3 bons ×12 · 4 bons ×100 · 5 bons ×500.
"""

import random

POOL = 30
DRAWS = 5
MULTS = (0, 0, 3, 12, 100, 500)  # indexé par le nombre de bons numéros


def play(picks, amount, rng=random):
    if not isinstance(picks, list) or len(picks) != DRAWS:
        raise ValueError(f"Choisis exactement {DRAWS} numéros.")
    try:
        picks = [int(p) for p in picks]
    except (TypeError, ValueError):
        raise ValueError("Numéros invalides.") from None
    if len(set(picks)) != DRAWS or not all(1 <= p <= POOL for p in picks):
        raise ValueError(f"Numéros distincts entre 1 et {POOL} attendus.")
    drawn = sorted(rng.sample(range(1, POOL + 1), DRAWS))
    hits = len(set(picks) & set(drawn))
    mult = MULTS[hits]
    payout = amount * mult
    return {
        "picks": sorted(picks),
        "drawn": drawn,
        "hits": hits,
        "mult": mult,
        "payout": payout,
        "won": payout > 0,
    }
