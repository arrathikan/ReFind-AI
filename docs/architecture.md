# System architecture

**Status** · The public website, Expo mobile app, FastAPI service, local PostgreSQL foundations, and public Keycloak authentication are implemented. The system context below also shows planned administrative and product integrations.

## Public website foundation

The Next.js App Router in `web/` serves the public homepage, information pages, release availability, and development placeholders. Contact checks the existing liveness, readiness, and status routes from the Next.js server using a validated origin and bounded requests. Visitors can browse public pages during an outage. PostgreSQL is accessed only through FastAPI. Authenticated users can view their profile. Shared reporting data remains planned. [Public website setup](../web/README.md)

## Mobile application foundation

The Expo Router app in `mobile/` provides Home, Search, Notifications, and Profile tabs, with onboarding and dedicated report, match, messaging, settings, and information screens. It checks the same FastAPI liveness, readiness, and status contracts as the website. Mobile requests use the Expo native transport with URL validation and timeouts. The existing shared TypeScript packages contain design documentation, so each app adapts the same FastAPI response shapes for its own runtime. Settings handles outages and supports retry.

The app stores an onboarding preference and uses Expo SecureStore for refresh credentials from Keycloak. Push delivery through Expo Push Service, FCM, and APNs remains planned. [Mobile setup](../mobile/README.md)

## Implemented HTTP foundation

The FastAPI application factory accepts validated settings and builds the HTTP API. The lifespan initializes application logging. `GET /health` covers process liveness, and the default `GET /api/v1/status` route exposes the service name, version, and running status. Configurable Swagger UI, OpenAPI, and ReDoc describe the current routes.

Request middleware adds JSON logs, server-generated correlation IDs, security headers, and exact-origin CORS. Errors return safe JSON with a correlation ID, and production rejects debug mode. The health endpoint measures only HTTP process liveness. `GET /ready` separately checks PostgreSQL connectivity and returns HTTP 503 when the database is unavailable. Profile endpoints enforce verified Keycloak access tokens. Additional API rate limiting remains planned. [Backend setup](../backend/README.md)

## PostgreSQL foundation

Docker Compose runs PostgreSQL 17 on a persistent named volume with PostGIS and pgvector. The host connects through loopback. A privileged bootstrap role installs extensions and prepares the schemas, a restricted migration role owns and manages those schemas through Alembic, and FastAPI uses the separate runtime role. The API creates one asynchronous SQLAlchemy and Psycopg pool per process, checks out sessions per request, and closes them after use. Product changes use explicit transactions and parameterized statements. The initial migration verifies the extensions and initializes migration history. [Database operations](../infrastructure/database/README.md)

### Planned business tables

| Area | Planned tables |
| --- | --- |
| Organizations | `institutions` |
| Reports and matching | `reports`, `report_media`, `report_embeddings`, `matches`, `feedback` |
| Messaging and delivery | `conversations`, `messages`, `notifications`, `device_tokens` |
| Ownership and recovery | `ownership_claims`, `recovery_records` |
| Moderation and auditing | `content_reports`, `moderation_actions`, `audit_logs` |

