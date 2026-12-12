# ReFind AI backend

The shared FastAPI service exposes HTTP liveness, PostgreSQL readiness, application status, authenticated user profiles, and configurable API documentation. The backend uses Python 3.12, Uvicorn, Pydantic, Pydantic Settings, and standard-library logging. SQLAlchemy and Psycopg provide asynchronous PostgreSQL access. Alembic manages schema revisions, and GeoAlchemy2 and pgvector support spatial and vector types. uv locks dependencies, HTTPX and Pytest exercise the API in-process, and Ruff checks linting and formatting. The exact dependency versions are recorded in [uv.lock](uv.lock).

## Architecture

`app/main.py` builds a FastAPI application with its own settings and a lifespan for startup and shutdown. `app/api/v1` contains versioned routes, and `app/schemas` defines response contracts. `app/core` handles settings, logging, and errors. The HTTP middleware supplies correlation IDs and security headers, enforces the configured CORS policy, and handles unexpected exceptions. `app/db` owns the connection pool, declarative metadata, and request-scoped sessions. Application code can use `get_session` as a FastAPI dependency and use `async with session.begin():` to commit on success and roll back on exception. Session cleanup rolls back uncommitted work. `app/models` and `app/repositories` manage profile persistence. `app/security` verifies OIDC access tokens and supplies the authenticated identity dependency.

## Local setup

Install uv and use its managed Python 3.12 or an existing Python 3.12 installation. Run these commands from the repository root.

```bash
cd backend
uv sync --locked
test -e .env || cp .env.example .env
uv run python -m app
```

The default bind address is `127.0.0.1:8000`. Stop the server with Ctrl+C. Running from `backend/` makes `backend/.env` the local environment file.

## Configuration

Process environment variables take precedence over `.env`. The service can start with its built-in defaults.

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_NAME` | `ReFind AI` | Public application name |
| `APP_VERSION` | `0.1.0` | Public application version |
| `APP_ENV` | `development` | Selects `development`, `test`, or `production` |
| `DEBUG` | `false` | Framework debug mode for development or test. Setting it to true in production fails validation. |
| `API_V1_PREFIX` | `/api/v1` | Versioned route prefix with a leading slash and no trailing slash |
| `HOST` and `PORT` | `127.0.0.1` and `8000` | Bind address and port for `python -m app` |
| `LOG_LEVEL` | `INFO` | Logging threshold from `DEBUG` through `CRITICAL` |
| `CORS_ALLOWED_ORIGINS` | `[]` | JSON array of exact HTTP(S) browser origins, for example `["http://localhost:3000"]`. CORS permits GET and exposes the request ID header. Browser credentials are disabled. |
| `DOCS_ENABLED` | Enabled in development and test | Controls Swagger UI, OpenAPI JSON, and ReDoc together. Production defaults to disabled. |

## Database settings

Start and bootstrap PostgreSQL before running migrations. Set `DATABASE_PASSWORD` in the backend's ignored `.env` to the Compose application password. The native backend uses `127.0.0.1:5434`. A future backend container on the same Compose network uses `postgres:5432`. [Database startup and credentials](../infrastructure/database/README.md#prerequisites-and-startup)

| Variable | Default or behavior |
| --- | --- |
| `DATABASE_HOST` and `DATABASE_PORT` | `127.0.0.1` and `5434` |
| `DATABASE_NAME` and `DATABASE_USER` | `refind_ai` and `refind_app` |
| `DATABASE_PASSWORD` | Application role credential. Blank leaves the database unconfigured when a URL is absent. |
| `DATABASE_URL` | Optional `postgresql://` or `postgresql+psycopg://` URL. Takes precedence for connection coordinates and credentials. Percent-encode reserved characters in URL credentials. |
| `DATABASE_POOL_SIZE` and `DATABASE_MAX_OVERFLOW` | `5` persistent and up to `5` overflow connections per backend process |
| `DATABASE_CONNECT_TIMEOUT` | `3` seconds by default. Bounds the driver connect attempt, pool wait, and overall readiness check. |
| `DATABASE_POOL_RECYCLE` | `1800` seconds |
| `DATABASE_SSL_MODE` and `DATABASE_SSL_ROOT_CERT` | Set TLS mode and optional trusted CA path. These override `sslmode` and `sslrootcert` URL options. Defaults to `disable` locally and requires `verify-full` in production. |

