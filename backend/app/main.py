from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from httpx import AsyncClient
from starlette.exceptions import HTTPException

from app.api.v1.router import router
from app.core.config import Settings
from app.core.exceptions import handle_http_error, handle_validation_error
from app.core.logging import configure_logging, logger
from app.db.session import Database
from app.middleware.errors import UnhandledErrorMiddleware
from app.middleware.requests import REQUEST_ID_HEADER, RequestContextMiddleware
from app.schemas.status import HealthResponse, ReadinessResponse
from app.security.oidc import AccessTokenVerifier


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    configure_logging(app.state.settings.log_level)
    settings: Settings = app.state.settings
    database = Database(settings) if settings.database_endpoint() is not None else None
    app.state.database = database
    logger.info("application_started")
    try:
        async with AsyncClient(timeout=3, follow_redirects=False, trust_env=False) as client:
            app.state.token_verifier = (
                AccessTokenVerifier(settings.oidc_issuer, client) if settings.oidc_issuer else None
            )
            yield
    finally:
        if database is not None:
            await database.engine.dispose()
        logger.info("application_stopped")


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings if settings is not None else Settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Shared API for the ReFind AI web and mobile lost-and-found platform.",
        debug=settings.debug,
        lifespan=lifespan,
        openapi_url="/openapi.json" if settings.show_docs else None,
        docs_url="/docs" if settings.show_docs else None,
        redoc_url="/redoc" if settings.show_docs else None,
    )
    app.state.settings = settings
    app.add_exception_handler(HTTPException, handle_http_error)
    app.add_exception_handler(RequestValidationError, handle_validation_error)

    # Request metadata wraps CORS preflights. CORS wraps the JSON error boundary.
    app.add_middleware(UnhandledErrorMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_allowed_origins,
        allow_methods=["GET"],
        expose_headers=[REQUEST_ID_HEADER],
    )
    app.add_middleware(RequestContextMiddleware)

    @app.get("/health", tags=["status"], summary="Check HTTP process liveness")
    async def health() -> HealthResponse:
        return HealthResponse()

    @app.get(
        "/ready",
        tags=["status"],
        summary="Check PostgreSQL connectivity",
        responses={503: {"model": ReadinessResponse, "description": "Database unavailable"}},
    )
    async def readiness(request: Request, response: Response) -> ReadinessResponse:
        database: Database | None = request.app.state.database
        if database is None or not await database.is_ready():
            response.status_code = 503
            return ReadinessResponse(status="unavailable")
        return ReadinessResponse(status="ready")

    app.include_router(router, prefix=settings.api_v1_prefix)
    return app
