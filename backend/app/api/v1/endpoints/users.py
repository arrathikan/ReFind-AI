from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.user import User
from app.repositories.users import get_or_create_user, update_display_name
from app.schemas.user import UserProfile, UserProfileUpdate
from app.security.dependencies import require_authenticated_identity
from app.security.oidc import VerifiedIdentity

router = APIRouter(prefix="/users", tags=["users"])
Session = Annotated[AsyncSession, Depends(get_session)]


async def current_user(
    identity: Annotated[VerifiedIdentity, Depends(require_authenticated_identity)], session: Session
) -> User:
    user = await get_or_create_user(session, identity)
    if user.status != "active":
        raise HTTPException(status_code=403)
    return user


CurrentUser = Annotated[User, Depends(current_user)]


@router.get("/me", response_model=UserProfile)
async def get_profile(response: Response, user: CurrentUser, session: Session) -> User:
    await session.commit()
    response.headers["Cache-Control"] = "no-store"
    return user


@router.patch("/me", response_model=UserProfile)
async def patch_profile(
    body: UserProfileUpdate, response: Response, user: CurrentUser, session: Session
) -> User:
    updated = await update_display_name(session, user, body.display_name)
    if updated is None:
        raise HTTPException(status_code=403)
    await session.commit()
    response.headers["Cache-Control"] = "no-store"
    return updated
