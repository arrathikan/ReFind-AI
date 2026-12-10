# Development roadmap

Step 1 establishes the repository and its development workflow. Step 2 delivers the FastAPI process, status endpoints, and backend CI. Step 3 implements local PostgreSQL infrastructure, migrations, and database readiness. Step 4 implements the public website foundation. Step 5 implements the Expo mobile foundation. Step 6 adds shared authentication and profile access. Later milestones are planned. Load real user data only after the relevant privacy and security controls have been implemented and verified.

| Phase | Planned milestone |
| --- | --- |
| 1 · Foundation | Organize the monorepo and agree on shared architecture, privacy, and contribution practices. |
| 2 · Backend foundation | Implemented FastAPI, liveness and status endpoints, OpenAPI, and backend CI. |
| 3 · Database infrastructure | Implemented local PostgreSQL 17, PostGIS, pgvector, restricted database roles, asynchronous sessions, Alembic, and database readiness. Business tables and access policies are added through later milestones. |
| 4 · Public website foundation | Implemented the public Next.js shell, information pages, development placeholders, FastAPI service checks, and Web CI. Shared accounts are delivered in Step 6. |
| 5 · Mobile foundation | Implemented Android and iOS Expo navigation, onboarding, service checks, and development placeholders. Device-native verification and account and product workflows remain separate milestones. |
| 6 · Shared authentication | Implemented the Keycloak realm, public web and mobile OIDC clients, email verification and recovery, and the protected user profile API. |
| 7 · Administrator authorization | Plan privileged role and permission enforcement, administrator MFA, provisioning, and audit logging. |
| 8 · Private administrator portal | Plan a separately deployed staff interface. |
| 9 · Reporting, search, and moderation | Plan reports, sanitized public views, private media intake, location-aware search, and moderation workflows. |
| 10 · Processing and notifications | Add RabbitMQ jobs and synchronized notifications with opt-in Expo Push Service and Web Push delivery. |
| 11 · Matching and localization | Establish retrieval baselines, add visual and cross-modal embeddings, validate Tamil, Sinhala, and English support, and evaluate custom ranking and instance similarity models. |
| 12 · Messaging and recovery | Implement private conversations, claim review, audited human ownership approval, and recovery history. |
| 13 · Agents and evaluation | Add scoped MCP integrations, review-assisted LangGraph workflows, MLflow model evaluation, and redacted LangSmith traces. |
| 14 · Release readiness | Verify the public beta gate and complete end-to-end, privacy, and security testing. Roll out environments, then publish official app listings using Expo EAS builds. |

## Public beta gate

Before opening public beta, deploy the private portal and verify these essential administrative controls end to end.

- Controlled staff provisioning, dedicated Keycloak login, mandatory MFA, secure sessions, login rate limiting, and revocation.
- Server-side permissions and object-level checks on `/api/v1/admin/`, with only authorized `SUPER_ADMIN` accounts able to grant or revoke portal access.
- Report and claim review, authorized post removal and restoration, and exclusion of removed posts from public search, AI matching, notifications, and active recovery.
- User warning and suspension workflows, a verified authorized deletion process, and confirmation for destructive actions.
- Restricted audit logs, retention and deletion verification, and negative tests for public credentials, privilege escalation, and out-of-scope resources.

[Administrator portal security](privacy-and-security.md#administrator-portal-security)

[Requirements](requirements.md) · [Architecture](architecture.md)
