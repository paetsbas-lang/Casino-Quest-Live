"""Tests d'intégration de l'API Flask."""

import pytest

import app as app_module
from casino.wallet import Wallet


@pytest.fixture
def client(tmp_path):
    app_module.app.config["TESTING"] = True
    app_module.wallet = Wallet(str(tmp_path / "wallet.json"), starting_balance=1000)
    with app_module.app.test_client() as client:
        yield client


def test_index_serves_page(client):
    res = client.get("/")
    assert res.status_code == 200
    assert b"Casino Quest Live" in res.data


def test_state_endpoint(client):
    data = client.get("/api/state").get_json()
    assert data["ok"] is True
    assert data["balance"] == 1000


def test_recharge(client):
    data = client.post("/api/recharge").get_json()
    assert data["ok"] is True
    assert data["balance"] == 2000


def test_blackjack_flow(client):
    data = client.post("/api/blackjack/deal", json={"bet": 50}).get_json()
    assert data["ok"] is True
    assert len(data["player"]) == 2
    if data["phase"] == "player":
        data = client.post("/api/blackjack/action", json={"action": "stand"}).get_json()
        assert data["ok"] is True
        assert data["phase"] == "done"
        assert data["dealerValue"] != "?"


def test_blackjack_invalid_bet(client):
    res = client.post("/api/blackjack/deal", json={"bet": -5})
    assert res.status_code == 400
    assert res.get_json()["ok"] is False


def test_blackjack_insufficient_funds(client):
    res = client.post("/api/blackjack/deal", json={"bet": 10**9})
    assert res.status_code == 400


def test_blackjack_double(client):
    data = client.post("/api/blackjack/deal", json={"bet": 10}).get_json()
    if data["phase"] == "player":
        data = client.post("/api/blackjack/action", json={"action": "double"}).get_json()
        assert data["ok"] is True
        assert data["phase"] == "done"
        assert data["bet"] == 20


def test_blackjack_action_without_round(client):
    res = client.post("/api/blackjack/action", json={"action": "hit"})
    assert res.status_code == 400


def test_baccarat_flow(client):
    data = client.post("/api/baccarat/play", json={"bet_type": "player", "amount": 25}).get_json()
    assert data["ok"] is True
    assert data["winner"] in ("player", "banker", "tie")


def test_baccarat_invalid_type(client):
    res = client.post("/api/baccarat/play", json={"bet_type": "dragon", "amount": 25})
    assert res.status_code == 400


def test_roulette_flow(client):
    data = client.post("/api/roulette/spin", json={"bet_type": "red", "amount": 10}).get_json()
    assert data["ok"] is True
    assert 0 <= data["number"] <= 36
    assert data["color"] in ("red", "black", "green")


def test_poker_flow(client):
    data = client.post("/api/poker/deal", json={"bet": 10}).get_json()
    assert data["ok"] is True
    assert len(data["hand"]) == 5
    data = client.post("/api/poker/draw", json={"holds": [0, 4]}).get_json()
    assert data["ok"] is True
    assert len(data["hand"]) == 5


def test_poker_draw_without_deal(client):
    res = client.post("/api/poker/draw", json={"holds": []})
    assert res.status_code == 400
