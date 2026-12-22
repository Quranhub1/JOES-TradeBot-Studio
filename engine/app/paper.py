from __future__ import annotations

import os
from typing import Any
from uuid import UUID

import httpx


class PaperServiceError(Exception):
    pass


def _config() -> tuple[str, str, str]:
    url = os.getenv('SUPABASE_URL', '').rstrip('/')
    anon = os.getenv('SUPABASE_ANON_KEY', '')
    service = os.getenv('SUPABASE_SERVICE_ROLE_KEY', '')
    if not url or not anon or not service:
        raise PaperServiceError('Paper trading is not configured. Set SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY on the engine service.')
    return url, anon, service


async def authenticate_user(authorization: str | None) -> dict[str, Any]:
    if not authorization or not authorization.lower().startswith('bearer '):
        raise PaperServiceError('Sign in is required for paper trading.')
    url, anon, _ = _config()
    token = authorization.split(' ', 1)[1].strip()
    async with httpx.AsyncClient(timeout=12) as client:
        response = await client.get(url + '/auth/v1/user', headers={'apikey': anon, 'Authorization': 'Bearer ' + token})
    if response.status_code != 200:
        raise PaperServiceError('Your session is invalid or expired. Sign in again.')
    user = response.json()
    if not user.get('id'):
        raise PaperServiceError('Supabase did not return an authenticated user.')
    return user


async def rest_request(method: str, path: str, *, params: dict | None = None, body: dict | None = None, prefer: str | None = None) -> Any:
    url, _, service = _config()
    headers = {'apikey': service, 'Authorization': 'Bearer ' + service, 'Content-Type': 'application/json'}
    if prefer:
        headers['Prefer'] = prefer
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.request(method, url + '/rest/v1/' + path, params=params, json=body, headers=headers)
    if response.status_code >= 400:
        try:
            detail = response.json().get('message') or response.json().get('details') or response.text
        except Exception:
            detail = response.text
        raise PaperServiceError(str(detail)[:400])
    if not response.content:
        return None
    return response.json()


async def rpc(name: str, payload: dict) -> dict:
    result = await rest_request('POST', 'rpc/' + name, body=payload)
    if isinstance(result, dict):
        return result
    raise PaperServiceError('Paper trading database returned an unexpected response.')


def validate_uuid(value: str) -> str:
    return str(UUID(value))