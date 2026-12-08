#!/bin/sh
set -eu

: "${PGPASSWORD:?Bootstrap password is required}"
: "${REFIND_POSTGRES_MIGRATION_PASSWORD:?Migration password is required}"
: "${REFIND_POSTGRES_APP_PASSWORD:?Application password is required}"
if [ "$PGPASSWORD" = "$REFIND_POSTGRES_MIGRATION_PASSWORD" ] ||
   [ "$PGPASSWORD" = "$REFIND_POSTGRES_APP_PASSWORD" ] ||
   [ "$REFIND_POSTGRES_MIGRATION_PASSWORD" = "$REFIND_POSTGRES_APP_PASSWORD" ]; then
    echo "Use distinct bootstrap, migration, and application passwords." >&2
    exit 1
fi

export PGCONNECT_TIMEOUT=5
exec psql --no-psqlrc --quiet --set=ON_ERROR_STOP=1 --file=/usr/local/share/refind/bootstrap.sql
