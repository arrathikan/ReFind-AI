from pathlib import Path

import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_loads_dotenv_and_prefers_process_environment(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    dotenv = tmp_path / ".env"
    dotenv.write_text(
        'APP_NAME="Test ReFind"\nAPP_VERSION=1.2.3\nAPP_ENV=test\nDEBUG=true\n'
        "HOST=0.0.0.0\nPORT=9000\nAPI_V1_PREFIX=/api/v2\nLOG_LEVEL=WARNING\n"
        'CORS_ALLOWED_ORIGINS=\'["http://localhost:3000","https://refind.example"]\'\n'
        "DOCS_ENABLED=false\n",
        encoding="utf-8",
    )
    monkeypatch.setenv("PORT", "9100")

    settings = Settings(_env_file=dotenv)

    assert settings.app_name == "Test ReFind"
    assert settings.app_version == "1.2.3"
    assert settings.app_env == "test"
    assert settings.debug is True
    assert settings.api_v1_prefix == "/api/v2"
    assert settings.host == "0.0.0.0"
    assert settings.port == 9100
    assert settings.log_level == "WARNING"
    assert settings.cors_allowed_origins == ("http://localhost:3000", "https://refind.example")
    assert settings.show_docs is False


@pytest.mark.parametrize(
    "values",
    [
        {"app_env": "staging"},
        {"app_env": "production", "debug": True},
        {"port": 0},
        {"port": 65536},
        {"api_v1_prefix": "api/v1"},
        {"api_v1_prefix": "/api/v1/"},
        {"log_level": "SILENT"},
        {"cors_allowed_origins": ["*"]},
        {"cors_allowed_origins": ["https://*.example.org"]},
        {"cors_allowed_origins": ["https://refind.example/path"]},
        {"cors_allowed_origins": ["https://refind.example/"]},
        {"cors_allowed_origins": ["https://user:sample-private-value@refind.example"]},
    ],
)
def test_rejects_invalid_configuration(values: dict) -> None:
    with pytest.raises(ValidationError) as exception:
        Settings(_env_file=None, **values)

    assert "sample-private-value" not in str(exception.value)


def test_loads_database_settings_without_exposing_password(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_HOST", "postgres")
    monkeypatch.setenv("DATABASE_PORT", "5432")
    monkeypatch.setenv("DATABASE_USER", "refind_runtime")
    monkeypatch.setenv("DATABASE_PASSWORD", "example-only@:/#")
    monkeypatch.setenv("DATABASE_POOL_SIZE", "7")
    monkeypatch.setenv("DATABASE_MAX_OVERFLOW", "0")
    monkeypatch.setenv("DATABASE_CONNECT_TIMEOUT", "4")
    monkeypatch.setenv("DATABASE_POOL_RECYCLE", "600")

    settings = Settings(_env_file=None)
    endpoint = settings.database_endpoint()

    assert endpoint is not None
    assert (endpoint.host, endpoint.port, endpoint.username) == ("postgres", 5432, "refind_runtime")
    assert endpoint.password == "example-only@:/#"
    assert "example-only" not in str(settings)
    assert "example-only" not in str(endpoint)
    assert settings.database_pool_size == 7
    assert settings.database_max_overflow == 0
    assert settings.database_connect_timeout == 4
    assert settings.database_pool_recycle == 600


def test_database_url_takes_precedence_and_supports_verified_tls(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv(
        "DATABASE_URL",
        "postgresql://refind_app:example-only@database.example/refind_ai?sslmode=verify-full",
    )
    monkeypatch.setenv("DATABASE_HOST", "ignored.example")
    settings = Settings(_env_file=None, app_env="production")

    endpoint = settings.database_endpoint()

    assert endpoint is not None
    assert endpoint.host == "database.example"
    assert endpoint.drivername == "postgresql+psycopg"
    assert settings.effective_database_ssl_mode == "verify-full"
    assert "example-only" not in repr(settings)


@pytest.mark.parametrize(
    "values",
    [
        {"database_port": 0},
        {"database_pool_size": 0},
        {"database_max_overflow": -1},
        {"database_connect_timeout": 1},
        {"database_pool_recycle": 0},
        {"app_env": "production", "database_ssl_mode": "prefer"},
        {"database_url": "sqlite:///example-only"},
        {"database_url": "postgresql://user:example-only@host/db?password=example-only"},
    ],
)
def test_invalid_database_settings_hide_input(values: dict) -> None:
    with pytest.raises(ValidationError) as exception:
        Settings(_env_file=None, **values)

    assert "example-only" not in str(exception.value)
