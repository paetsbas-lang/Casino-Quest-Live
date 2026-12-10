"""Duel de dés : 2 dés contre 2 dés de Jemo.

- Total plus fort : ×2 (×3 si tu as un double — deux dés identiques).
- Égalité : mise remboursée.
- Un double de Jemo ne le renforce pas, ça ne marche que pour toi !
"""

import random


def _pair(rng):
    return [rng.randint(1, 6), rng.randint(1, 6)]


def play(amount, rng=random):
    player = _pair(rng)
    jemo = _pair(rng)
    player_total = sum(player)
    jemo_total = sum(jemo)
    if player_total == jemo_total:
        result, payout = "push", amount
    elif player_total > jemo_total:
        result = "win"
        payout = amount * 3 if player[0] == player[1] else amount * 2
    else:
        result, payout = "lose", 0
    return {
        "player": player,
        "jemo": jemo,
        "playerTotal": player_total,
        "jemoTotal": jemo_total,
        "result": result,
        "payout": payout,
    }
