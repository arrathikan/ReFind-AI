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
