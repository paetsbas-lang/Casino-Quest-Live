"""Portefeuille multi-dénominations, persisté en JSON.

Le solde de base est en jetons. 1 pièce = 10 jetons, 1 diamant = 100 jetons.
La boutique vend des objets (cosmétiques) payables en jetons, pièces ou diamants.
"""

import json
import os
import threading
from datetime import date

JETONS_PER_PIECE = 10
JETONS_PER_DIAMOND = 100


class Wallet:
    def __init__(self, path, starting_balance=1000):
        self.path = path
        self.starting_balance = starting_balance
        self.lock = threading.Lock()
        data = self._load()
        self.balance = data["balance"]
        self.pieces = data.get("pieces", 0)
        self.diamonds = data.get("diamonds", 0)
        self.items = data.get("items", [])
        self.last_bonus = data.get("last_bonus", "")

    def _load(self):
        try:
            with open(self.path, "r", encoding="utf-8") as f:
                data = json.load(f)
            return {
                "balance": max(0, int(data.get("balance", self.starting_balance))),
                "pieces": max(0, int(data.get("pieces", 0))),
                "diamonds": max(0, int(data.get("diamonds", 0))),
                "items": [str(i) for i in data.get("items", [])],
                "last_bonus": str(data.get("last_bonus", "")),
            }
        except (FileNotFoundError, ValueError, TypeError):
            return {
                "balance": self.starting_balance,
                "pieces": 0,
                "diamonds": 0,
                "items": [],
            }

    def save(self):
        os.makedirs(os.path.dirname(self.path) or ".", exist_ok=True)
        with open(self.path, "w", encoding="utf-8") as f:
            json.dump(
                {
                    "balance": self.balance,
                    "pieces": self.pieces,
                    "diamonds": self.diamonds,
                    "items": self.items,
                    "last_bonus": self.last_bonus,
                },
                f,
            )

    def snapshot(self):
        return {
            "balance": self.balance,
            "pieces": self.pieces,
            "diamonds": self.diamonds,
            "items": list(self.items),
            "last_bonus": self.last_bonus,
        }

    def can_afford(self, amount):
        return 0 < amount <= self.balance

    def debit(self, amount):
        """Débite un montant en jetons (> 0). Retourne True si réussi."""
        with self.lock:
            if not self.can_afford(amount):
                return False
            self.balance -= amount
            self.save()
            return True

    def credit(self, amount):
        if amount <= 0:
            return
        with self.lock:
            self.balance += amount
            self.save()

    def recharge(self, amount=1000):
        with self.lock:
            self.balance += amount
            self.save()

    def reset(self):
        with self.lock:
            self.balance = self.starting_balance
            self.pieces = 0
            self.diamonds = 0
            self.items = []
            self.last_bonus = ""
            self.save()

    def claim_daily_bonus(self, amount=200):
        """Bonus quotidien : une fois par jour civile.

        Retourne (reçu, montant) : (True, montant) si le bonus est versé,
        (False, 0) s'il a déjà été réclamé aujourd'hui.
        """
        with self.lock:
            today = date.today().isoformat()
            if self.last_bonus == today:
                return False, 0
            self.last_bonus = today
            self.balance += amount
            self.save()
            return True, amount

    def _fund(self, currency):
        return {"jetons": self.balance, "pieces": self.pieces, "diamants": self.diamonds}[currency]

    def _spend(self, currency, amount):
        if currency == "jetons":
            if not self.can_afford(amount):
                return False
            self.balance -= amount
        elif currency == "pieces":
            if amount > self.pieces:
                return False
            self.pieces -= amount
        elif currency == "diamants":
            if amount > self.diamonds:
                return False
            self.diamonds -= amount
        else:
            raise ValueError("Devise inconnue.")
        return True

    def _convert(self, source, source_amount, target, target_amount):
        """Échange interne : dépense source_amount, crédite target_amount."""
        if not self._spend(source, source_amount):
            return False
        if target == "jetons":
            self.balance += target_amount
        elif target == "pieces":
            self.pieces += target_amount
        elif target == "diamants":
            self.diamonds += target_amount
        return True

    def exchange(self, direction, amount):
        """Échange dans la banque : 1 pièce = 10 jetons, 1 diamant = 100 jetons.

        `amount` est exprimé dans la devise cible.
        """
        table = {
            "jetons_vers_pieces": ("jetons", 10, "pieces", 1),
            "pieces_vers_jetons": ("pieces", 1, "jetons", 10),
            "pieces_vers_diamants": ("pieces", 10, "diamants", 1),
            "diamants_vers_pieces": ("diamants", 1, "pieces", 10),
            "jetons_vers_diamants": ("jetons", 100, "diamants", 1),
            "diamants_vers_jetons": ("diamants", 1, "jetons", 100),
        }
        if direction not in table:
            raise ValueError("Sens d'échange inconnu.")
        if not isinstance(amount, int) or amount <= 0:
            raise ValueError("Quantité invalide.")
        source, source_per, target, target_per = table[direction]
        with self.lock:
            ok = self._convert(source, amount * source_per, target, amount * target_per)
            if ok:
                self.save()
        return ok

    def buy(self, item_id, price, currency="jetons"):
        """Achète un objet de boutique. Retourne True si réussi."""
        with self.lock:
            if item_id in self.items:
                raise ValueError("Objet déjà possédé.")
            if not self._spend(currency, price):
                return False
            self.items.append(item_id)
            self.save()
            return True

    def owns(self, item_id):
        return item_id in self.items