### Run migrations

Supply the **migration** connection URL as `DATABASE_MIGRATION_URL` in the migration process environment. For a native development session, use `postgresql://refind_migrator:<migration-password>@127.0.0.1:5434/refind_ai`. Read the value without echoing it, then run these commands from `backend/`.

```bash
printf 'Migration URL: '
read -rs DATABASE_MIGRATION_URL
printf '\n'
export DATABASE_MIGRATION_URL
uv run --locked alembic upgrade head
uv run --locked alembic current
unset DATABASE_MIGRATION_URL
```

The initial revision verifies PostGIS and pgvector and records the migration under `refind_meta`. Its downgrade to `base` removes the revision stamp and retains the shared extensions and schemas. Future features should introduce their tables and explicit runtime grants through dedicated migrations. [Database roles](../infrastructure/database/README.md#roles-and-existing-databases)

## HTTP endpoints

| Endpoint | Response |
| --- | --- |
| `GET /health` | HTTP 200 with `{"status":"healthy"}` when the API process responds |
| `GET /ready` | HTTP 200 with `{"status":"ready"}` when the application role can reach PostgreSQL, or HTTP 503 with `{"status":"unavailable"}` |
| `GET /api/v1/status` | HTTP 200 with `{"name":"ReFind AI","version":"0.1.0","status":"running"}` under the default configuration |
| `GET /docs` | Swagger UI when documentation is enabled |
| `GET /openapi.json` | OpenAPI schema when documentation is enabled |
| `GET /redoc` | ReDoc when documentation is enabled |

Each request gets a server-generated UUID in the `X-Request-ID` response header. API errors carry the same ID alongside a stable error code and a safe message.

```json
{"error":{"code":"http_404","message":"Not Found","request_id":"acfba83c-057c-4fbd-a440-3c7de22e91d2"}}
```

Request completion logs are JSON with a UTC timestamp, level, request ID, method, route template, response status, and duration. Unmatched routes use a null route. The launcher disables raw Uvicorn access logs. Unexpected failures record the exception class and request ID with a generic HTTP 500 response.

## Tests and quality checks

Run from `backend/`.

```bash
uv sync --locked
uv run ruff check .
uv run ruff format --check .
uv run pytest -v -m 'not database'
```

Unit tests use HTTPX's ASGI transport and need no PostgreSQL instance. Run `../scripts/test-database.sh` for isolated PostgreSQL integration tests. [Backend CI](../.github/workflows/backend.yml)

## Current scope

The health endpoint measures process liveness. Readiness verifies PostgreSQL connectivity using the runtime role. Public identity and profile authorization are implemented. Product tables, staff authorization, and additional rate limiting are planned. The shared backend reserves `/api/v1/admin/` in its design for future server-authorized private portal operations. Reporting, matching, messaging, and notifications are future product capabilities. [System architecture](../docs/architecture.md) · [Privacy and security](../docs/privacy-and-security.md)

## Shared user accounts

Configure the exact `OIDC_ISSUER` for the `refind-ai` realm. Local HTTP requires `OIDC_ALLOW_DEV_HTTP=true`. Both `GET /api/v1/users/me` and `PATCH /api/v1/users/me` require a valid Keycloak bearer access token. PATCH accepts only `display_name`. FastAPI checks RS256 signature, issuer, audience, authorized client, token type, subject and time claims. Unauthenticated requests receive 401, and inactive accounts receive 403. The API identifies users by issuer and subject. New profiles use the Keycloak username as their initial display name, and legacy email-based usernames are kept private.

Run `uv run --locked alembic upgrade head` with the restricted migration URL after the database bootstrap. Migration `0002_user_profiles` creates `refind.users` and grants the application role only the reads and column-level writes needed for profiles. Concurrent first access uses issuer and subject uniqueness. Email, role assignments, credentials and tokens stay outside the profile table. [Identity stack](../infrastructure/auth/README.md)
