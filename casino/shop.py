"""Catalogue de la boutique : objets cosmétiques et boosters, payables en jetons, pièces ou diamants."""

ITEMS = {
    "badge_vip": {
        "name": "Badge VIP",
        "emoji": "🏅",
        "description": "Un badge doré affiché à côté de ton coffre.",
        "price": 500,
        "currency": "jetons",
    },
    "couronne_jemo": {
        "name": "Couronne pour Jemo",
        "emoji": "👑",
        "description": "Jemo arbore une couronne royale.",
        "price": 5,
        "currency": "pieces",
    },
    "theme_or": {
        "name": "Thème Or massif",
        "emoji": "✨",
        "description": "Interface aux reflets dorés.",
        "price": 8,
        "currency": "pieces",
    },
    "theme_neon": {
        "name": "Thème Néon",
        "emoji": "💜",
        "description": "Ambiance casino de nuit, lumières néon.",
        "price": 1,
        "currency": "diamants",
    },
    "porte_bonheur": {
        "name": "Jemo Porte-Bonheur",
        "emoji": "😎",
        "description": "Jemo chausse ses lunettes noires et double tes chances de prix surprise !",
        "price": 2,
        "currency": "diamants",
    },
    "theme_minuit": {
        "name": "Thème Minuit",
        "emoji": "🌃",
        "description": "Table de jeu sous les étoiles, bleu nuit profond.",
        "price": 3,
        "currency": "pieces",
    },
    "theme_aurore": {
        "name": "Thème Aurore",
        "emoji": "🌅",
        "description": "Le casino au petit matin, reflets cuivrés.",
        "price": 6,
        "currency": "pieces",
    },
    "des_dore": {
        "name": "Dés dorés",
        "emoji": "🎲",
        "description": "Des dés luisants d'or pour le Yam's et le duel de dés.",
        "price": 4,
        "currency": "pieces",
    },
}


def catalog(wallet):
    return [
        {
            "id": item_id,
            **info,
            "owned": wallet.owns(item_id),
            "currency_emoji": {"jetons": "🎩", "pieces": "🪙", "diamants": "💎"}[info["currency"]],
        }
        for item_id, info in ITEMS.items()
    ]
