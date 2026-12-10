#!/bin/sh
set -eu

: "${PGPASSWORD:?Pass the database .env first}"
: "${REFIND_KEYCLOAK_DB_PASSWORD:?A Keycloak database password is required}"
if [ "$PGPASSWORD" = "$REFIND_KEYCLOAK_DB_PASSWORD" ] ||
   [ "$REFIND_POSTGRES_APP_PASSWORD" = "$REFIND_KEYCLOAK_DB_PASSWORD" ] ||
   [ "$REFIND_POSTGRES_MIGRATION_PASSWORD" = "$REFIND_KEYCLOAK_DB_PASSWORD" ]; then
    echo "Use a separate Keycloak database password." >&2
    exit 1
fi
export PGCONNECT_TIMEOUT=5
exec psql -Xq --set=ON_ERROR_STOP=1 --file=/bootstrap.sql
