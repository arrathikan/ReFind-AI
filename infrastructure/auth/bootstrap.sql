\set VERBOSITY terse
\getenv keycloak_password REFIND_KEYCLOAK_DB_PASSWORD
SET log_statement = 'none';
SET log_min_error_statement = 'panic';
SET password_encryption = 'scram-sha-256';
SET lock_timeout = '10s';
SELECT pg_advisory_lock(hashtext('refind_keycloak_bootstrap'));
BEGIN;
DO $auth$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'refind_app') THEN
        RAISE EXCEPTION 'Run the ReFind application database bootstrap first';
    END IF;
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'refind_keycloak') THEN
        CREATE ROLE refind_keycloak LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT;
    END IF;
    IF EXISTS (
        SELECT FROM pg_roles AS role WHERE rolname = 'refind_keycloak'
        AND (NOT rolcanlogin OR rolsuper OR rolcreatedb OR rolcreaterole
             OR rolreplication OR rolbypassrls OR rolinherit
             OR EXISTS (SELECT FROM pg_auth_members WHERE member = role.oid))
    ) THEN
        RAISE EXCEPTION 'Existing Keycloak runtime role has incompatible privileges';
    END IF;
    IF has_database_privilege('refind_keycloak', current_database(), 'CONNECT') THEN
        RAISE EXCEPTION 'The Keycloak role can connect to the application database';
    END IF;
END;
$auth$;
ALTER ROLE refind_keycloak PASSWORD :'keycloak_password';
COMMIT;

SELECT 'CREATE DATABASE refind_keycloak'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'refind_keycloak') \gexec
REVOKE ALL ON DATABASE refind_keycloak FROM PUBLIC, refind_app, refind_migrator, refind_keycloak;
GRANT CONNECT ON DATABASE refind_keycloak TO refind_keycloak;
\connect refind_keycloak
REVOKE ALL ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA IF NOT EXISTS keycloak AUTHORIZATION refind_keycloak;
DO $auth$
BEGIN
    IF EXISTS (
        SELECT FROM pg_namespace WHERE nspname = 'keycloak' AND nspowner <> 'refind_keycloak'::regrole
    ) THEN
        RAISE EXCEPTION 'The existing Keycloak schema has an unexpected owner';
    END IF;
END;
$auth$;
