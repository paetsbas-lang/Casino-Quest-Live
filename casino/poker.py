"""Poker vidéo « Jacks or Better » : 5 cartes, échange des cartes non gardées.

Multiplicateurs appliqués à la mise (le joueur reçoit mise × multiplicateur).
"""

from .cards import RANKS, shuffled_deck

PAYOUT_TABLE = [
    ("Quinte flush royale", 250),
    ("Quinte flush", 50),
    ("Carré", 25),
    ("Full", 9),
    ("Couleur", 6),
    ("Quinte", 4),
    ("Brelan", 3),
    ("Double paire", 2),
    ("Paire de valets ou mieux", 1),
]


def _rank_index(rank):
    return RANKS.index(rank)


def _is_straight(indices):
    values = sorted(set(indices))
    if len(values) != 5:
        return False
    if values[-1] - values[0] == 4:
        return True
    # Quinte "blanche" : A-2-3-4-5 (l'as vaut 1)
    return values == [0, 1, 2, 3, 12]


def evaluate(hand):
    """Retourne (nom de la combinaison, multiplicateur). (None, 0) si perdante."""
    indices = sorted(_rank_index(rank) for rank, _suit in hand)
    suits = {suit for _rank, suit in hand}
    counts = {}
    for idx in indices:
        counts[idx] = counts.get(idx, 0) + 1
    counts_desc = sorted(counts.values(), reverse=True)

    is_flush = len(suits) == 1
    is_straight = _is_straight(indices)
    has_jacks_or_better = any(
        count == 2 and RANKS[idx] in ("J", "Q", "K", "A") for idx, count in counts.items()
    )

    if is_flush and is_straight and indices == [8, 9, 10, 11, 12]:
        return PAYOUT_TABLE[0]
    if is_flush and is_straight:
        return PAYOUT_TABLE[1]
    if counts_desc[0] == 4:
        return PAYOUT_TABLE[2]
    if counts_desc == [3, 2]:
        return PAYOUT_TABLE[3]
    if is_flush:
        return PAYOUT_TABLE[4]
    if is_straight:
        return PAYOUT_TABLE[5]
    if counts_desc[0] == 3:
        return PAYOUT_TABLE[6]
    if counts_desc == [2, 2, 1]:
        return PAYOUT_TABLE[7]
    if has_jacks_or_better:
        return PAYOUT_TABLE[8]
    return (None, 0)


def deal(bet, deck=None):
    """Distribue 5 cartes. La mise est déjà débitée ; le tirage suit."""
    deck = list(deck) if deck is not None else shuffled_deck()
    return {"bet": bet, "hand": [deck.pop() for _ in range(5)], "deck": deck}


def draw(state, holds):
    """Remplace les cartes non gardées et règle la manche."""
    if len(state["hand"]) != 5:
        raise ValueError("Main invalide.")
    holds = sorted(set(int(i) for i in holds))
    if any(i < 0 or i > 4 for i in holds):
        raise ValueError("Index de carte invalide.")
    for i in range(5):
        if i not in holds:
            state["hand"][i] = state["deck"].pop()
    name, multiplier = evaluate(state["hand"])
    payout = state["bet"] * multiplier
    return {
        "hand": state["hand"],
        "combination": name,
        "multiplier": multiplier,
        "payout": payout,
    }
