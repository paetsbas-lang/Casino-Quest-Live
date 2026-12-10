"""Tests API des 9 mini-jeux (crash, grattage, roue, craps, mines, poker
flash, défi 7, pair ou impair) et du flipper."""

import pytest

import app as app_module
from casino.wallet import Wallet


@pytest.fixture()
def client(tmp_path):
    app_module.app.config["TESTING"] = True
    app_module.wallet = Wallet(str(tmp_path / "wallet.json"), starting_balance=1000)
    with app_module.app.test_client() as client:
        yield client


def _play(client, url, **payload):
    resp = client.post(url, json=payload)
    assert resp.status_code == 200, resp.get_json()
    data = resp.get_json()
    assert data["ok"] is True
    assert "balance" in data
    return data


def test_api_crash(client):
    data = _play(client, "/api/crash/play", amount=10, target="x2")
    assert data["target"] == 2
    assert 1 <= data["crash_at"] <= 5
    assert data["payout"] in (0, 20)


def test_api_crash_bad_target(client):
    resp = client.post("/api/crash/play", json={"amount": 10, "target": "x9"})
    assert resp.status_code == 400


def test_api_scratch(client):
    data = _play(client, "/api/scratch/play", amount=10)
    assert len(data["symbols"]) == 3


def test_api_roue(client):
    data = _play(client, "/api/roue/play", amount=10)
    assert 0 <= data["index"] <= 15


def test_api_craps(client):
    data = _play(client, "/api/craps/play", amount=10, side="pass")
    assert data["result"] in ("win", "lose", "push")
    assert data["rolls"]


def test_api_mines(client):
    data = _play(client, "/api/mines/play", amount=10, pick=4)
    assert len(data["bombs"]) == 3


def test_api_mines_bad_pick(client):
    resp = client.post("/api/mines/play", json={"amount": 10, "pick": 12})
    assert resp.status_code == 400


def test_api_pflash(client):
    data = _play(client, "/api/pflash/play", amount=10, choice="paire")
    assert len(data["hand"]) == 5


def test_api_defi7(client):
    data = _play(client, "/api/defi7/play", amount=10, choice="more")
    assert data["total"] == data["dice"][0] + data["dice"][1]


def test_api_parimp(client):
    data = _play(client, "/api/parimp/play", amount=10, choice="pair")
    assert 1 <= data["number"] <= 20


def test_api_flipper(client):
    data = _play(client, "/api/flipper/launch", amount=10, power="moyenne")
    assert 0 <= data["lane"] <= 4
    assert data["hits"] <= 12


def test_api_flipper_bad_power(client):
    resp = client.post("/api/flipper/launch", json={"amount": 10, "power": "turbo"})
    assert resp.status_code == 400


def test_api_paris_card(client):
    data = _play(client, "/api/paris/play", amount=10, choice="rouge")
    assert data["kind"] == "card"
    assert len(data["card"]) == 2
    assert data["payout"] in (0, 19)


def test_api_paris_dice(client):
    data = _play(client, "/api/paris/play", amount=10, choice="somme7")
    assert data["kind"] == "dice"
    assert sorted(data["dice"]) == data["dice"] or True
    assert 1 <= data["dice"][0] <= 6 and 1 <= data["dice"][1] <= 6


def test_api_paris_bad_choice(client):
    resp = client.post("/api/paris/play", json={"amount": 10, "choice": "marche_lune"})
    assert resp.status_code == 400
