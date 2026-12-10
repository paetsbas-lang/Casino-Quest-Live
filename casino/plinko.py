"""Plinko : une bille tombe dans un tableau de clous et atterrit dans un case.

8 rangées de clous, la bille va à gauche ou à droite à chaque rangée,
9 cases d'arrivée. Les bords paient fort, le centre presque rien.
"""

import random

ROWS = 8
# Multiplicateurs des 9 cases (gauche → droite), RTP ≈ 86 % comme la machine à sous.
MULTIPLIERS = (15, 4, 1, 0.5, 0.2, 0.5, 1, 4, 15)


def drop(amount, rng=random):
    path = [rng.randint(0, 1) for _ in range(ROWS)]
    bucket = sum(path)
    mult = MULTIPLIERS[bucket]
    payout = int(amount * mult)
    return {"path": path, "bucket": bucket, "mult": mult, "payout": payout}
