from ipaddress import ip_address
from typing import Annotated, Literal, Self
from urllib.parse import urlsplit

from pydantic import (
    AnyHttpUrl,
    Field,
    SecretStr,
    StringConstraints,
    TypeAdapter,
    field_validator,
    model_validator,
)
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL

from app.db.config import SSLMode, parse_postgres_url

NonEmptyString = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
http_origin = TypeAdapter(AnyHttpUrl)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        frozen=True,
        hide_input_in_errors=True,
    )

    app_name: NonEmptyString = "ReFind AI"
    app_version: NonEmptyString = "0.1.0"
    app_env: Literal["development", "test", "production"] = "development"
    debug: bool = False
    api_v1_prefix: str = Field(default="/api/v1", pattern=r"^(/[A-Za-z0-9_-]+)+$")
    host: NonEmptyString = "127.0.0.1"
    port: int = Field(default=8000, ge=1, le=65535)
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    cors_allowed_origins: tuple[str, ...] = ()
    docs_enabled: bool | None = None
    oidc_issuer: str = ""
    oidc_allow_dev_http: bool = False
    database_host: NonEmptyString = "127.0.0.1"
    database_port: int = Field(default=5434, ge=1, le=65535)
    database_name: NonEmptyString = "refind_ai"
    database_user: NonEmptyString = "refind_app"
    database_password: SecretStr | None = None
    database_url: SecretStr | None = None
    database_pool_size: int = Field(default=5, ge=1)
    database_max_overflow: int = Field(default=5, ge=0)
    database_connect_timeout: int = Field(default=3, ge=2, le=60)
    database_pool_recycle: int = Field(default=1800, ge=1)
    database_ssl_mode: SSLMode | None = None
    database_ssl_root_cert: NonEmptyString | None = None

    @field_validator(
        "database_password",
        "database_url",
        "database_ssl_mode",
        "database_ssl_root_cert",
        mode="before",
    )
    @classmethod
    def empty_database_values(cls, value: object) -> object:
        return None if value == "" else value

    @field_validator("database_url")
    @classmethod
    def validate_database_url(cls, value: SecretStr | None) -> SecretStr | None:
        if value is not None:
            parse_postgres_url(value.get_secret_value())
        return value

    @field_validator("cors_allowed_origins")
    @classmethod
    def validate_origins(cls, origins: tuple[str, ...]) -> tuple[str, ...]:
        for origin in origins:
            url = http_origin.validate_python(origin)
            if "*" in origin or url.path != "/" or url.username or url.password:
                raise ValueError(
                    "Use exact HTTP(S) browser origins without credentials or wildcards."
                )
            if origin != str(url).removesuffix("/") or "?" in origin or "#" in origin:
                raise ValueError(
                    "Use canonical browser origins without a trailing slash, query, or fragment."
                )
        return origins

    @model_validator(mode="after")
    def validate_production(self) -> Self:
        if self.app_env == "production" and self.debug:
            raise ValueError("DEBUG must be false in production.")
        if self.app_env == "production" and self.effective_database_ssl_mode != "verify-full":
            raise ValueError("Production database TLS requires verify-full.")
        if self.oidc_issuer:
            url = urlsplit(self.oidc_issuer)
            try:
                address = ip_address(url.hostname or "")
                local = address.is_loopback or address.is_private
            except ValueError:
                local = url.hostname == "localhost"
            if (
                not url.hostname
                or url.username is not None
                or url.password is not None
                or url.path != "/realms/refind-ai"
                or self.oidc_issuer != f"{url.scheme}://{url.netloc}{url.path}"
                or (
                    url.scheme != "https"
                    and not (
                        url.scheme == "http"
                        and local
                        and self.oidc_allow_dev_http
                        and self.app_env != "production"
                    )
                )
            ):
                raise ValueError(
                    "Use a canonical HTTPS refind-ai issuer or explicit local development HTTP."
                )
        return self

    @property
    def effective_database_ssl_mode(self) -> str:
        if self.database_ssl_mode is not None:
            return self.database_ssl_mode
        if self.database_url is not None:
            mode = parse_postgres_url(self.database_url.get_secret_value()).query.get("sslmode")
            if isinstance(mode, str):
                return mode
        return "verify-full" if self.app_env == "production" else "disable"

    def database_endpoint(self) -> URL | None:
        if self.database_url is not None:
            return parse_postgres_url(self.database_url.get_secret_value())
        if self.database_password is None:
            return None
        return URL.create(
            "postgresql+psycopg",
            username=self.database_user,
            password=self.database_password.get_secret_value(),
            host=self.database_host,
            port=self.database_port,
            database=self.database_name,
        )

    @property
    def show_docs(self) -> bool:
        if self.docs_enabled is not None:
            return self.docs_enabled
        return self.app_env != "production"
