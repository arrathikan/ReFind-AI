from typing import Annotated

from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.security.oidc import (
    AccessTokenVerifier,
    IdentityServiceUnavailable,
    InvalidAccessToken,
    VerifiedIdentity,
)

bearer = HTTPBearer(auto_error=False)


async def require_verified_identity(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> VerifiedIdentity:
    unauthorized = HTTPException(status_code=401, headers={"WWW-Authenticate": "Bearer"})
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise unauthorized
    verifier: AccessTokenVerifier | None = request.app.state.token_verifier
    if verifier is None:
        raise unauthorized
    try:
        identity = await verifier.verify(credentials.credentials)
    except InvalidAccessToken:
        raise unauthorized from None
    except IdentityServiceUnavailable:
        raise HTTPException(status_code=503) from None
    if not identity.email_verified:
        raise HTTPException(status_code=403)
    return identity
