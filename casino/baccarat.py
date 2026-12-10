"""Baccarat (punto banco) : règles de tirage standard, commission banque 5 %.

Pari sur "player", "banker" ou "tie".
Gain : joueur 1:1, banque 0,95:1 (commission 5 %), égalité 8:1.
"""

from .cards import shuffled_deck

BET_TYPES = ("player", "banker", "tie")

# Cartes-valant-zéro au baccarat ; l'as vaut 1.
BACCARAT_SCORE = {"10": 0, "J": 0, "Q": 0, "K": 0, "A": 1}


def card_score(card):
    rank = card[0]
    if rank in BACCARAT_SCORE:
        return BACCARAT_SCORE[rank]
    return int(rank)


def hand_total(hand):
    return sum(card_score(card) for card in hand) % 10


def _banker_draws(banker_total, player_third_score):
    if banker_total <= 2:
        return True
    if banker_total == 3:
        return player_third_score != 8
    if banker_total == 4:
        return 2 <= player_third_score <= 7
    if banker_total == 5:
        return 4 <= player_third_score <= 7
    if banker_total == 6:
        return player_third_score in (6, 7)
    return False


def play(bet_type, amount, deck=None):
    """Joue une manche complète et retourne le résultat."""
    if bet_type not in BET_TYPES:
        raise ValueError("Pari invalide (player, banker ou tie).")
    if amount <= 0:
        raise ValueError("Mise invalide.")
    deck = list(deck) if deck is not None else shuffled_deck()
    player = [deck.pop(0), deck.pop(0)]
    banker = [deck.pop(0), deck.pop(0)]
    player_total = hand_total(player)
    banker_total = hand_total(banker)

    natural = player_total >= 8 or banker_total >= 8
    if not natural:
        if player_total <= 5:
            player_third = deck.pop(0)
            player.append(player_third)
            player_total = hand_total(player)
            if _banker_draws(banker_total, card_score(player_third)):
                banker.append(deck.pop(0))
                banker_total = hand_total(banker)
        elif banker_total <= 5:
            banker.append(deck.pop(0))
            banker_total = hand_total(banker)

    if player_total > banker_total:
        winner = "player"
    elif banker_total > player_total:
        winner = "banker"
    else:
        winner = "tie"

    payout_rates = {"player": 2, "banker": 1.95, "tie": 9}
    payout = int(amount * payout_rates[winner]) if bet_type == winner else 0

    return {
        "player": player,
        "banker": banker,
        "playerTotal": player_total,
        "bankerTotal": banker_total,
        "winner": winner,
        "payout": payout,
        "betType": bet_type,
    }