Introduce each business table through a dedicated migration with grants tailored to the feature. Map a verified Keycloak issuer and subject to the application user ID. Keycloak will remain authoritative for application roles `USER`, `INSTITUTION`, `MODERATOR`, `ADMIN`, and `SUPER_ADMIN`. Institution membership and resource scope are enforced by FastAPI. Administrative use of these tables goes through the private API namespace and audited transactions. [Administrative identity and API](#administrative-identity-and-api)

## System context

The diagram shows the planned architecture. Three independently deployed frontends call one FastAPI service. The backend enforces each API boundary and uses one PostgreSQL database for canonical application data. The frontends access data through the API.

```mermaid
flowchart LR
    subgraph Clients["Independent frontend applications"]
        Web["web/ · Next.js public website"]
        Mobile["mobile/ · Expo for Android and iOS"]
        Admin["admin/ · Next.js private staff portal"]
    end

    subgraph Identity["Keycloak"]
        PublicAuth["Separate web and mobile OIDC clients"]
        AdminAuth["Dedicated admin OIDC client with MFA"]
    end

    subgraph Backend["Shared FastAPI backend"]
        PublicAPI["User and institution API"]
        AdminAPI["/api/v1/admin/ · Permission and resource checks"]
    end

    DB[("Shared PostgreSQL · PostGIS and pgvector")]
    Redis[("Redis")]
    S3[("Private S3 media")]
    Queue["RabbitMQ"]
    Workers["AI preprocessing and matching"]
    Agents["LangGraph workflows and scoped MCP tools"]
    Push["Expo Push Service and Web Push"]

    Web -->|User sign-in| PublicAuth
    Mobile -->|User sign-in| PublicAuth
    Admin -->|Staff sign-in| AdminAuth
    Web -->|HTTPS and WSS| PublicAPI
    Mobile -->|HTTPS and WSS| PublicAPI
    Admin -->|HTTPS with admin access token| AdminAPI
    PublicAPI -->|Verify public access tokens| PublicAuth
    AdminAPI -->|Verify admin token and MFA assurance| AdminAuth
    PublicAPI --> DB
    AdminAPI -->|Moderation and audit records| DB
    PublicAPI --> Redis
    PublicAPI --> S3
    PublicAPI --> Queue
    AdminAPI -->|Report eligibility changes| Queue
    Queue --> Workers
    Workers -->|Scoped processing inputs| S3
    Workers -->|Candidate retrieval| DB
    Workers -->|Authorized match writes| PublicAPI
    Agents -->|Scoped operations and review requests| PublicAPI
    PublicAPI --> Push
    Push --> Web
    Push --> Mobile
```

## Shared clients and identity

- **One account.** Register and sign in through the same Keycloak realm and identity store on the web and mobile clients. Use separate registered OpenID Connect clients for web and mobile. The backend maps the verified issuer and subject to a single application account ID, so email changes preserve report ownership and a user can sign in on either platform.
- **Platform sessions.** Use OpenID Connect Authorization Code with PKCE. The Next.js server handles web sign-in and keeps tokens server-side with a secure, HttpOnly browser session cookie and CSRF protection. The Expo app uses the system browser and a registered redirect URI, authenticates as a public client, and keeps refresh credentials in OS-backed secure storage. Browser WebSocket connections use an authenticated session or short-lived connection ticket with origin validation.
- **One source of truth.** FastAPI authorizes reads and writes against canonical PostgreSQL records for reports, candidates, messages, notifications, claims, and recovery history. The website and mobile app re-fetch authorized data on reconnect or when resuming. WebSocket events and opt-in push notifications signal updates. Clients fetch details through the API and reconcile by stable identifiers. Retried submissions use idempotency keys.
- **Authorization.** FastAPI validates access-token signature, issuer, audience, and expiration and checks resource ownership, conversation membership, or institution scope for each operation. Public search serves an explicitly allowed field projection.

## Administrative identity and API

Keycloak will provide a dedicated confidential OpenID Connect client for the portal, separate from the website and mobile clients. Use Authorization Code with PKCE and an administrator login flow that requires MFA. Map the required authentication assurance into a verified token claim. Staff identities are individually provisioned through an approved process. The public registration flow grants ordinary user access only. [Keycloak Server Administration Guide](https://www.keycloak.org/docs/latest/server_admin/)

| Role | Planned access |
| --- | --- |
| `USER` | Use the website and mobile app for their own reports, messages, claims, and privacy settings. |
| `INSTITUTION` | Handle reports and recovery within assigned institutions through the institution dashboard. |
| `MODERATOR` | Use the private portal for assigned content, claim, and abuse review and permitted moderation actions. |
| `ADMIN` | Use the private portal for explicitly granted platform operations, such as user and institution management, statistics, and audit review. |
| `SUPER_ADMIN` | Represents the platform owner. Only authorized accounts with this role may grant or revoke portal privileges. Provision owner accounts through the controlled process. |

Treat roles as permission bundles and apply object-level restrictions on every relevant request. An authorized owner grant is required for portal privileges, including `MODERATOR` and `ADMIN`. Public registration, profile changes, and institution membership cannot assign those roles. Role changes are audited and revoke affected portal sessions or otherwise invalidate stale access.

Reserve `/api/v1/admin/` for administrative endpoints. The shared FastAPI service will validate token signature, issuer, expiry, administrative audience, originating client, and required MFA assurance. It will then enforce the action permission and target resource scope. Missing or invalid administrative authentication returns HTTP 401. A valid administrative session without the required permission or object access returns HTTP 403. Frontend checks help navigation and the backend makes the access decision.

| Administrative API area | Planned operations |
| --- | --- |
| Users | View authorized user information, warn, suspend, ban, and request authorized permanent deletion. |
| Reports | Review flagged content and remove or restore eligible lost and found posts. |
| Ownership and fraud | Review suspicious claims and fraud signals while protecting evidence and recording human decisions. |
| Institutions | Manage institution records and authorized assignments. |
| Statistics and matching | View platform statistics and monitor AI matching performance. |
| Permissions and audit | Manage portal privileges through authorized `SUPER_ADMIN` accounts and review restricted audit events. |

Destructive or high-risk actions require explicit permission and confirmation tied to the actor, target, and action. Require recent MFA for high-risk changes such as permanent deletion and privileged role grants or revocations. Record the request and outcome in the audit trail. [Administrator portal security](privacy-and-security.md#administrator-portal-security)

## Shared TypeScript packages

| Package | Responsibility |
| --- | --- |
| `packages/api-client` | Typed FastAPI calls, pagination and error mapping. Web and native adapters provide authenticated transport. |
| `packages/types` | Transport types generated from FastAPI's OpenAPI contract. Distinct public and private response schemas avoid accidental disclosure. |
| `packages/validation` | Runtime schemas and pure form rules for web and mobile. Stable error codes support English, Tamil, and Sinhala localization. |

FastAPI owns the API contract and enforces server-side validation. The packages will avoid platform-specific APIs. Keep contracts backward-compatible with supported mobile releases and regenerate and review client types when the contract changes. The repository reserves package paths, with workspace tooling selected during implementation. Keep administrative routes, API bindings, and permissions out of public website and mobile bundles. The admin app may reuse platform-neutral code that contains no privileged functionality.

## Technology stack

| Area | Technology and responsibility |
| --- | --- |
| Web | Next.js, React, TypeScript, Tailwind CSS, and shadcn/ui for the public site and signed-in user area |
| Mobile | React Native, Expo, Expo Router, and NativeWind for Android and iOS |
| Private admin portal | Separate Next.js, React, TypeScript, Tailwind CSS, and shadcn/ui deployment with an independent origin and configuration |
| API and messaging | Python, FastAPI, and FastAPI WebSockets for the shared API and authorized real-time events |
| Identity | Keycloak and OpenID Connect |
| Persistence | Local Docker Compose runs shared PostgreSQL 17 with PostGIS and pgvector. FastAPI uses SQLAlchemy and Psycopg, and Alembic tracks schema revisions. |
| Caching | Redis |
| Background jobs and storage | RabbitMQ and private AWS S3 |
| Media processing | YOLO and OpenCV for image and frame processing, Whisper for speech recognition |
| Embeddings | CLIP or SigLIP for image-text retrieval, DINOv2 for visual similarity |
| Custom models | PyTorch Siamese neural network for instance comparison, XGBoost for candidate ranking, SHAP for ranking analysis |
| Agentic AI and tools | LangGraph and Model Context Protocol (MCP) |
| Notifications | Expo Push Service for native apps, Web Push and Service Workers for browsers |
| MLOps and AgentOps | MLflow for model and experiment lineage, LangSmith for redacted workflow tracing |
| Infrastructure and delivery | Docker, AWS, GitHub Actions, and Expo EAS |

## Report and recovery flow

1. The client submits a lost or found report. The API persists it and authorizes time-limited upload access for private media. Intake validates the file and creates a sanitized derivative before matching or display.
2. The backend queues eligible processing work after saving the report. Workers extract item features from text, images, audio transcripts, or video frames. Jobs retry with bounded attempts and deduplicate results by report revision and model version.
3. PostGIS and date filters narrow candidates. pgvector retrieves similar embeddings and ranking combines visual, text, time, and location features. The backend records potential matches and sends minimal notifications to eligible recipients.
4. Claimants submit private evidence. An authorized human reviews the evidence and records an approval or rejection. The backend enforces the approval requirement before recording a verified recovery. Agents and models can assist the review.

Moderation changes report eligibility in the canonical database. Public search, matching, notification delivery, and active recovery must exclude removed reports. Workers check eligibility before processing and again before publishing matches or sending queued notifications. Invalidate affected caches and derived search projections. Restoration requires authorization and a fresh eligibility check. [Moderation and deletion policy](privacy-and-security.md#moderation-and-deletion)

[Requirements](requirements.md) · [Privacy and security](privacy-and-security.md) · [Data strategy](data-strategy.md)

## Shared identity

The `refind-ai` Keycloak realm authenticates public users through the `refind-web` confidential client and `refind-mobile` public client. Both use authorization code with PKCE. FastAPI validates the `refind-api` access-token audience, issuer, signature, verified email, token type and authorized client. The issuer and subject pair identify the application user. Keycloak supplies the initial display name. The profile API allows display-name changes and denies accounts marked inactive. Keycloak and application storage use separate PostgreSQL databases and runtime roles. [Authentication architecture and startup](../infrastructure/auth/README.md)
