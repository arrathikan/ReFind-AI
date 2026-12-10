from sqlalchemy import func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.security.oidc import VerifiedIdentity


async def get_or_create_user(session: AsyncSession, identity: VerifiedIdentity) -> User:
    existing = select(User).where(
        User.identity_issuer == identity.issuer, User.identity_subject == identity.subject
    )
    if user := await session.scalar(existing):
        return user
    statement = (
        insert(User)
        .values(
            identity_issuer=identity.issuer,
            identity_subject=identity.subject,
            display_name=identity.display_name or "ReFind member",
        )
        .on_conflict_do_nothing(constraint="uq_users_identity")
        .returning(User)
    )
    if user := await session.scalar(statement):
        return user
    return (await session.scalars(existing)).one()


async def update_display_name(session: AsyncSession, user: User, name: str) -> User | None:
    return await session.scalar(
        update(User)
        .where(User.id == user.id, User.status == "active")
        .values(display_name=name, updated_at=func.now())
        .returning(User)
    )
