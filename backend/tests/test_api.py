import json
from collections.abc import AsyncIterator, Iterator
from contextlib import asynccontextmanager
from uuid import UUID

import anyio
import pytest
from fastapi import FastAPI, HTTPException
from httpx import ASGITransport, AsyncClient

from app.core.config import Settings
from app.core.logging import JsonFormatter, logger
from app.main import create_app

pytestmark = pytest.mark.anyio


@pytest.fixture
def app() -> FastAPI:
    return create_app(Settings(_env_file=None, app_env="test"))


@asynccontextmanager
async def open_client(app: FastAPI) -> AsyncIterator[AsyncClient]:
    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        yield client


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
async def client(app: FastAPI) -> AsyncIterator[AsyncClient]:
    async with open_client(app) as client:
        yield client


@pytest.fixture
def request_logs(caplog: pytest.LogCaptureFixture) -> Iterator[pytest.LogCaptureFixture]:
    logger.addHandler(caplog.handler)
    try:
        yield caplog
    finally:
        logger.removeHandler(caplog.handler)


async def test_health_returns_exact_liveness_response(client: AsyncClient) -> None:
    response = await client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


async def test_status_returns_public_metadata(client: AsyncClient) -> None:
    response = await client.get("/api/v1/status")

    assert response.status_code == 200
    assert response.json() == {"name": "ReFind AI", "version": "0.1.0", "status": "running"}


async def test_schema_and_routes_use_custom_configuration() -> None:
    app = create_app(
        Settings(
            _env_file=None,
            app_env="test",
            app_name="ReFind Preview",
            app_version="0.2.0",
            api_v1_prefix="/preview/v1",
        )
    )
    async with open_client(app) as client:
        response = await client.get("/preview/v1/status")
        schema = (await client.get("/openapi.json")).json()
        old_response = await client.get("/api/v1/status")

    assert response.json() == {"name": "ReFind Preview", "version": "0.2.0", "status": "running"}
    assert schema["info"]["title"] == "ReFind Preview"
    assert schema["info"]["version"] == "0.2.0"
    assert "/preview/v1/status" in schema["paths"]
    assert old_response.status_code == 404


async def test_unknown_endpoint_returns_correlated_json(client: AsyncClient) -> None:
    response = await client.get("/missing")

    assert response.status_code == 404
    assert response.json() == {
        "error": {
            "code": "http_404",
            "message": "Not Found",
            "request_id": response.headers["x-request-id"],
        }
    }


async def test_generates_fresh_request_ids_and_security_headers(client: AsyncClient) -> None:
    supplied = str(UUID(int=1))
    first = await client.get("/health", headers={"X-Request-ID": supplied})
    second = await client.get("/health")

    request_id = UUID(first.headers["x-request-id"])
    assert request_id.version == 4
    assert str(request_id) not in {supplied, second.headers["x-request-id"]}
    assert first.headers["x-content-type-options"] == "nosniff"
    assert first.headers["x-frame-options"] == "DENY"
    assert first.headers["referrer-policy"] == "no-referrer"


@pytest.mark.parametrize(
    ("environment", "setting", "expected_status"),
    [
        ("development", None, 200),
        ("development", False, 404),
        ("production", None, 404),
        ("production", True, 200),
    ],
)
async def test_documentation_visibility(
    environment: str, setting: bool | None, expected_status: int
) -> None:
    app = create_app(Settings(_env_file=None, app_env=environment, docs_enabled=setting))
    async with open_client(app) as client:
        swagger = await client.get("/docs")
        schema = await client.get("/openapi.json")
        redoc = await client.get("/redoc")

    assert {swagger.status_code, schema.status_code, redoc.status_code} == {expected_status}
    if expected_status == 200:
        assert "SwaggerUIBundle" in swagger.text
        assert "ReDoc" in redoc.text
        assert set(schema.json()["paths"]) == {
            "/health",
            "/ready",
            "/api/v1/status",
            "/api/v1/users/me",
        }


@pytest.mark.parametrize(
    ("origin", "expected_status"), [("https://refind.example", 200), ("https://other.example", 400)]
)
async def test_cors_preflight_and_get(origin: str, expected_status: int) -> None:
    app = create_app(Settings(_env_file=None, cors_allowed_origins=["https://refind.example"]))
    async with open_client(app) as client:
        preflight = await client.options(
            "/api/v1/status", headers={"Origin": origin, "Access-Control-Request-Method": "GET"}
        )
        response = await client.get("/api/v1/status", headers={"Origin": origin})

    assert preflight.status_code == expected_status
    assert preflight.headers["x-content-type-options"] == "nosniff"
    assert UUID(preflight.headers["x-request-id"]).version == 4
    assert response.status_code == 200
    if expected_status == 200:
        assert preflight.headers["access-control-allow-origin"] == origin
        assert response.headers["access-control-allow-origin"] == origin
        assert response.headers["access-control-expose-headers"] == "X-Request-ID"
        assert "access-control-allow-credentials" not in response.headers
    else:
        assert "access-control-allow-origin" not in preflight.headers
        assert "access-control-allow-origin" not in response.headers


