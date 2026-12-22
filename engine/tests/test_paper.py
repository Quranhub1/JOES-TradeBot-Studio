import pytest

from app.paper import PaperServiceError, _config, validate_uuid


def test_validate_uuid_normalizes_valid_identifier():
    assert validate_uuid('550E8400-E29B-41D4-A716-446655440000') == '550e8400-e29b-41d4-a716-446655440000'


def test_validate_uuid_rejects_invalid_identifier():
    with pytest.raises(ValueError):
        validate_uuid('not-a-uuid')


def test_paper_service_fails_closed_without_service_role_key(monkeypatch):
    monkeypatch.setenv('SUPABASE_URL', 'https://example.supabase.co')
    monkeypatch.setenv('SUPABASE_ANON_KEY', 'publishable-test-key')
    monkeypatch.delenv('SUPABASE_SERVICE_ROLE_KEY', raising=False)
    with pytest.raises(PaperServiceError, match='not configured'):
        _config()


def test_paper_service_requires_all_database_configuration(monkeypatch):
    monkeypatch.delenv('SUPABASE_URL', raising=False)
    monkeypatch.delenv('SUPABASE_ANON_KEY', raising=False)
    monkeypatch.delenv('SUPABASE_SERVICE_ROLE_KEY', raising=False)
    with pytest.raises(PaperServiceError, match='not configured'):
        _config()