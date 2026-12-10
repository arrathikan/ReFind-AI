# ReFind AI public website

The web module provides the public lost-and-found website. It introduces the project, explains the planned recovery process, and shows app availability and privacy principles. It uses the shared FastAPI backend for service checks. English is available in this foundation. Tamil and Sinhala remain planned. [Architecture](../docs/architecture.md) · [Website requirements](../docs/requirements.md#website-pages)

## Stack

| Area | Version verified at initialization |
| --- | --- |
| Runtime | Node.js 26.14.0 LTS and npm 11.21.3 |
| Framework | Next.js 16.5.1 App Router and React 19.3.1 |
| Language and lint | TypeScript 6.0.3 in strict mode, ESLint 10.16.0, Next.js ESLint plugin 16.5.1 |
| UI | Tailwind CSS 4.3.5, source-owned shadcn/ui Button with Radix Slot 1.5.3, Lucide React 1.89.0, Manrope Variable 5.3.2 |
| Motion and validation | Motion 15.0.2 and Zod 4.6.7 |
| Tests | Vitest 5.1.2, React Testing Library 16.3.3, Playwright 1.65.2, and axe-core Playwright 4.14.1 |

The exact dependency versions are in [package-lock.json](package-lock.json). The brand mark is original and the hero image was generated for this project. Manrope is distributed under the SIL Open Font License via Fontsource. The adapted shadcn/ui Button source uses the MIT license. [shadcn/ui](https://github.com/shadcn-ui/ui) · [Manrope](https://fontsource.org/fonts/manrope)

## Local startup

Use Node.js 26 LTS, as recorded in `.nvmrc`. From the repository root:

```bash
cd web
npm ci
test -e .env.local || cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. For a production-style local run, use `npm run build` followed by `npm run start`.

## Backend connectivity

| Variable | Default | Behavior |
| --- | --- | --- |
| `REFIND_API_URL` | `http://127.0.0.1:8000` | Server-only upstream origin. Use HTTPS outside loopback. The origin cannot include credentials, paths, query parameters, or fragments. |
| `REFIND_API_TIMEOUT_MS` | `1500` | Per-request deadline in milliseconds, from 100 to 10000. |

Contact checks `GET /health`, `GET /ready`, and `GET /api/v1/status` from the Next.js server. The client validates the response schemas, rejects redirects, and displays a generic availability message. Configuration and network errors are handled without sending upstream exception details or configuration to the browser. The homepage and other informational pages are served independently.

Run the existing FastAPI service on port 8000 for live checks. For full readiness, start PostgreSQL from `infrastructure/database/` with `docker compose up --build --wait postgres`, run `docker compose run --rm bootstrap`, and configure the backend runtime password and Alembic migration URL as documented in the existing runbooks. [Database runbook](../infrastructure/database/README.md#prerequisites-and-startup) · [FastAPI setup](../backend/README.md#database-settings)

## Routes

| Routes | Behavior |
| --- | --- |
| `/`, `/about`, `/how-it-works` | Project overview, mission, planned features, and the recovery workflow |
| `/download` | Coming Soon availability for Google Play and the App Store |
| `/report/lost`, `/report/found`, `/search` | Development placeholders with no submission or search forms |
| `/contact` | Support availability and generic service checks |
| `/privacy` | Planned privacy principles and production policy status |

Reporting, search, matching, messaging, notifications, store listings, and the private portal are future work. Keycloak hosts registration and credential forms. The public site has no analytics, tracking, or direct database access.

The homepage reporting cards follow the browser’s light or dark preference. Each card links to its existing development placeholder and reflows to a single column when space is limited.

## Tests

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm exec -- playwright install --no-shell chromium
npm run test:e2e
npm audit
```

Tests run without a database. Browser tests launch the production build with an unavailable upstream and verify public navigation, keyboard behavior, responsive layouts, and accessibility checks. Set `REFIND_SCREENSHOT_DIR` to save desktop, tablet, and mobile reporting screenshots in light and dark modes during the browser suite. [Web CI](../.github/workflows/web.yml)

## Account sign-in

Configure the confidential client using [the authentication runbook](../infrastructure/auth/README.md). The website hosts the profile page at `/profile` and starts Keycloak sessions through `/auth/sign-in` and `/auth/register`. Keycloak sends authorization codes to `/auth/callback`. The Next.js server checks state, nonce and PKCE through openid-client. It manages the session using an encrypted, authenticated, HttpOnly cookie and sends bearer access tokens to FastAPI from the server. HTTPS uses Secure cookies. Refresh and sign-out accept only same-origin POST requests. Public pages remain available if Keycloak is down.

Run `bash scripts/test-auth.sh` from the repository root after building the site to test with real Keycloak, Mailpit and PostgreSQL. Keep the client secret and separate session key in the ignored environment file or a production secret manager.
