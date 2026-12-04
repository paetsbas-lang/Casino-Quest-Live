"""Catalogue de la boutique : objets cosmétiques payables en jetons, pièces ou diamants."""

ITEMS = {
    "badge_vip": {
        "name": "Badge VIP",
        "emoji": "🎖️",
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
