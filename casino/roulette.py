"""Roulette européenne (un zéro), croupier virtuel.

Types de pari :
- "straight" : un numéro exact (0-36), payé 35:1
- "red" / "black" / "even" / "odd" / "low" (1-18) / "high" (19-36), payés 1:1
- "dozen" : value ∈ {1,2,3}, payé 2:1
- "column" : value ∈ {1,2,3}, payé 2:1
Le 0 fait perdre tous les paris extérieurs.
"""

import random

RED_NUMBERS = {
    1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
}

BET_TYPES = ("straight", "red", "black", "even", "odd", "low", "high", "dozen", "column")


def color_of(number):
    if number == 0:
        return "green"
    return "red" if number in RED_NUMBERS else "black"


def _validate(bet_type, value):
    if bet_type not in BET_TYPES:
        raise ValueError(f"Type de pari inconnu : {bet_type}")
    if bet_type == "straight":
        if not isinstance(value, int) or not 0 <= value <= 36:
            raise ValueError("Numéro attendu entre 0 et 36.")
    elif bet_type in ("dozen", "column"):
        if value not in (1, 2, 3):
            raise ValueError("Douzaine/colonne attendue : 1, 2 ou 3.")
    else:
        if value not in (None, bet_type):
            raise ValueError("Aucune valeur attendue pour ce pari extérieur.")


def _bet_wins(bet_type, value, number):
    if bet_type == "straight":
        return number == value
    if number == 0:
        return False
    color = color_of(number)
    if bet_type == "red":
        return color == "red"
    if bet_type == "black":
        return color == "black"
    if bet_type == "even":
        return number % 2 == 0
    if bet_type == "odd":
        return number % 2 == 1
    if bet_type == "low":
        return number <= 18
    if bet_type == "high":
        return number >= 19
    if bet_type == "dozen":
        dozen = (number - 1) // 12 + 1
        return dozen == value
    if bet_type == "column":
        column = (number - 1) % 3 + 1
        return column == value
    return False


def spin(bet_type, value=None, amount=0, rng=random):
    _validate(bet_type, value)
    number = rng.randint(0, 36)
    wins = _bet_wins(bet_type, value, number)
    payout_rates = {
        "straight": 36,
        "dozen": 3,
        "column": 3,
    }
    payout = amount * payout_rates.get(bet_type, 2) if wins else 0
    return {
        "number": number,
        "color": color_of(number),
        "payout": payout,
        "won": wins,
    }
