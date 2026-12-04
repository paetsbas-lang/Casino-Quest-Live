"""Tests de la banque (échanges) et de la boutique."""

import pytest

import app as app_module
from casino.shop import ITEMS
from casino.wallet import Wallet


@pytest.fixture
def wallet(tmp_path):
    return Wallet(str(tmp_path / "wallet.json"), starting_balance=1000)


def test_exchange_jetons_to_pieces(wallet):
    assert wallet.exchange("jetons_vers_pieces", 10) is True
    assert wallet.balance == 900
    assert wallet.pieces == 10


def test_exchange_pieces_to_jetons(wallet):
    wallet.exchange("jetons_vers_pieces", 10)
    assert wallet.exchange("pieces_vers_jetons", 10) is True
    assert wallet.balance == 1000
    assert wallet.pieces == 0


def test_exchange_to_diamonds(wallet):
    wallet.exchange("jetons_vers_diamants", 2)
    assert wallet.diamonds == 2
    assert wallet.balance == 800
    wallet.exchange("diamants_vers_jetons", 2)
    assert wallet.balance == 1000


def test_exchange_insufficient(wallet):
    assert wallet.exchange("jetons_vers_diamants", 11) is False
    assert wallet.balance == 1000


def test_exchange_invalid_direction(wallet):
    with pytest.raises(ValueError):
        wallet.exchange("jetons_vens_lune", 1)
    with pytest.raises(ValueError):
        wallet.exchange("jetons_vers_pieces", 0)


def test_buy_item(wallet):
    item = ITEMS["badge_vip"]
    assert wallet.buy("badge_vip", item["price"], item["currency"]) is True
    assert wallet.owns("badge_vip")
    assert wallet.balance == 500


def test_buy_item_twice_raises(wallet):
    item = ITEMS["badge_vip"]
    wallet.buy("badge_vip", item["price"], item["currency"])
    with pytest.raises(ValueError):
        wallet.buy("badge_vip", item["price"], item["currency"])


def test_buy_item_insufficient(wallet):
    wallet.debit(600)
    assert wallet.buy("badge_vip", ITEMS["badge_vip"]["price"], "jetons") is False
    assert not wallet.owns("badge_vip")


def test_buy_item_with_pieces(wallet):
    wallet.exchange("jetons_vers_pieces", 1)
    assert wallet.buy("couronne_jemo", 1, "pieces") is True
    assert wallet.owns("couronne_jemo")


def test_persistence_includes_currencies(wallet):
    wallet.exchange("jetons_vers_diamants", 1)
    wallet.buy("badge_vip", 500, "jetons")
    reloaded = Wallet(wallet.path)
    assert reloaded.diamonds == 1
    assert reloaded.owns("badge_vip")
    assert reloaded.balance == 400


@pytest.fixture
def client(tmp_path):
    app_module.app.config["TESTING"] = True
    app_module.wallet = Wallet(str(tmp_path / "wallet.json"), starting_balance=1000)
    with app_module.app.test_client() as client:
        yield client


def test_shop_catalog(client):
    data = client.get("/api/shop").get_json()
    assert data["ok"] is True
    assert len(data["catalog"]) == len(ITEMS)
    assert all("price" in item and "owned" in item for item in data["items"])


def test_shop_buy_endpoint(client):
    res = client.post("/api/shop/buy", json={"item_id": "badge_vip"})
    data = res.get_json()
    assert data["ok"] is True
    assert data["items"] == ["badge_vip"]
    assert data["balance"] == 500


def test_shop_buy_unknown_item(client):
    res = client.post("/api/shop/buy", json={"item_id": "lune"})
    assert res.status_code == 400


def test_bank_exchange_endpoint(client):
    res = client.post("/api/bank/exchange", json={"direction": "jetons_vers_pieces", "amount": 10})
    data = res.get_json()
    assert data["ok"] is True
    assert data["pieces"] == 10
    assert data["balance"] == 900


def test_bank_exchange_insufficient(client):
    res = client.post("/api/bank/exchange", json={"direction": "jetons_vers_diamants", "amount": 50})
    assert res.status_code == 400


def test_duel_api_flow(client):
    data = client.post("/api/duel/new").get_json()
    assert data["ok"] is True
    assert data["playerPile"] == 22
    data = client.post("/api/duel/play").get_json()
    assert data["ok"] is True
    assert data["winner"] in ("player", "ai", "split")


def test_duel_play_without_new(client):
    res = client.post("/api/duel/play")
    assert res.status_code == 400
