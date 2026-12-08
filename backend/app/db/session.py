from asyncio import timeout
from collections.abc import AsyncIterator

from fastapi import HTTPException, Request
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import Settings


class Database:
    def __init__(self, settings: Settings) -> None:
        url = settings.database_endpoint()
        if url is None:
            raise ValueError("Application database credentials are required.")

        connection_options = {
            "connect_timeout": settings.database_connect_timeout,
            "sslmode": settings.effective_database_ssl_mode,
        }
        if settings.database_ssl_root_cert is not None:
            connection_options["sslrootcert"] = settings.database_ssl_root_cert
        self.engine = create_async_engine(
            url,
            connect_args=connection_options,
            hide_parameters=True,
            pool_pre_ping=True,
            pool_size=settings.database_pool_size,
            max_overflow=settings.database_max_overflow,
            pool_timeout=settings.database_connect_timeout,
            pool_recycle=settings.database_pool_recycle,
        )
        self.sessions = async_sessionmaker(self.engine, expire_on_commit=False)
        self.connect_timeout = settings.database_connect_timeout

    async def is_ready(self) -> bool:
        try:
            async with timeout(self.connect_timeout), self.engine.connect() as connection:
                return await connection.scalar(text("SELECT 1")) == 1
        except (SQLAlchemyError, TimeoutError, OSError):
            return False


async def get_session(request: Request) -> AsyncIterator[AsyncSession]:
    database: Database | None = request.app.state.database
    if database is None:
        raise HTTPException(status_code=503)
    async with database.sessions() as session:
        yield session
