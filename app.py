"""Casino Quest Live — serveur Flask (jeux fictifs, jetons sans valeur réelle).

Verrou optionnel : définir la variable d'environnement CASINO_PIN pour exiger
un code d'accès (utile quand l'app est hébergée en ligne).
"""

import base64
import os
import secrets

from flask import Flask, jsonify, render_template, request, session

from casino import Wallet, baccarat, blackjack, duel, hilo, poker, roulette, slots
from casino import shop as shop_catalog

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", secrets.token_hex(32))
app.json.sort_keys = False

wallet = Wallet(os.path.join(DATA_DIR, "wallet.json"))

PIN_CODE = os.environ.get("CASINO_PIN", "")


def _pin_ok():
    if not PIN_CODE:
        return True
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Basic "):
        try:
            _, _, password = base64.b64decode(auth[6:]).decode("utf-8").partition(":")
            return secrets.compare_digest(password, PIN_CODE)
        except (ValueError, UnicodeDecodeError):
            return False
    return False


@app.before_request
def require_pin():
    if not PIN_CODE or request.path.startswith("/static/") or request.path == "/":
        return None
    if _pin_ok():
        return None
    return jsonify({"ok": False, "error": "Code PIN requis."}), 401


def _bet_amount(payload, field="bet"):
    bet = payload.get(field)
    if not isinstance(bet, int) or bet <= 0:
        raise ValueError("Mise invalide : nombre entier positif attendu.")
    if not wallet.can_afford(bet):
        raise ValueError("Solde insuffisant.")
    return bet


def _game_state():
    return session.setdefault("games", {})


def _error(message, code=400):
    return jsonify({"ok": False, "error": str(message)}), code


def _settle(bet, returned):
    """Débité à la mise ; on recrédite le retour de la manche."""
    wallet.credit(returned)
    return wallet.balance


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/state", methods=["GET"])
def api_state():
    return jsonify({"ok": True, **wallet.snapshot()})


@app.route("/api/recharge", methods=["POST"])
def api_recharge():
    wallet.recharge(1000)
    return jsonify({"ok": True, **wallet.snapshot(), "recharged": 1000})


@app.route("/api/reset", methods=["POST"])
def api_reset():
    wallet.reset()
    session.pop("games", None)
    return jsonify({"ok": True, "balance": wallet.balance})


@app.route("/api/blackjack/deal", methods=["POST"])
def api_blackjack_deal():
    payload = request.get_json(silent=True) or {}
    try:
        bet = _bet_amount(payload)
    except ValueError as exc:
        return _error(exc)
    wallet.debit(bet)
    session["games"] = {"blackjack": blackjack.start(bet)}
    return jsonify({"ok": True, "balance": wallet.balance, **blackjack.public_view(session["games"]["blackjack"])})


def _load_blackjack():
    state = _game_state().get("blackjack")
    if state is None:
        raise ValueError("Aucune manche en cours.")
    return state


@app.route("/api/blackjack/action", methods=["POST"])
def api_blackjack_action():
    payload = request.get_json(silent=True) or {}
    action = payload.get("action")
    try:
        state = _load_blackjack()
    except ValueError as exc:
        return _error(exc)
    bet = state["bet"]
    try:
        if action == "hit":
            blackjack.hit(state)
        elif action == "stand":
            blackjack.stand(state)
        elif action == "double":
            if not wallet.can_afford(bet):
                raise ValueError("Solde insuffisant pour doubler.")
            wallet.debit(bet)
            blackjack.double(state)
        else:
            raise ValueError("Action inconnue.")
    except ValueError as exc:
        return _error(exc)
    if state["phase"] == "done":
        _settle(bet, state["return"])
    session["games"] = {"blackjack": state} if state["phase"] != "done" else {}
    return jsonify({"ok": True, "balance": wallet.balance, **blackjack.public_view(state)})


@app.route("/api/baccarat/play", methods=["POST"])
def api_baccarat_play():
    payload = request.get_json(silent=True) or {}
    bet_type = payload.get("bet_type")
    try:
        amount = _bet_amount(payload, "amount")
    except ValueError as exc:
        return _error(exc)
    try:
        result = baccarat.play(bet_type, amount)
    except ValueError as exc:
        return _error(exc)
    wallet.debit(amount)
    _settle(amount, result["payout"])
    return jsonify({"ok": True, "balance": wallet.balance, "betType": bet_type, **result})


@app.route("/api/roulette/spin", methods=["POST"])
def api_roulette_spin():
    payload = request.get_json(silent=True) or {}
    bet_type = payload.get("bet_type")
    value = payload.get("value")
    try:
        amount = _bet_amount(payload, "amount")
    except ValueError as exc:
        return _error(exc)
    try:
        result = roulette.spin(bet_type, value, amount, variant=payload.get("variant", "eu"))
    except ValueError as exc:
        return _error(exc)
    wallet.debit(amount)
    _settle(amount, result["payout"])
    return jsonify({"ok": True, "balance": wallet.balance, "betType": bet_type, **result})


