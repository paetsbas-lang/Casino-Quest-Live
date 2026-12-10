"""Mini-jeux express inspirés du fichier « casino-v2 » fourni par le joueur.

Chaque jeu est sans état (une requête = une manche) :
- crash        : fusée 🚀, objectif de multiplicateur, explosion avant ou après
- scratch      : 3 cases à gratter, 3 symboles identiques = gain
- fortune      : roue de la fortune 🎡 à 16 segments
- craps        : Passe / Ne passe pas, les vraies règles
- mines        : 9 cases, 3 mines, creuser une case sûre ×1,4
- poker_flash  : parie sur la combinaison qui va sortir
- dice7        : Défi 7 — plus de 7, moins de 7, exactement 7
- parimp       : pair ou impair sur un tirage de 1 à 20
"""

import random

# ---------- Crash ----------

CRASH_TARGETS = {"x15": 1.5, "x2": 2, "x3": 3, "x5": 5}


def crash(target_key, amount, rng=random):
    if target_key not in CRASH_TARGETS:
        raise ValueError("Objectif inconnu : x15, x2, x3 ou x5.")
    target = CRASH_TARGETS[target_key]
    if rng.random() < 0.4:
        crash_at = round(1 + rng.random() * 0.3, 2)
    else:
        crash_at = round(1 + rng.random() * 4, 2)
    survived = crash_at >= target
    payout = int(amount * target) if survived else 0
    return {"target": target, "crash_at": crash_at, "survived": survived, "payout": payout}


# ---------- Grattage ----------

SCRATCH_REELS = [
    ("🍒", 30, 3),
    ("🍋", 10, 5),
    ("🔔", 5, 12),
    ("💎", 1, 50),
]
SCRATCH_POOL = tuple(sym for sym, weight, _ in SCRATCH_REELS for _ in range(weight))


def scratch(amount, rng=random):
    symbols = [rng.choice(SCRATCH_POOL) for _ in range(3)]
    mult = 0
    if symbols[0] == symbols[1] == symbols[2]:
        mult = next(m for sym, _, m in SCRATCH_REELS if sym == symbols[0])
    payout = amount * mult
    return {"symbols": symbols, "mult": mult, "payout": payout, "won": payout > 0}


# ---------- Roue de la fortune ----------

FORTUNE_SEGMENTS = (0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0.5, 1, 2, 3, 8)


def fortune(amount, rng=random):
    index = rng.randint(0, len(FORTUNE_SEGMENTS) - 1)
    mult = FORTUNE_SEGMENTS[index]
    payout = int(amount * mult)
    return {"index": index, "mult": mult, "payout": payout, "won": payout > 0}


# ---------- Craps ----------

def _roll(rng):
    return rng.randint(1, 6) + rng.randint(1, 6)


def craps(side, amount, rng=random):
    """side : 'pass' ou 'dont_pass'. Multiplicateur classique : ×2, push sur 12 en dont_pass."""
    if side not in ("pass", "dont_pass"):
        raise ValueError("Côté inconnu : 'pass' ou 'dont_pass'.")
    rolls = []
    point = None
    payout = 0
    for _ in range(100):
        r = _roll(rng)
        rolls.append(r)
        if point is None:
            if side == "pass":
                if r in (7, 11):
                    payout = amount * 2
                    break
                if r in (2, 3, 12):
                    payout = 0
                    break
                point = r
            else:
                if r in (2, 3):
                    payout = amount * 2
                    break
                if r == 12:
                    payout = amount  # push sur 12
                    break
                if r in (7, 11):
                    payout = 0
                    break
                point = r
        else:
            if r == 7:
                payout = amount * 2 if side == "dont_pass" else 0
                break
            if r == point:
                payout = amount * 2 if side == "pass" else 0
                break
    else:
        payout = amount  # sécurité : jamais bloqué
    result = "win" if payout > amount else ("lose" if payout == 0 else "push")
    return {"rolls": rolls, "point": point, "payout": payout, "result": result}


# ---------- Mines ----------

MINES_GRID = 9
MINES_COUNT = 3
MINES_MULT = 1.4


def mines(pick, amount, rng=random):
    if not isinstance(pick, int) or not 0 <= pick < MINES_GRID:
        raise ValueError(f"Choisis une case entre 1 et {MINES_GRID}.")
    cells = list(range(MINES_GRID))
    rng.shuffle(cells)
    bombs = sorted(cells[:MINES_COUNT])
    hit = pick in bombs
    payout = 0 if hit else int(amount * MINES_MULT)
    return {"pick": pick, "bombs": bombs, "hit": hit, "payout": payout}


# ---------- Poker flash ----------

from casino.cards import RANKS  # noqa: E402

PFLASH_CHOICES = {
    "paire": (1, 2),
    "double_paire": (2, 3),
    "brelan": (3, 5),
    "quinte": (4, 20),
    "couleur": (5, 25),
}


def shuffled_deck(rng=random):
    from casino.cards import shuffled_deck as _shuffled

    return _shuffled(rng)


def poker_flash(choice, amount, deck=None, rng=random):
    if choice not in PFLASH_CHOICES:
        raise ValueError("Pari inconnu : paire, double_paire, brelan, quinte ou couleur.")
    need, mult = PFLASH_CHOICES[choice]
    deck = list(deck) if deck is not None else shuffled_deck(rng)
    hand = [deck.pop(0) for _ in range(5)]
    counts = {}
    suits = set()
    values = []
    for rank, suit in hand:
        counts[rank] = counts.get(rank, 0) + 1
        suits.add(suit)
        values.append(RANKS.index(rank))
    values.sort()
    shape = sorted(counts.values(), reverse=True)
    flush = len(suits) == 1
    straight = len(set(values)) == 5 and values[-1] - values[0] == 4
    level = 0
    if shape[0] == 2:
        level = 1
    if len(shape) > 1 and shape[0] == 2 and shape[1] == 2:
        level = 2
    if shape[0] == 3:
        level = 3
    if straight:
        level = 4
    if flush:
        level = 5
    won = level >= need
    payout = amount * mult if won else 0
    label = {0: "Carte haute", 1: "Paire", 2: "Double paire", 3: "Brelan", 4: "Quinte", 5: "Couleur"}[level]
    return {"hand": hand, "label": label, "level": level, "won": won, "payout": payout}


# ---------- Défi 7 ----------


def dice7(choice, amount, rng=random):
    if choice not in ("more", "less", "exact"):
        raise ValueError("Pari inconnu : 'more', 'less' ou 'exact'.")
    die_a, die_b = rng.randint(1, 6), rng.randint(1, 6)
    total = die_a + die_b
    if choice == "more":
        won, mult = total >= 8, 2
    elif choice == "less":
        won, mult = total <= 6, 2
    else:
        won, mult = total == 7, 5
    payout = amount * mult if won else 0
    return {"dice": [die_a, die_b], "total": total, "won": won, "mult": mult, "payout": payout}


# ---------- Pair ou impair ----------


def parimp(choice, amount, rng=random):
    if choice not in ("pair", "impair"):
        raise ValueError("Choisis 'pair' ou 'impair'.")
    number = rng.randint(1, 20)
    won = (number % 2 == 0) == (choice == "pair")
    payout = amount * 2 if won else 0
    return {"number": number, "won": won, "payout": payout}
