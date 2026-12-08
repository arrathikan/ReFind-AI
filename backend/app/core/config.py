from typing import Annotated, Literal, Self

from pydantic import (
    AnyHttpUrl,
    Field,
    StringConstraints,
    TypeAdapter,
    field_validator,
    model_validator,
)
from pydantic_settings import BaseSettings, SettingsConfigDict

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
        return self

    @property
    def show_docs(self) -> bool:
        if self.docs_enabled is not None:
            return self.docs_enabled
        return self.app_env != "production"
