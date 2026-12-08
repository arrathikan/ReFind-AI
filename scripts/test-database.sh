#!/usr/bin/env bash
set +x
set -euo pipefail

repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
project="refind-db-test-$(openssl rand -hex 8)"
export REFIND_POSTGRES_CONTAINER="${project}-postgres"
export REFIND_POSTGRES_VOLUME="${project}-data"
export REFIND_POSTGRES_PORT=0
export REFIND_POSTGRES_DATABASE=refind_ai_test
export REFIND_POSTGRES_BOOTSTRAP_USER=refind_bootstrap
REFIND_POSTGRES_BOOTSTRAP_PASSWORD=$(openssl rand -hex 24)
REFIND_POSTGRES_MIGRATION_PASSWORD=$(openssl rand -hex 24)
REFIND_POSTGRES_APP_PASSWORD=$(openssl rand -hex 24)
export REFIND_POSTGRES_BOOTSTRAP_PASSWORD
export REFIND_POSTGRES_MIGRATION_PASSWORD
export REFIND_POSTGRES_APP_PASSWORD

compose() {
    docker compose --env-file /dev/null --project-name "$project" \
        --file "$repo/infrastructure/database/compose.yaml" "$@"
}

psql_admin() {
    compose exec -T postgres sh -c '
        export PGPASSWORD="$POSTGRES_PASSWORD"
        exec psql -XqAt -v ON_ERROR_STOP=1 -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" "$@"
    ' sh "$@"
}

# The test stack uses fresh container and volume names and an automatic loopback port.
if docker volume inspect "$REFIND_POSTGRES_VOLUME" >/dev/null 2>&1 ||
   docker container inspect "$REFIND_POSTGRES_CONTAINER" >/dev/null 2>&1; then
    echo "Disposable database names already exist." >&2
    exit 1
fi
trap 'compose --profile tools down --volumes' EXIT

compose --profile tools config --quiet
compose up --build --wait --wait-timeout 90 postgres
container_id=$(compose ps -q postgres)
docker inspect --format 'PostgreSQL health: {{.State.Health.Status}}' "$container_id"
compose run --rm bootstrap

address=$(compose port postgres 5432)
port=${address##*:}
test "${address%:*}" = "127.0.0.1"
export REFIND_TEST_DATABASE_URL="postgresql://refind_app:$REFIND_POSTGRES_APP_PASSWORD@127.0.0.1:$port/refind_ai_test"
export REFIND_TEST_MIGRATION_URL="postgresql://refind_migrator:$REFIND_POSTGRES_MIGRATION_PASSWORD@127.0.0.1:$port/refind_ai_test"
if [ "${GITHUB_ACTIONS:-}" = true ]; then
    printf '::add-mask::%s\n' "$REFIND_POSTGRES_BOOTSTRAP_PASSWORD" \
        "$REFIND_POSTGRES_MIGRATION_PASSWORD" "$REFIND_POSTGRES_APP_PASSWORD" \
        "$REFIND_TEST_DATABASE_URL" "$REFIND_TEST_MIGRATION_URL"
fi

cd "$repo/backend"
uv run --locked pytest -v -m database
psql_admin -c "SHOW server_version" \
    -c "SELECT extname || ' ' || extversion FROM pg_extension WHERE extname IN ('postgis', 'vector') ORDER BY extname"

psql_admin <<'SQL'
CREATE TABLE refind.persistence_probe (value integer NOT NULL);
INSERT INTO refind.persistence_probe VALUES (42);
SQL
compose stop postgres
uv run --locked python - <<'PY'
import asyncio
from os import environ

from httpx import ASGITransport, AsyncClient

from app.core.config import Settings
from app.main import create_app


async def main():
    app = create_app(Settings(_env_file=None, app_env="test",
                              database_url=environ["REFIND_TEST_DATABASE_URL"]))
    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        readiness = await client.get("/ready")
        assert readiness.status_code == 503
        assert readiness.json() == {"status": "unavailable"}
        assert (await client.get("/health")).status_code == 200
    print("Confirmed HTTP 503 with PostgreSQL stopped while liveness stayed at HTTP 200.")


asyncio.run(main())
PY
compose up --wait --wait-timeout 90 postgres
test "$(compose ps -q postgres)" = "$container_id"
compose run --rm bootstrap
test "$(psql_admin -c "SELECT value FROM refind.persistence_probe")" = 42
echo "Confirmed persisted data after a container restart and repeat bootstrap."
