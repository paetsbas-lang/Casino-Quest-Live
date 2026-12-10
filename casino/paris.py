"""Mini jeu de paris : un carnet de propositions a cotes fixes.

Le croupier propose 8 paris (carte ou des). Le joueur mise sur une
proposition, l'evenement est resolve, et la cote multiplie la mise en cas
de gain. Cotes legerement inferieures a la probabilite reelle (marge maison).
"""

from random import Random

from .cards import RANKS, SUITS, shuffled_deck

# Cotes calculees pour laisser une legere marge a la maison :
#   rouge/noir   : 26/52 = 50 %   -> x1.9
#   coeur        : 13/52 = 25 %   -> x3.8
#   figure       : 12/52 = 23 %   -> x4.0
#   as           :  4/52 = 7.7 %  -> x11
#   somme 7      :  6/36 = 16.7 % -> x5.5
#   double       :  6/36 = 16.7 % -> x5.5
#   un 6         : 11/36 = 30.6 % -> x3.1
PROPS = [
    {"id": "rouge", "label": "Carte rouge", "detail": "\u2665 ou \u2666", "odds": 1.9, "kind": "card"},
    {"id": "noir", "label": "Carte noire", "detail": "\u2660 ou \u2663", "odds": 1.9, "kind": "card"},
    {"id": "coeur", "label": "C\u0153ur", "detail": "la carte est un \u2665", "odds": 3.8, "kind": "card"},
    {"id": "figure", "label": "Figure", "detail": "J, Q ou K", "odds": 4.0, "kind": "card"},
    {"id": "as", "label": "As", "detail": "l'as, n'importe quelle couleur", "odds": 11.0, "kind": "card"},
    {"id": "somme7", "label": "Somme de 7", "detail": "deux d\u00e9s totalisent 7", "odds": 5.5, "kind": "dice"},
    {"id": "double", "label": "Double", "detail": "les deux d\u00e9s sont identiques", "odds": 5.5, "kind": "dice"},
    {"id": "six", "label": "Au moins un 6", "detail": "sur les deux d\u00e9s", "odds": 3.1, "kind": "dice"},
]

BY_ID = {p["id"]: p for p in PROPS}

_FIGURES = ("J", "Q", "K")


def props():
    """Liste publique du carnet de paris."""
    return PROPS


def play(choice, amount, deck=None, rng=None):
    """Resout un pari : renvoie le detail de l'evenement et le gain eventuel."""
    prop = BY_ID.get(choice)
    if prop is None:
        raise ValueError("Pari inconnu : choisis une proposition du carnet.")
    if not isinstance(amount, int) or amount <= 0:
        raise ValueError("Mise invalide.")
    rng = rng or Random()
    kind = prop["kind"]
    if kind == "card":
        card = (deck or shuffled_deck()).pop(0)
        rank, suit = card
        if choice == "rouge":
            won = suit in ("\u2665", "\u2666")
            detail = f"Carte tir\u00e9e : {rank}{suit}"
        elif choice == "noir":
            won = suit in ("\u2660", "\u2663")
            detail = f"Carte tir\u00e9e : {rank}{suit}"
        elif choice == "coeur":
            won = suit == "\u2665"
            detail = f"Carte tir\u00e9e : {rank}{suit}"
        elif choice == "figure":
            won = rank in _FIGURES
            detail = f"Carte tir\u00e9e : {rank}{suit}"
        else:  # as
            won = rank == "A"
            detail = f"Carte tir\u00e9e : {rank}{suit}"
        payout = int(round(amount * prop["odds"])) if won else 0
        return {
            "prop": choice,
            "label": prop["label"],
            "odds": prop["odds"],
            "kind": kind,
            "card": list(card),
            "dice": None,
            "won": won,
            "payout": payout,
            "detail": detail,
        }
    # kind == "dice"
    die_a = rng.randint(1, 6)
    die_b = rng.randint(1, 6)
    if choice == "somme7":
        won = die_a + die_b == 7
    elif choice == "double":
        won = die_a == die_b
    else:  # six
        won = die_a == 6 or die_b == 6
    payout = int(round(amount * prop["odds"])) if won else 0
    return {
        "prop": choice,
        "label": prop["label"],
        "odds": prop["odds"],
        "kind": kind,
        "card": None,
        "dice": [die_a, die_b],
        "won": won,
        "payout": payout,
        "detail": f"D\u00e9s : {die_a} + {die_b} = {die_a + die_b}",
    }
