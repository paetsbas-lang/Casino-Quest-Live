"""Course de chevaux : choisis ton cheval (1 à 6) et suis la course.

Le premier cheval à atteindre 12 cases gagne. Ton cheval gagnant : mise ×5,5.
La course est rejouée pas à pas côté interface grâce aux positions par tour.
"""

import random

FINISH = 12
PAYOUT_MULT = 5.5
MAX_ROUNDS = 200


def race(horse, amount, rng=random):
    if not isinstance(horse, int) or not 1 <= horse <= 6:
        raise ValueError("Choisis un cheval entre 1 et 6.")
    positions = [0] * 6
    snapshots = [list(positions)]
    winner = None
    for _ in range(MAX_ROUNDS):
        for i in range(6):
            if positions[i] < FINISH:
                positions[i] += rng.randint(1, 3)
        snapshots.append(list(positions))
        if max(positions) >= FINISH:
            winner = positions.index(max(positions)) + 1
            break
    won = winner == horse
    payout = int(amount * PAYOUT_MULT) if won else 0
    return {
        "horse": horse,
        "winner": winner,
        "snapshots": snapshots,
        "won": won,
        "payout": payout,
    }
