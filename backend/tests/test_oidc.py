import json
from collections.abc import AsyncIterator
from time import time
from typing import Any

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric.rsa import generate_private_key
from httpx import ASGITransport, AsyncClient, MockTransport, Request, Response
from jwt.algorithms import RSAAlgorithm

from app.core.config import Settings
from app.main import create_app
from app.security import oidc
from app.security.dependencies import require_authenticated_identity

ISSUER = "https://identity.test/realms/refind-ai"
pytestmark = pytest.mark.anyio


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


class Provider:
    def __init__(self) -> None:
        self.key = generate_private_key(public_exponent=65537, key_size=2048)
        self.kid = "first"
        self.requests = 0
        self.discovery_issuer = ISSUER
        self.signing_key = self.key

    def handle(self, request: Request) -> Response:
        self.requests += 1
        url = str(request.url)
        if url == f"{ISSUER}/.well-known/openid-configuration":
            return Response(
                200,
                json={
                    "issuer": self.discovery_issuer,
                    "jwks_uri": f"{ISSUER}/protocol/openid-connect/certs",
                },
            )
        assert url == f"{ISSUER}/protocol/openid-connect/certs"
        material = json.loads(RSAAlgorithm.to_jwk(self.key.public_key()))
        return Response(
            200, json={"keys": [{**material, "kid": self.kid, "alg": "RS256", "use": "sig"}]}
        )

    def token(self, **changes: Any) -> str:
        claims = {
            "iss": ISSUER,
            "sub": "verified-user",
            "iat": int(time()) - 5,
            "exp": int(time()) + 60,
            "aud": ["refind-api"],
            "azp": "refind-web",
            "typ": "Bearer",
            "email_verified": True,
            **changes,
        }
        return jwt.encode(claims, self.signing_key, algorithm="RS256", headers={"kid": self.kid})


@pytest.fixture
def provider() -> Provider:
    return Provider()


@pytest.fixture
async def verifier(provider: Provider) -> AsyncIterator[oidc.AccessTokenVerifier]:
    async with AsyncClient(transport=MockTransport(provider.handle)) as transport:
        yield oidc.AccessTokenVerifier(ISSUER, transport)


@pytest.mark.parametrize(
    "changes",
    [
        {"exp": 100},
        {"nbf": 4_000_000_000},
        {"iss": "https://elsewhere.test/realms/refind-ai"},
        {"aud": "refind-web"},
        {"azp": "refind-admin"},
        {"typ": "ID"},
        {"sub": None},
        {"sub": " "},
    ],
)
async def test_invalid_claims(
    provider: Provider,
    verifier: oidc.AccessTokenVerifier,
    changes: dict[str, Any],
) -> None:
    with pytest.raises(oidc.InvalidAccessToken):
        await verifier.verify(provider.token(**changes))


async def test_valid_mobile_token_and_cached_signing_key(
    provider: Provider,
    verifier: oidc.AccessTokenVerifier,
) -> None:
    for client in ("refind-mobile", "refind-web"):
        identity = await verifier.verify(provider.token(azp=client, name="Test profile"))
        assert identity == oidc.VerifiedIdentity(ISSUER, "verified-user", "Test profile")
    assert provider.requests == 2


async def test_profile_name_falls_back_to_username_without_exposing_email(
    provider: Provider, verifier: oidc.AccessTokenVerifier
) -> None:
    new_account = await verifier.verify(provider.token(preferred_username="refind-user"))
    legacy_account = await verifier.verify(provider.token(preferred_username="person@example.test"))
    assert new_account.display_name == "refind-user"
    assert legacy_account.display_name is None


async def test_bad_signature_unsigned_and_wrong_algorithm(
    provider: Provider,
    verifier: oidc.AccessTokenVerifier,
) -> None:
    provider.signing_key = generate_private_key(public_exponent=65537, key_size=2048)
    wrong_algorithm = jwt.encode({"sub": "verified-user"}, b"x" * 32, algorithm="HS256")
    unsigned = jwt.encode({"sub": "verified-user"}, "", algorithm="none")
    for token in (provider.token(), wrong_algorithm, unsigned):
        with pytest.raises(oidc.InvalidAccessToken):
            await verifier.verify(token)


async def test_rotation_and_bounded_unknown_key_refresh(
    provider: Provider,
    verifier: oidc.AccessTokenVerifier,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    now = 20.0
    monkeypatch.setattr(oidc, "monotonic", lambda: now)
    await verifier.verify(provider.token())
    provider.key = provider.signing_key = generate_private_key(public_exponent=65537, key_size=2048)
    provider.kid = "rotated"
    with pytest.raises(oidc.InvalidAccessToken):
        await verifier.verify(provider.token())
    assert provider.requests == 2
    now += 6
    assert (await verifier.verify(provider.token())).subject == "verified-user"
    assert provider.requests == 4


async def test_discovery_checks_issuer(
    provider: Provider,
    verifier: oidc.AccessTokenVerifier,
) -> None:
    provider.discovery_issuer = "https://elsewhere.test"
    with pytest.raises(oidc.IdentityServiceUnavailable):
        await verifier.verify(provider.token())
    assert provider.requests == 1


async def test_api_requires_a_valid_token_without_requiring_verified_email(
    provider: Provider,
    verifier: oidc.AccessTokenVerifier,
) -> None:
    app = create_app(Settings(_env_file=None, app_env="test"))
    app.get("/test-identity")(require_authenticated_identity)
    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        app.state.token_verifier = verifier
        address = "/test-identity"
        missing = await client.get(address)
        assert missing.status_code == 401
        assert missing.headers["WWW-Authenticate"] == "Bearer"
        assert (
            await client.get(address, headers={"Authorization": "Bearer invalid"})
        ).status_code == 401
        token = provider.token(email_verified=False)
        accepted = await client.get(address, headers={"Authorization": f"Bearer {token}"})
        assert accepted.status_code == 200 and token not in accepted.text
        assert (await client.get("/health")).status_code == 200
