import pytest
from cryptography.fernet import Fernet

from app import exchange_connections


def test_exchange_secret_round_trip(monkeypatch):
    monkeypatch.setenv("EXCHANGE_CREDENTIALS_ENCRYPTION_KEY", Fernet.generate_key().decode())
    secret = "test-api-secret-value"
    encrypted = exchange_connections.encrypt_secret(secret)
    assert secret not in encrypted
    assert exchange_connections.decrypt_secret(encrypted) == secret


def test_exchange_secret_requires_encryption_key(monkeypatch):
    monkeypatch.delenv("EXCHANGE_CREDENTIALS_ENCRYPTION_KEY", raising=False)
    with pytest.raises(exchange_connections.ExchangeConnectionError):
        exchange_connections.encrypt_secret("test-api-secret-value")


def test_exchange_secret_rejects_wrong_key(monkeypatch):
    first_key = Fernet.generate_key().decode()
    monkeypatch.setenv("EXCHANGE_CREDENTIALS_ENCRYPTION_KEY", first_key)
    encrypted = exchange_connections.encrypt_secret("test-api-secret-value")
    monkeypatch.setenv("EXCHANGE_CREDENTIALS_ENCRYPTION_KEY", Fernet.generate_key().decode())
    with pytest.raises(exchange_connections.ExchangeConnectionError):
        exchange_connections.decrypt_secret(encrypted)
