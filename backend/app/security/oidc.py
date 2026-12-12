from asyncio import Lock, timeout
from dataclasses import dataclass
from time import monotonic
from typing import Any

import jwt
from httpx import AsyncClient, HTTPError
from jwt import InvalidTokenError, PyJWK

API_AUDIENCE = "refind-api"
PUBLIC_CLIENTS = frozenset({"refind-web", "refind-mobile"})
ALGORITHM = "RS256"


class InvalidAccessToken(Exception):
    """The token could not be authenticated."""


class IdentityServiceUnavailable(Exception):
    """Trusted discovery or the signing keys could not be loaded."""


@dataclass(frozen=True, slots=True)
class VerifiedIdentity:
    issuer: str
    subject: str
    display_name: str | None


class AccessTokenVerifier:
    def __init__(self, issuer: str, client: AsyncClient) -> None:
        self.issuer = issuer
        self._client = client
        self._keys: dict[str, PyJWK] = {}
        self._expires = 0.0
        self._next_refresh = 0.0
        self._refresh_lock = Lock()

    async def _json(self, url: str) -> dict[str, Any]:
        result = await self._client.get(url, headers={"Accept": "application/json"})
        result.raise_for_status()
        value = result.json()
        if not isinstance(value, dict):
            raise ValueError("Invalid provider response")
        return value

    async def _refresh(self) -> None:
        # Rate-limit unknown-key refreshes and retries to protect the provider.
        self._next_refresh = monotonic() + 5
        try:
            async with timeout(4):
                metadata = await self._json(f"{self.issuer}/.well-known/openid-configuration")
                jwks_url = f"{self.issuer}/protocol/openid-connect/certs"
                if metadata.get("issuer") != self.issuer or metadata.get("jwks_uri") != jwks_url:
                    raise ValueError("Discovery metadata did not match the configured issuer")
                response = await self._json(jwks_url)
                keys = {}
                for item in response["keys"]:
                    if (
                        item.get("kty") == "RSA"
                        and item.get("use") == "sig"
                        and item.get("alg") == ALGORITHM
                        and isinstance(item.get("kid"), str)
                    ):
                        key = PyJWK.from_dict(item, algorithm=ALGORITHM)
                        if item["kid"] in keys or key.key.key_size < 2048:
                            raise ValueError("Invalid signing key set")
                        keys[item["kid"]] = key
                if not keys:
                    raise ValueError("No supported signing keys")
        except (
            AttributeError,
            HTTPError,
            KeyError,
            TypeError,
            ValueError,
            jwt.PyJWTError,
            TimeoutError,
        ):
            raise IdentityServiceUnavailable from None
        self._keys = keys
        self._expires = monotonic() + 300

    async def _key(self, kid: str) -> PyJWK:
        async with self._refresh_lock:
            now = monotonic()
            cached = self._keys.get(kid)
            if cached and now < self._expires:
                return cached
            if now >= self._next_refresh:
                await self._refresh()
            if monotonic() >= self._expires:
                raise IdentityServiceUnavailable
            if key := self._keys.get(kid):
                return key
            raise InvalidAccessToken

    async def verify(self, token: str) -> VerifiedIdentity:
        if not token or len(token) > 8192:
            raise InvalidAccessToken
        try:
            header = jwt.get_unverified_header(token)
            kid = header.get("kid")
            if (
                header.get("alg") != ALGORITHM
                or not isinstance(kid, str)
                or not 0 < len(kid) <= 200
            ):
                raise InvalidAccessToken
            signing_key = await self._key(kid)
            claims = jwt.decode(
                token,
                signing_key,
                algorithms=[ALGORITHM],
                audience=API_AUDIENCE,
                issuer=self.issuer,
                options={"require": ["exp", "iat", "iss", "aud", "sub", "typ", "azp"]},
            )
            subject = claims["sub"]
            client = claims["azp"]
            if (
                claims["typ"] != "Bearer"
                or not isinstance(client, str)
                or client not in PUBLIC_CLIENTS
                or not isinstance(subject, str)
                or not subject.strip()
                or len(subject) > 255
            ):
                raise InvalidAccessToken
        except (InvalidTokenError, TypeError, ValueError, OverflowError):
            raise InvalidAccessToken from None
        name = claims.get("name")
        if not isinstance(name, str) or not name.strip():
            username = claims.get("preferred_username")
            # Earlier accounts used their email address as their Keycloak username.
            name = username if isinstance(username, str) and "@" not in username else None
        return VerifiedIdentity(
            self.issuer,
            subject,
            name.strip()[:120] if isinstance(name, str) and name.strip() else None,
        )
