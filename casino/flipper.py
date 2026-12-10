"""Flipper 🕹️ — machine à boule graphique, inspirée des flippers d'arcade.

Une manche = un lancer. Le joueur choisit la puissance du ressort, la boule
traverse une table à 12 bumpers puis retombe dans une des 5 couloirs de
réception. Chaque bumper touché ajoute un bonus ; tout toucher = JACKPOT.

RTP visé ≈ 95 % : couloirs (0, 1, 2, 1, 0) pondérés selon la puissance,
bonus de 3 % de la mise par bumper touché, jackpot +5× si 9 bumpers ou plus.
"""

import random

BUMPERS_COUNT = 12
BONUS_PER_BUMPER = 0.03
JACKPOT_HITS = 9
JACKPOT_MULT = 5.0
LANES = (0, 1, 2, 1, 0)

# Probabilités de retomber dans le couloir i, selon la puissance du ressort.
POWERS = {
    "douce": (0.35, 0.30, 0.20, 0.10, 0.05),
    "moyenne": (0.15, 0.25, 0.30, 0.20, 0.10),
    "puissante": (0.05, 0.10, 0.20, 0.30, 0.35),
}
# Probabilité que la boule touche chaque bumper.
HIT_PROB = 0.4


def launch(power, amount, rng=random):
    if power not in POWERS:
        raise ValueError("Puissance inconnue : 'douce', 'moyenne' ou 'puissante'.")
    weights = POWERS[power]
    r = rng.random()
    lane = 0
    acc = 0.0
    for i, w in enumerate(weights):
        acc += w
        if r < acc:
            lane = i
            break
    else:
        lane = len(weights) - 1

    bumpers = []
    for i in range(BUMPERS_COUNT):
        if rng.random() < HIT_PROB:
            bumpers.append(i)

    base = int(amount * LANES[lane])
    bonus = int(amount * BONUS_PER_BUMPER) * len(bumpers)
    jackpot = len(bumpers) >= JACKPOT_HITS
    jackpot_gain = int(amount * JACKPOT_MULT) if jackpot else 0
    payout = base + bonus + jackpot_gain
    return {
        "power": power,
        "lane": lane,
        "bumpers": bumpers,
        "hits": len(bumpers),
        "base": base,
        "bonus": bonus,
        "jackpot": jackpot,
        "jackpot_gain": jackpot_gain,
        "payout": payout,
        "won": payout > 0,
    }