async def test_http_error_preserves_security_and_protocol_headers(app: FastAPI) -> None:
    @app.get("/protected")
    async def protected() -> None:
        raise HTTPException(401, "private details", headers={"WWW-Authenticate": "Bearer"})

    async with open_client(app) as client:
        unauthorized = await client.get("/protected")
        wrong_method = await client.post("/health")

    assert unauthorized.status_code == 401
    assert unauthorized.headers["www-authenticate"] == "Bearer"
    assert "private details" not in unauthorized.text
    assert unauthorized.json()["error"]["request_id"] == unauthorized.headers["x-request-id"]
    assert wrong_method.status_code == 405
    assert "GET" in wrong_method.headers["allow"]


async def test_validation_error_omits_supplied_input(app: FastAPI) -> None:
    @app.get("/integer/{value}")
    async def integer(value: int) -> int:
        return value

    async with open_client(app) as client:
        response = await client.get("/integer/sample-sensitive-value")

    assert response.status_code == 422
    assert response.json() == {
        "error": {
            "code": "validation_error",
            "message": "The request did not match the expected format.",
            "request_id": response.headers["x-request-id"],
        }
    }
    assert "sample-sensitive-value" not in response.text


async def test_unexpected_error_is_safe_correlated_and_cors_enabled(
    request_logs: pytest.LogCaptureFixture,
) -> None:
    app = create_app(
        Settings(_env_file=None, debug=True, cors_allowed_origins=["https://refind.example"])
    )

    @app.get("/failure")
    async def fail() -> None:
        raise RuntimeError("sample-sensitive-exception")

    async with open_client(app) as client:
        response = await client.get("/failure", headers={"Origin": "https://refind.example"})

    assert response.status_code == 500
    assert response.headers["access-control-allow-origin"] == "https://refind.example"
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.json() == {
        "error": {
            "code": "internal_error",
            "message": "An unexpected error occurred.",
            "request_id": response.headers["x-request-id"],
        }
    }
    record = next(record for record in request_logs.records if record.msg == "request_failed")
    entry = json.loads(JsonFormatter().format(record))
    assert entry["exception_type"] == "RuntimeError"
    assert entry["request_id"] == response.headers["x-request-id"]
    assert "sample-sensitive-exception" not in request_logs.text


async def test_structured_access_logs_omit_request_data(
    app: FastAPI, request_logs: pytest.LogCaptureFixture
) -> None:
    @app.post("/items/{item_id}")
    async def item(item_id: str, body: dict) -> dict:
        return body

    async with open_client(app) as client:
        response = await client.post(
            "/items/sample-private-path?contact=sample-private-query",
            headers={
                "Authorization": "Bearer sample-private-token",
                "Cookie": "sample-private-cookie",
            },
            json={"evidence": "sample-private-body"},
        )

    record = next(record for record in request_logs.records if record.msg == "request_completed")
    formatter = JsonFormatter()
    entry = json.loads(formatter.format(record))
    assert entry == {
        "timestamp": entry["timestamp"],
        "level": "INFO",
        "event": "request_completed",
        "request_id": response.headers["x-request-id"],
        "method": "POST",
        "route": "/items/{item_id}",
        "status_code": 200,
        "duration_ms": entry["duration_ms"],
    }
    assert entry["timestamp"].endswith("+00:00")
    assert entry["duration_ms"] >= 0
    assert "sample-private-" not in formatter.format(record)


async def test_missing_database_returns_503_without_affecting_liveness() -> None:
    app = create_app(Settings(_env_file=None, database_url="", database_password=""))

    async with open_client(app) as client:
        readiness = await client.get("/ready")
        liveness = await client.get("/health")

    assert readiness.status_code == 503
    assert readiness.json() == {"status": "unavailable"}
    assert liveness.status_code == 200


async def test_readiness_timeout_returns_safe_503(monkeypatch: pytest.MonkeyPatch) -> None:
    @asynccontextmanager
    async def stalled_connect(_engine):
        await anyio.sleep_forever()
        yield

    settings = Settings(_env_file=None, app_env="test", database_password="example-only")
    app = create_app(settings)
    async with open_client(app) as client:
        database = app.state.database
        monkeypatch.setattr(database, "connect_timeout", 0.01)
        monkeypatch.setattr(type(database.engine), "connect", stalled_connect)
        with anyio.fail_after(1):
            response = await client.get("/ready")

    assert response.status_code == 503
    assert response.json() == {"status": "unavailable"}
