"""Tests du portefeuille de jetons."""

import pytest

from casino.wallet import Wallet


@pytest.fixture
def wallet(tmp_path):
    return Wallet(str(tmp_path / "wallet.json"), starting_balance=1000)


def test_initial_balance(wallet):
    assert wallet.balance == 1000


def test_debit_success_and_persistence(wallet):
    assert wallet.debit(300) is True
    assert wallet.balance == 700
    assert Wallet(wallet.path).balance == 700


def test_debit_insufficient(wallet):
    assert wallet.debit(1001) is False
    assert wallet.balance == 1000


def test_debit_invalid_amount(wallet):
    assert wallet.debit(0) is False
    assert wallet.debit(-5) is False


def test_credit(wallet):
    wallet.credit(500)
    assert wallet.balance == 1500


def test_recharge_and_reset(wallet):
    wallet.debit(1000)
    wallet.recharge(1000)
    assert wallet.balance == 1000
    wallet.reset()
    assert wallet.balance == 1000


def test_corrupt_file_falls_back(tmp_path):
    path = tmp_path / "wallet.json"
    path.write_text("{not json", encoding="utf-8")
    assert Wallet(str(path)).balance == 1000