@app.route("/api/slots/spin", methods=["POST"])
def api_slots_spin():
    payload = request.get_json(silent=True) or {}
    try:
        amount = _bet_amount(payload, "amount")
    except ValueError as exc:
        return _error(exc)
    wallet.debit(amount)
    result = slots.spin(amount)
    _settle(amount, result["payout"])
    return jsonify({"ok": True, "balance": wallet.balance, **result})


@app.route("/api/hilo/start", methods=["POST"])
def api_hilo_start():
    payload = request.get_json(silent=True) or {}
    try:
        bet = _bet_amount(payload)
    except ValueError as exc:
        return _error(exc)
    wallet.debit(bet)
    session["games"] = {"hilo": hilo.start(bet)}
    return jsonify({"ok": True, "balance": wallet.balance, **hilo.public_view(session["games"]["hilo"])})


@app.route("/api/hilo/guess", methods=["POST"])
def api_hilo_guess():
    payload = request.get_json(silent=True) or {}
    try:
        state = _game_state().get("hilo")
        if state is None:
            raise ValueError("Aucune manche en cours.")
        result = hilo.guess(state, payload.get("direction"))
    except ValueError as exc:
        return _error(exc)
    if state["phase"] == "done":
        _settle(state["bet"], state["return"])
        session["games"] = {}
    else:
        session["games"] = {"hilo": state}
    return jsonify({"ok": True, "balance": wallet.balance, **hilo.public_view(state), **result})


@app.route("/api/hilo/cashout", methods=["POST"])
def api_hilo_cashout():
    try:
        state = _game_state().get("hilo")
        if state is None:
            raise ValueError("Aucune manche en cours.")
        returned = hilo.cashout(state)
    except ValueError as exc:
        return _error(exc)
    _settle(state["bet"], returned)
    session["games"] = {}
    return jsonify({"ok": True, "balance": wallet.balance, **hilo.public_view(state)})


@app.route("/api/bonus", methods=["POST"])
def api_bonus():
    claimed, amount = wallet.claim_daily_bonus()
    return jsonify({"ok": True, "claimed": claimed, "amount": amount, **wallet.snapshot()})


@app.route("/api/poker/deal", methods=["POST"])
def api_poker_deal():
    payload = request.get_json(silent=True) or {}
    try:
        bet = _bet_amount(payload)
    except ValueError as exc:
        return _error(exc)
    wallet.debit(bet)
    state = poker.deal(bet)
    session["games"] = {"poker": state}
    return jsonify({
        "ok": True,
        "balance": wallet.balance,
        "hand": state["hand"],
        "phase": "draw",
    })


@app.route("/api/poker/draw", methods=["POST"])
def api_poker_draw():
    payload = request.get_json(silent=True) or {}
    state = _game_state().get("poker")
    if state is None:
        return _error("Aucune main en cours.")
    try:
        result = poker.draw(state, payload.get("holds", []))
    except ValueError as exc:
        return _error(exc)
    _settle(state["bet"], result["payout"])
    session["games"] = {}
    return jsonify({"ok": True, "balance": wallet.balance, **result})


@app.route("/api/duel/new", methods=["POST"])
def api_duel_new():
    games = _game_state()
    games["duel"] = duel.new_game()
    session["games"] = games
    return jsonify({"ok": True, **duel.public_view(games["duel"])})


@app.route("/api/duel/play", methods=["POST"])
def api_duel_play():
    state = _game_state().get("duel")
    if state is None:
        return _error("Lance d'abord une nouvelle partie.")
    try:
        result = duel.play(state)
    except ValueError as exc:
        return _error(exc)
    session["games"] = {"duel": state}
    return jsonify({"ok": True, **result})


@app.route("/api/shop", methods=["GET"])
def api_shop():
    return jsonify({"ok": True, "catalog": shop_catalog.catalog(wallet), **wallet.snapshot()})


@app.route("/api/shop/buy", methods=["POST"])
def api_shop_buy():
    payload = request.get_json(silent=True) or {}
    item_id = payload.get("item_id")
    item = shop_catalog.ITEMS.get(item_id)
    if item is None:
        return _error("Objet inconnu.")
    try:
        bought = wallet.buy(item_id, item["price"], item["currency"])
    except ValueError as exc:
        return _error(exc)
    if not bought:
        return _error("Fonds insuffisants pour cet achat.")
    return jsonify({"ok": True, **wallet.snapshot(), "item": item_id})


@app.route("/api/bank/exchange", methods=["POST"])
def api_bank_exchange():
    payload = request.get_json(silent=True) or {}
    try:
        done = wallet.exchange(payload.get("direction"), payload.get("amount"))
    except ValueError as exc:
        return _error(exc)
    if not done:
        return _error("Fonds insuffisants pour cet échange.")
    return jsonify({"ok": True, **wallet.snapshot()})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
