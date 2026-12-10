#!/usr/bin/env bash
set +x
set -euo pipefail
umask 077

repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
project="refind-auth-test-$(openssl rand -hex 8)"
workspace=$(mktemp -d)
api_pid=
database() {
    docker compose --env-file "$workspace/stack.env" -p "$project-db" \
        -f "$repo/infrastructure/database/compose.yaml" "$@"
}
auth() {
    docker compose --env-file "$workspace/stack.env" -p "$project-id" \
        -f "$repo/infrastructure/auth/compose.yaml" "$@"
}
cleanup() {
    if [[ -n "$api_pid" ]]; then kill "$api_pid" 2>/dev/null || true; fi
    auth --profile tools down >/dev/null 2>&1 || true
    database --profile tools down --volumes >/dev/null 2>&1 || true
    rm -f -- "$workspace/stack.env" "$workspace/api.log"
    rmdir -- "$workspace"
}

if docker volume inspect "$project-data" >/dev/null 2>&1 ||
   docker container inspect "$project-postgres" >/dev/null 2>&1; then
    echo "Disposable authentication stack names already exist." >&2
    exit 1
fi
trap cleanup EXIT

python3 - "$project" > "$workspace/stack.env" <<'PY'
from contextlib import ExitStack
from secrets import token_hex
from socket import socket
import sys

project = sys.argv[1]
with ExitStack() as stack:
    ports = []
    for _ in range(5):
        probe = stack.enter_context(socket())
        probe.bind(("127.0.0.1", 0))
        ports.append(probe.getsockname()[1])
identity, admin, mail, web, api = ports
settings = {
    "REFIND_POSTGRES_CONTAINER": project + "-postgres",
    "REFIND_POSTGRES_VOLUME": project + "-data",
    "REFIND_POSTGRES_DATABASE": "refind_ai_test",
    "REFIND_POSTGRES_PORT": 0,
    "REFIND_DATABASE_NETWORK": project + "-db_default",
    "REFIND_KEYCLOAK_ORIGIN": f"http://localhost:{identity}",
    "REFIND_KEYCLOAK_PORT": identity,
    "REFIND_KEYCLOAK_ADMIN_PORT": admin,
    "REFIND_MAILPIT_PORT": mail,
    "REFIND_WEB_ORIGIN": f"http://localhost:{web}",
    "REFIND_TEST_API_PORT": api,
}
for key in ("POSTGRES_BOOTSTRAP_PASSWORD", "POSTGRES_MIGRATION_PASSWORD", "POSTGRES_APP_PASSWORD",
            "KEYCLOAK_DB_PASSWORD", "KEYCLOAK_BOOTSTRAP_PASSWORD", "WEB_CLIENT_SECRET", "WEB_SESSION_KEY"):
    settings["REFIND_" + key] = token_hex(32)
for key, value in settings.items():
    print(f"{key}={value}")
PY

set -a
# All values in this file are produced by the fixture generator above.
source "$workspace/stack.env"
set +a
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then
    printf '::add-mask::%s\n' "$REFIND_POSTGRES_BOOTSTRAP_PASSWORD" "$REFIND_POSTGRES_MIGRATION_PASSWORD" \
        "$REFIND_POSTGRES_APP_PASSWORD" "$REFIND_KEYCLOAK_DB_PASSWORD" \
        "$REFIND_KEYCLOAK_BOOTSTRAP_PASSWORD" "$REFIND_WEB_CLIENT_SECRET" "$REFIND_WEB_SESSION_KEY"
fi

database up --build --wait --wait-timeout 110 postgres
database run --rm bootstrap
auth run --rm auth-bootstrap
if ! auth up --wait --wait-timeout 260; then
    auth logs --no-color --tail 24 keycloak
    exit 1
fi

address=$(database port postgres 5432)
test "${address%:*}" = "127.0.0.1"
export DATABASE_PORT="${address##*:}" DATABASE_NAME=refind_ai_test
export DATABASE_PASSWORD="$REFIND_POSTGRES_APP_PASSWORD" DATABASE_URL= DATABASE_USER=refind_app
export DATABASE_MIGRATION_URL="postgresql://refind_migrator:$REFIND_POSTGRES_MIGRATION_PASSWORD@127.0.0.1:$DATABASE_PORT/refind_ai_test"
export APP_ENV=test HOST=127.0.0.1 PORT="$REFIND_TEST_API_PORT" OIDC_ALLOW_DEV_HTTP=true
export OIDC_ISSUER="$REFIND_KEYCLOAK_ORIGIN/realms/refind-ai"
export REFIND_OIDC_ISSUER="$OIDC_ISSUER" REFIND_AUTH_ALLOW_DEV_HTTP=true
export REFIND_API_URL="http://127.0.0.1:$REFIND_TEST_API_PORT"

cd "$repo/backend"
uv run --locked alembic upgrade head
.venv/bin/python -m app > "$workspace/api.log" 2>&1 &
api_pid=$!
for _ in {1..40}; do
    if curl -fsS "$REFIND_API_URL/ready" >/dev/null 2>&1; then break; fi
    sleep 0.25
done
curl -fsS "$REFIND_API_URL/ready" >/dev/null

cd "$repo/web"
npm exec -- playwright test --config playwright.auth.config.ts
