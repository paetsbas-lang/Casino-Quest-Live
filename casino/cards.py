"""Utilitaires cartes : paquet de 52 cartes et valeurs."""

import random

SUITS = ["♠", "♥", "♦", "♣"]
RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"]


def new_deck():
    """Retourne une liste de cartes (rang, couleur), non mélangée."""
    return [(rank, suit) for suit in SUITS for rank in RANKS]


def shuffled_deck(rng=random):
    deck = new_deck()
    rng.shuffle(deck)
    return deck


def is_red(card):
    return card[1] in ("♥", "♦")


def card_label(card):
    return f"{card[0]}{card[1]}"
