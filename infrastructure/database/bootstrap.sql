\set VERBOSITY terse
\getenv migration_password REFIND_POSTGRES_MIGRATION_PASSWORD
\getenv app_password REFIND_POSTGRES_APP_PASSWORD

BEGIN;
SET LOCAL log_statement = 'none';
SET LOCAL log_min_error_statement = 'panic';
SET LOCAL password_encryption = 'scram-sha-256';
SET LOCAL search_path = pg_catalog;
SET LOCAL lock_timeout = '10s';

-- Serialize re-runs and keep account, extension, and schema changes atomic.
DO $bootstrap$
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('refind_database_bootstrap'));

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'refind_migrator') THEN
        CREATE ROLE refind_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'refind_app') THEN
        CREATE ROLE refind_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT;
    END IF;
    IF EXISTS (
        SELECT 1 FROM pg_roles AS role
        WHERE role.rolname IN ('refind_app', 'refind_migrator')
          AND (NOT role.rolcanlogin OR role.rolsuper OR role.rolcreatedb OR role.rolcreaterole
               OR role.rolreplication OR role.rolbypassrls
               OR EXISTS (SELECT 1 FROM pg_auth_members WHERE member = role.oid))
    ) THEN
        RAISE EXCEPTION 'Existing ReFind roles have incompatible attributes or memberships';
    END IF;
END;
$bootstrap$;

ALTER ROLE refind_migrator PASSWORD :'migration_password';
ALTER ROLE refind_app PASSWORD :'app_password';

CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA public;
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;
CREATE SCHEMA IF NOT EXISTS refind AUTHORIZATION refind_migrator;
CREATE SCHEMA IF NOT EXISTS refind_meta AUTHORIZATION refind_migrator;

DO $bootstrap$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_database WHERE datname = current_database()
          AND datdba IN ('refind_app'::regrole, 'refind_migrator'::regrole)
    ) OR EXISTS (
        SELECT 1 FROM pg_namespace WHERE nspname = 'public'
          AND nspowner IN ('refind_app'::regrole, 'refind_migrator'::regrole)
    ) OR EXISTS (
        SELECT 1 FROM pg_extension WHERE extname IN ('postgis', 'vector')
          AND extowner IN ('refind_app'::regrole, 'refind_migrator'::regrole)
    ) THEN
        RAISE EXCEPTION 'Application and migration roles must not own the database, public schema, or extensions';
    END IF;
    IF EXISTS (
        SELECT 1 FROM pg_namespace
        WHERE nspname IN ('refind', 'refind_meta')
          AND nspowner <> 'refind_migrator'::regrole
    ) THEN
        RAISE EXCEPTION 'ReFind application and migration schemas must belong to refind_migrator';
    END IF;
    IF EXISTS (
        SELECT 1 FROM pg_extension
        WHERE extname IN ('postgis', 'vector') AND extnamespace <> 'public'::regnamespace
    ) THEN
        RAISE EXCEPTION 'Existing ReFind extensions must be installed in the public schema';
    END IF;
END;
$bootstrap$;

SELECT current_database() AS database_name \gset
REVOKE ALL ON DATABASE :"database_name" FROM PUBLIC, refind_app, refind_migrator;
GRANT CONNECT ON DATABASE :"database_name" TO refind_app, refind_migrator;
REVOKE CREATE ON SCHEMA public FROM PUBLIC, refind_app, refind_migrator;
GRANT USAGE ON SCHEMA public TO refind_app, refind_migrator;
REVOKE ALL ON SCHEMA refind, refind_meta FROM PUBLIC, refind_app;
GRANT USAGE ON SCHEMA refind TO refind_app;
ALTER ROLE refind_app IN DATABASE :"database_name" SET search_path = refind, public;
ALTER ROLE refind_migrator IN DATABASE :"database_name" SET search_path = public;
COMMIT;
