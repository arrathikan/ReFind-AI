# System architecture

**Status** · The FastAPI service foundation is implemented. The system context below describes the planned integrations.

## Implemented HTTP foundation

The FastAPI application factory accepts validated settings and builds the HTTP API. The lifespan initializes application logging. `GET /health` covers process liveness, and the default `GET /api/v1/status` route exposes the service name, version, and running status. Configurable Swagger UI, OpenAPI, and ReDoc describe the current routes.

Request middleware adds JSON logs, server-generated correlation IDs, security headers, and exact-origin CORS. Errors return safe JSON with a correlation ID, and production rejects debug mode. The health endpoint measures only HTTP process liveness. Dependency readiness, authentication, and rate limiting remain planned. [Backend setup](../backend/README.md)

## System context

```mermaid
flowchart LR
    Web["Next.js website"]
    Mobile["Expo apps for Android and iOS"]
    Auth["Keycloak / OpenID Connect"]
    API["Shared FastAPI API and WebSockets"]
    DB[("PostgreSQL with PostGIS and pgvector")]
    Redis[("Redis")]
    S3[("Private S3 media")]
    Queue["RabbitMQ"]
    Workers["AI workers for preprocessing, retrieval and ranking"]
    Agents["LangGraph workflows and scoped MCP tools"]
    Review["Authorized human reviewer"]
    Push["Expo Push Service and Web Push"]

    Web -->|HTTPS and WSS| API
    Mobile -->|HTTPS and WSS| API
    Web -->|OpenID Connect| Auth
    Mobile -->|OpenID Connect| Auth
    API -->|Identity metadata and signing keys| Auth
    API --> DB
    API --> Redis
    API --> S3
    API --> Queue
    Queue --> Workers
    Workers -->|Scoped access to processing inputs| S3
    Workers -->|Authorized match writes| API
    Workers -->|Candidate retrieval| DB
    Agents -->|Scoped operations and review requests| API
    Review -->|Ownership decision| API
    API --> Push
    Push --> Web
    Push --> Mobile
```

## Shared clients and identity

- **One account.** Register and sign in through the same Keycloak realm and identity store on both clients. Use separate registered OpenID Connect clients for web and mobile. The backend maps the verified issuer and subject to a single application account ID, so email changes preserve report ownership and a user can sign in on either platform.
- **Platform sessions.** Use OpenID Connect Authorization Code with PKCE. The Next.js server handles web sign-in and keeps tokens server-side with a secure, HttpOnly browser session cookie and CSRF protection. The Expo app uses the system browser and a registered redirect URI, authenticates as a public client, and keeps refresh credentials in OS-backed secure storage. Browser WebSocket connections use an authenticated session or short-lived connection ticket with origin validation.
- **One source of truth.** FastAPI authorizes reads and writes against canonical PostgreSQL records for reports, candidates, messages, notifications, claims, and recovery history. Both clients re-fetch authorized data on reconnect or when resuming. WebSocket events and opt-in push notifications signal updates. Clients fetch details through the API and reconcile by stable identifiers. Retried submissions use idempotency keys.
- **Authorization.** FastAPI validates access-token signature, issuer, audience, and expiration and checks resource ownership, conversation membership, or institution scope for each operation. Public search serves an explicitly allowed field projection.

## Shared TypeScript packages

| Package | Responsibility |
| --- | --- |
| `packages/api-client` | Typed FastAPI calls, pagination and error mapping. Web and native adapters provide authenticated transport. |
| `packages/types` | Transport types generated from FastAPI's OpenAPI contract. Distinct public and private response schemas avoid accidental disclosure. |
| `packages/validation` | Runtime schemas and pure form rules for both clients. Stable error codes support English, Tamil, and Sinhala localization. |

FastAPI owns the API contract and enforces server-side validation. The packages will avoid platform-specific APIs. Keep contracts backward-compatible with supported mobile releases and regenerate and review client types when the contract changes. Step 1 reserves package paths, with workspace tooling selected during implementation.

## Planned stack

| Area | Technology and responsibility |
| --- | --- |
| Web | Next.js, React, TypeScript, Tailwind CSS, and shadcn/ui for the public site and signed-in portal |
| Mobile | React Native, Expo, Expo Router, and NativeWind for Android and iOS |
| API and messaging | Python, FastAPI, and FastAPI WebSockets for the shared API and authorized real-time events |
| Identity | Keycloak and OpenID Connect |
| Persistence and caching | PostgreSQL, PostGIS, pgvector, and Redis |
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

[Requirements](requirements.md) · [Privacy and security](privacy-and-security.md) · [Data strategy](data-strategy.md)
