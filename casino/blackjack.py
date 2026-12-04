"""Blackjack : logique de manche, croupier qui reste sur 17, blackjack payé 3:2.

L'état d'une manche est un dictionnaire sérialisable en JSON (stocké en session) :
{"bet", "player", "dealer", "deck", "phase", "doubled", "result", "return"}
- phase : "player" (au tour du joueur) ou "done"
- result : "blackjack" | "win" | "lose" | "push" (présent quand phase = "done")
- return : montant total recrédité au joueur quand la manche est terminée
"""

from .cards import shuffled_deck

FACE_SCORE = {"10": 10, "J": 10, "Q": 10, "K": 10}


def card_points(rank):
    if rank == "A":
        return 11
    if rank in FACE_SCORE:
        return FACE_SCORE[rank]
    return int(rank)


def hand_value(hand):
    total = 0
    aces = 0
    for rank, _suit in hand:
        total += card_points(rank)
        if rank == "A":
            aces += 1
    while total > 21 and aces > 0:
        total -= 10
        aces -= 1
    return total


def is_blackjack(hand):
    return len(hand) == 2 and hand_value(hand) == 21


def hand_value_display(hand):
    total = hand_value(hand)
    hard_total = sum(1 if rank == "A" else card_points(rank) for rank, _ in hand)
    if hard_total < total:
        return f"{hard_total}/{total}"
    return str(total)


def _settle(state, result, multiplier):
    state["phase"] = "done"
    state["result"] = result
    if result == "push":
        state["return"] = state["bet"]
    elif result in ("win", "blackjack"):
        state["return"] = int(state["bet"] * multiplier)
    else:
        state["return"] = 0


def _dealer_plays(state):
    while hand_value(state["dealer"]) < 17:
        state["dealer"].append(state["deck"].pop(0))


def start(bet, deck=None):
    deck = list(deck) if deck is not None else shuffled_deck()
    player = [deck.pop(0), deck.pop(0)]
    dealer = [deck.pop(0), deck.pop(0)]
    state = {
        "bet": bet,
        "player": player,
        "dealer": dealer,
        "deck": deck,
        "phase": "player",
        "doubled": False,
        "result": None,
        "return": None,
    }
    player_natural = is_blackjack(player)
    dealer_natural = is_blackjack(dealer)
    if player_natural or dealer_natural:
        state["dealer_hidden"] = False
        if player_natural and dealer_natural:
            _settle(state, "push", 1)
        elif player_natural:
            _settle(state, "blackjack", 2.5)
        else:
            _settle(state, "lose", 0)
    return state


def _ensure_player_turn(state):
    if state["phase"] != "player":
        raise ValueError("La manche est déjà terminée.")


def hit(state):
    _ensure_player_turn(state)
    state["player"].append(state["deck"].pop(0))
    if hand_value(state["player"]) > 21:
        _settle(state, "lose", 0)
    return state


def stand(state):
    _ensure_player_turn(state)
    _dealer_plays(state)
    player = hand_value(state["player"])
    dealer = hand_value(state["dealer"])
    if dealer > 21 or player > dealer:
        _settle(state, "win", 2)
    elif player == dealer:
        _settle(state, "push", 1)
    else:
        _settle(state, "lose", 0)
    return state


def double(state):
    _ensure_player_turn(state)
    if len(state["player"]) != 2:
        raise ValueError("Doubler n'est possible qu'avec deux cartes.")
    state["doubled"] = True
    state["bet"] *= 2
    state["player"].append(state["deck"].pop(0))
    if hand_value(state["player"]) > 21:
        _settle(state, "lose", 0)
    else:
        stand(state)
    return state


def public_view(state):
    """Vue envoyée au client : la 2e carte du croupier est cachée pendant son tour."""
    dealer = list(state["dealer"])
    hide_hole = state["phase"] == "player"
    if hide_hole and len(dealer) >= 2:
        dealer[1] = ["?", "?"]
    return {
        "bet": state["bet"],
        "player": state["player"],
        "dealer": dealer,
        "phase": state["phase"],
        "result": state["result"],
        "return": state["return"],
        "playerValue": hand_value_display(state["player"]),
        "dealerValue": "?" if hide_hole else hand_value_display(state["dealer"]),
    }
