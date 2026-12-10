"""Tests des nouveautés API : prix surprise, profil, nouveaux jeux."""

import pytest

import app as app_module
from casino.wallet import Wallet


@pytest.fixture
def client(tmp_path):
    app_module.app.config["TESTING"] = True
    app_module.wallet = Wallet(str(tmp_path / "wallet.json"), starting_balance=1000)
    with app_module.app.test_client() as client:
        yield client


def test_prize_credits_random_amount(client):
    before = client.get("/api/state").get_json()["balance"]
    data = client.post("/api/prize").get_json()
    assert data["ok"] is True
    assert 40 <= data["amount"] <= 400
    assert data["balance"] == before + data["amount"]


def test_profile_save_and_persist(client):
    data = client.post("/api/profile", json={"name": "Lison", "avatar": "🦊"}).get_json()
    assert data["ok"] is True
    assert data["name"] == "Lison"
    assert data["avatar"] == "🦊"
    # Recharge un état frais : le profil persiste dans le wallet
    assert app_module.wallet.name == "Lison"


def test_devine_flow(client):
    data = client.post("/api/devine/start", json={"bet": 20}).get_json()
    assert data["ok"] is True
    assert data["tries_left"] == 7
    assert client.get("/api/state").get_json()["balance"] == 980
    guesses = 0
    while True:
        data = client.post("/api/devine/guess", json={"value": 25}).get_json()
        guesses += 1
        if data["phase"] == "done":
            break
        assert data["hint"] in ("plus_haut", "plus_bas")
    assert guesses <= 7


def test_des_play(client):
    data = client.post("/api/des/play", json={"amount": 10}).get_json()
    assert data["ok"] is True
    assert data["result"] in ("win", "lose", "push")
    assert len(data["player"]) == 2


def test_golf_flow(client):
    data = client.post("/api/golf/start", json={"bet": 20}).get_json()
    assert data["ok"] is True
    assert len(data["columns"]) == 5
    assert data["stock"] == 26
    data = client.post("/api/golf/play", json={"action": "stock"}).get_json()
    assert data["ok"] is True
    assert data["stock"] == 25
    data = client.post("/api/golf/play", json={"action": "cashout"}).get_json()
    assert data["ok"] is True
    assert data["phase"] == "done"


def test_plinko_drop(client):
    data = client.post("/api/plinko/drop", json={"amount": 10}).get_json()
    assert data["ok"] is True
    assert len(data["path"]) == 8
    assert 0 <= data["bucket"] <= 8


def test_yams_roll(client):
    data = client.post("/api/yams/roll", json={"amount": 10}).get_json()
    assert data["ok"] is True
    assert len(data["dice"]) == 5


def test_loto_play(client):
    data = client.post("/api/loto/play", json={"picks": [1, 2, 3, 4, 5], "amount": 10}).get_json()
    assert data["ok"] is True
    assert len(data["drawn"]) == 5
    res = client.post("/api/loto/play", json={"picks": [1, 2], "amount": 10})
    assert res.status_code == 400


def test_flip_and_chifoumi(client):
    data = client.post("/api/flip/play", json={"choice": "pile", "amount": 10}).get_json()
    assert data["ok"] is True
    assert data["side"] in ("pile", "face")
    data = client.post("/api/chifoumi/play", json={"move": "pierre", "amount": 10}).get_json()
    assert data["ok"] is True
    assert data["jemo"] in ("pierre", "feuille", "ciseaux")


def test_memory_flow(client):
    data = client.post("/api/memory/start", json={"bet": 30}).get_json()
    assert data["ok"] is True
    assert data["revealed"] == [False] * 12
    data = client.post("/api/memory/pick", json={"index": 0}).get_json()
    assert data["ok"] is True
    data = client.post("/api/memory/pick", json={"index": 1}).get_json()
    assert data["ok"] is True
    data = client.post("/api/memory/cashout").get_json()
    assert data["ok"] is True


def test_horses_race(client):
    data = client.post("/api/horses/race", json={"horse": 3, "amount": 10}).get_json()
    assert data["ok"] is True
    assert 1 <= data["winner"] <= 6
    res = client.post("/api/horses/race", json={"horse": 9, "amount": 10})
    assert res.status_code == 400


def test_bonus_streak_in_response(client):
    data = client.post("/api/bonus").get_json()
    assert data["claimed"] is True
    assert data["streak"] == 1
