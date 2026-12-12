# Local authentication infrastructure

Keycloak 26.8.2 and Mailpit 1.34.1 share a local Docker network. The digest-pinned images have Linux AMD64 and ARM64 manifests. Keycloak uses the existing PostgreSQL server through the database Compose network. It owns only the dedicated `keycloak` schema in `refind_keycloak`. Its runtime role cannot connect to the application database.

## Start locally

From the repository root, start the [existing database stack](../database/README.md). For an existing database, keep its current credentials and volume.

```bash
cd infrastructure/database
docker compose up --build --wait postgres
docker compose run --rm bootstrap
cd ../auth
test -e .env || cp .env.example .env
```

Set independent values for `REFIND_KEYCLOAK_DB_PASSWORD`, `REFIND_KEYCLOAK_BOOTSTRAP_PASSWORD`, and `REFIND_WEB_CLIENT_SECRET` in the ignored file. Generate each value with `openssl rand -hex 32`. The Keycloak bootstrap login is for the identity infrastructure operator. It grants no ReFind AI application role.

```bash
docker compose --env-file ../database/.env --env-file .env run --rm auth-bootstrap
docker compose --env-file ../database/.env --env-file .env up --wait --wait-timeout 260
```

Use the realm issuer `http://localhost:8080/realms/refind-ai`, the loopback administrative address `http://localhost:8082/admin/`, and the Mailpit inbox at `http://localhost:8025`. The bootstrap requires the application database to have completed its own bootstrap first. A custom database project can supply its actual Compose network name in `REFIND_DATABASE_NETWORK`. Startup imports the realm only if it is missing. Review and apply changes to an existing realm separately.

Set `OIDC_ISSUER` to the realm URL and `OIDC_ALLOW_DEV_HTTP=true` in the local backend environment. Apply the Alembic migrations using the migration role. Copy the web client secret into `web/.env.local`, set `REFIND_WEB_ORIGIN=http://localhost:3000`, `REFIND_OIDC_ISSUER` to the same realm URL, and `REFIND_AUTH_ALLOW_DEV_HTTP=true`. Generate a separate `REFIND_WEB_SESSION_KEY` with `openssl rand -hex 32`. Start the backend and public website from their own directories. [Backend setup](../../backend/README.md) · [Web setup](../../web/README.md)

## Realm and sign-in

The `refind-ai` realm registers accounts with a username, email and password. Keycloak asks users to confirm their password on the same form and signs them in immediately after registration. Sign-in accepts a username or email. New accounts inherit the ordinary `USER` role. The realm enforces unique usernames and email addresses, a 12-character minimum password, password history, temporary brute-force lockouts, five-minute access tokens, a 30-minute idle timeout, an eight-hour maximum session and single-use rotating refresh tokens.

| Client | Type | Redirect |
| --- | --- | --- |
| `refind-web` | Confidential | Exact web origin plus `/auth/callback` |
| `refind-mobile` | Public native client | `refindai://auth/callback` |
| `refind-api` | API audience | No interactive flow |

The two interactive clients use authorization code with S256 PKCE. Both include the API audience on access tokens only. The web client registers its exact origin; the native client has no browser origin grants. Standard logout returns to the website profile or the app’s exact callback. Implicit, password, service-account, device, and CIBA grants are disabled. Step 7 will introduce privileged application role policies. The planned role names are `INSTITUTION`, `MODERATOR`, `ADMIN`, and `SUPER_ADMIN`.

Create an account with a disposable address such as `tester@example.test` from the website. Signup completes without email verification. To test password recovery, use Keycloak’s **Forgot Password** flow and open the reset link in Mailpit. Accounts left without a password by the earlier registration flow can also set one this way. For production use authenticated SMTP with encrypted transport and a configured sender domain. [Keycloak server guide](https://www.keycloak.org/docs/26.8.1/server_admin/) · [Mailpit](https://mailpit.axllent.org/docs/)

### Apply registration settings to an existing realm

Update FastAPI before switching the realm settings. From the realm import, apply the `kc.user.profile.config` object in **Realm settings → User profile** and create the `Account username` protocol mapper in **Client scopes → refind-profile → Mappers**. In **Realm settings → Login**, turn off **Email as username** and **Verify email**, and keep **Login with email** enabled. Keep the built-in **Verify Email** required action off by default. Clear that action from any public signup that was interrupted by the old verification screen. Existing usernames, credentials and profile IDs stay in place. [Realm configuration](refind-ai-realm.json)

## Native development and production boundary

Expo Go supports guest browsing. Sign-in requires a development or standalone build with the `refindai` scheme. For emulator and device tests, the advertised issuer must be reachable from the development computer and the device. Set the same exact issuer in Keycloak, FastAPI, Next.js, and the Expo build. Use the computer’s LAN IP for the advertised origin only on a trusted development network, and bind the gateway to that exact IP with `REFIND_AUTH_BIND_ADDRESS`. Keep the admin port and Mailpit on loopback. The public gateway exposes the `refind-ai` realm and static theme resources, and returns 404 for administrative routes.

The development stack uses HTTP, Mailpit, and `start-dev`. Production requires HTTPS with normal certificate validation, production Keycloak startup, restricted administrative networking, protected secrets, trusted SMTP, and reviewed signing-key rotation and session settings. Native releases must use HTTPS. Use a trusted TLS endpoint for physical locally signed builds where platform transport policy disallows HTTP. [Native testing](../../mobile/README.md)

With the web dependencies and browser installed, build the website and run `bash scripts/test-auth.sh` from the repository root. It creates temporary Docker resources and disposable identities, verifies registration and password recovery with real Keycloak and Mailpit, and cleans up the isolated database. The mobile OIDC client is exercised from Chromium by that test. Native behavior requires a development build on an actual device or simulator.
