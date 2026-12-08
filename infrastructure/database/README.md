# PostgreSQL infrastructure

The Docker image uses the official PostgreSQL 17.12 Bookworm image pinned to a multi-platform digest. It installs pinned PostgreSQL Global Development Group packages for PostGIS 3.7.0 and pgvector 0.8.7. The build selects the native ARM64 or AMD64 image. The database is shared by FastAPI, and each frontend accesses it through the API.

## Prerequisites and startup

Use Docker Desktop on macOS or Docker Engine with the Docker Compose plugin on Linux. Start the Docker daemon before running Compose. Install uv for backend setup and migrations.

From the repository root, create the local Compose environment file.

```bash
cd infrastructure/database
test -e .env || cp .env.example .env
```

Fill all three password fields with independently generated local values, for example by running `openssl rand -hex 24` once per role. Keep `.env` local. From the same directory, validate the configuration, start PostgreSQL, and apply the controlled bootstrap.

```bash
docker compose --profile tools config --quiet
docker compose up --build --wait postgres
docker compose run --rm bootstrap
```

| Setting | Local default |
| --- | --- |
| Compose service and container | `postgres` and `refind-postgres` |
| Database | `refind_ai` |
| Database from the host | `127.0.0.1:5434` |
| Database from a future backend container on the same network | `postgres:5432` |
| Persistent volume | `refind_postgres_data` |

Set the application password in `backend/.env` and use the migration password only for Alembic. `docker compose stop postgres` stops PostgreSQL. `docker compose down` removes the project's containers and network and retains the volume. Use the same volume on the next startup to reopen existing data. [Backend settings and migrations](../../backend/README.md#database-settings)

## Roles and existing databases

| Role | Scope |
| --- | --- |
| `refind_bootstrap` | Local database owner and bootstrap administrator. Installs extensions, manages the two database accounts, and sets database and schema grants. |
| `refind_migrator` | Owns the `refind` application schema and the `refind_meta` schema for Alembic history. Runs migrations and gives the runtime role only the table privileges each feature requires. |
| `refind_app` | Connects to the application database and uses the application and extension schemas. Has no superuser, database or role creation, schema creation, or migration-history privileges. |

The bootstrap runs against the running database in a transaction. Re-running it refreshes the two restricted role passwords and grants and keeps existing schemas, extensions, and application rows. An existing volume retains its original bootstrap credentials. Use the actual bootstrap user and password for that database. Use `REFIND_POSTGRES_BOOTSTRAP_USER` to set a different existing bootstrap user where needed.

Before adopting an existing database, verify the target is the dedicated ReFind AI database, verify the existing host authentication rules require SCRAM, review explicit grants for accounts that still need access, and back it up. Bootstrap restricts the default PUBLIC access on the target database and ReFind schemas and checks that existing role privileges, schema ownership, and extension placement are compatible. It uses the installed extension versions if the database already has them in `public`. Extension upgrades are separate maintenance operations.

## Inspect PostgreSQL

From this directory, open a local administrative terminal.

```bash
docker compose exec postgres sh -c '
  export PGPASSWORD="$POSTGRES_PASSWORD"
  exec psql -X -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"
'
```

```sql
SHOW server_version;
SELECT extname, extversion FROM pg_extension WHERE extname IN ('postgis', 'vector');
SELECT rolname, rolsuper FROM pg_roles
  WHERE rolname IN ('refind_bootstrap', 'refind_migrator', 'refind_app');
SELECT version_num FROM refind_meta.alembic_version;
```

The final query is available after applying migrations. The container health check verifies PostgreSQL is accepting connections. FastAPI `/ready` separately verifies connectivity as the application role.

## Backup and restore

Store dumps in a restricted directory and apply the applicable data retention policy. From this directory, create a custom-format logical backup.

```bash
umask 077
mkdir -p artifacts
docker compose exec -T postgres sh -c '
  export PGPASSWORD="$POSTGRES_PASSWORD"
  exec pg_dump -Fc -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"
' > artifacts/refind_ai.dump
```

Restore to a **new, empty** recovery database on an isolated, compatible PostgreSQL server with the same extension packages and required roles available. The example uses a disposable local PostgreSQL instance whose existing ReFind roles can be reused. Run the restore with the bootstrap administrator account and verify the restored schemas, revision, and row counts before any cutover.

```bash
docker compose exec -T postgres sh -c '
  export PGPASSWORD="$POSTGRES_PASSWORD"
  exec createdb -h 127.0.0.1 -U "$POSTGRES_USER" refind_restore_check
'
docker compose exec -T postgres sh -c '
  export PGPASSWORD="$POSTGRES_PASSWORD"
  exec pg_restore --single-transaction --exit-on-error \
    -h 127.0.0.1 -U "$POSTGRES_USER" -d refind_restore_check
' < artifacts/refind_ai.dump
REFIND_POSTGRES_DATABASE=refind_restore_check docker compose run --rm --no-deps bootstrap
```

A database dump and its restore rehearsal do not cover cluster-level authentication configuration or external storage. Manage those separately. Production needs a backup schedule, retention controls, and regular restore exercises.

## Local and production security

The local port binds to loopback, the server uses SCRAM authentication, and the database data persists in a Docker volume. Local Compose uses unencrypted loopback or private Docker-network traffic. A future production environment needs private network access, TLS with hostname verification, separately managed secrets, encrypted storage and backups, and a dedicated migration job. The local volume does not configure encryption at rest.

The future private administrator portal will call the reserved `/api/v1/admin/` namespace. FastAPI will enforce administrative roles and permissions, execute authorized changes through the runtime database role, and record restricted audit events. Portal operators will use the API for moderation and authorized deletion.

## Isolated integration tests

With Docker running and backend dependencies synced, run `scripts/test-database.sh` from the repository root. It generates unique credentials, a dedicated `refind_ai_test` database, a disposable volume, and a random loopback port. It validates Compose, tests both extensions and the migration lifecycle, confirms readiness during an outage, and verifies a test row survives restart and repeat bootstrap. It removes only the test stack and its volume.
