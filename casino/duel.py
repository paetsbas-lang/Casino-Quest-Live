"""Duel : mélange de Bataille et d'Uno, face à Jemo.

Paquet : 4 couleurs (rouge, jaune, vert, bleu) × valeurs 0-9 + 4 Jokers (44 cartes).
Chaque manche : chacun retourne la première carte de son tas.
- Le Joker bat tous les chiffres.
- Le chiffre le plus fort emporte le pli.
- Égalité → « bataille » : chacun retourne une nouvelle carte, jusqu'à
  départage (tas vide = défaite au pli).
- Couleur active : gagner avec la couleur active vole une carte gagnée à
  l'adversaire.
Partie finie quand un tas est vide ; le gagnant a le plus de cartes gagnées.
"""

import random

COLORS = ["rouge", "jaune", "vert", "bleu"]
JOKER = "JOKER"


def card_value(card):
    return 10 if card[0] == JOKER else int(card[0])


def new_deck(rng=random):
    deck = [(str(value), color) for color in COLORS for value in range(10)]
    deck.extend((JOKER, color) for color in COLORS)
    rng.shuffle(deck)
    return deck


def new_game(deck=None, rng=random):
    deck = list(deck) if deck is not None else new_deck(rng)
    half = len(deck) // 2
    return {
        "playerPile": deck[:half],
        "aiPile": deck[half:],
        "playerWon": [],
        "aiWon": [],
        "activeColor": rng.choice(COLORS),
        "finished": False,
    }


def _draw(state):
    return state["playerPile"].pop(0), state["aiPile"].pop(0)


def play(state, rng=random):
    if state["finished"]:
        raise ValueError("La partie est terminée, lance une nouvelle partie.")
    if not state["playerPile"] or not state["aiPile"]:
        state["finished"] = True
        raise ValueError("Un des tas est vide.")

    pot = []
    flips = []
    player_card, ai_card = _draw(state)
    pot.extend([player_card, ai_card])
    flips.append({"player": player_card, "ai": ai_card, "war": False})

    winner = None
    while True:
        pv, av = card_value(player_card), card_value(ai_card)
        if pv != av:
            winner = "player" if pv > av else "ai"
            break
        flips.append({"player": player_card, "ai": ai_card, "war": True})
        if not state["playerPile"] or not state["aiPile"]:
            if state["playerPile"]:
                winner = "player"
            elif state["aiPile"]:
                winner = "ai"
            else:
                winner = "split"
            break
        player_card, ai_card = _draw(state)
        pot.extend([player_card, ai_card])

    bonus = False
    if winner == "split":
        state["playerWon"].extend(pot[: len(pot) // 2])
        state["aiWon"].extend(pot[len(pot) // 2 :])
    else:
        won = state["playerWon"] if winner == "player" else state["aiWon"]
        lost = state["aiWon"] if winner == "player" else state["playerWon"]
        won.extend(pot)
        winning_card = player_card if winner == "player" else ai_card
        if winning_card[1] == state["activeColor"] and lost:
            won.append(lost.pop())
            bonus = True

    state["activeColor"] = rng.choice(COLORS)
    state["lastFlips"] = flips
    state["lastWinner"] = winner
    state["lastBonus"] = bonus

    if not state["playerPile"] or not state["aiPile"]:
        state["finished"] = True

    return {
        "flips": flips,
        "winner": winner,
        "bonus": bonus,
        "playerPile": len(state["playerPile"]),
        "aiPile": len(state["aiPile"]),
        "playerWon": len(state["playerWon"]),
        "aiWon": len(state["aiWon"]),
        "activeColor": state["activeColor"],
        "finished": state["finished"],
        "finalWinner": _final_winner(state) if state["finished"] else None,
    }


def _final_winner(state):
    if len(state["playerWon"]) > len(state["aiWon"]):
        return "player"
    if len(state["aiWon"]) > len(state["playerWon"]):
        return "ai"
    return "tie"


def public_view(state):
    return {
        "playerPile": len(state["playerPile"]),
        "aiPile": len(state["aiPile"]),
        "playerWon": len(state["playerWon"]),
        "aiWon": len(state["aiWon"]),
        "activeColor": state["activeColor"],
        "finished": state["finished"],
        "lastFlips": state.get("lastFlips"),
        "lastWinner": state.get("lastWinner"),
        "lastBonus": state.get("lastBonus", False),
        "finalWinner": _final_winner(state) if state["finished"] else None,
    }
