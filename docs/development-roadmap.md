# Development roadmap

Step 1 establishes the repository and its development workflow. Step 2 delivers the FastAPI process, status endpoints, and backend CI. The roadmap also records planned work. Load real user data only after the relevant privacy and security controls have been implemented and verified.

| Phase | Planned milestone |
| --- | --- |
| 1 · Foundation | Organize the monorepo and agree on shared architecture, privacy, and contribution practices. |
| 2 · Backend foundation | FastAPI, liveness and status endpoints, OpenAPI, and backend CI are implemented. PostgreSQL, schema migrations, Keycloak, and object-level authorization remain planned before handling personal data. |
| 3 · Frontend foundations | Plan independent website, mobile, and private admin deployments. Initialize TypeScript workspace tooling and the Next.js and Expo shells. Verify shared accounts for the website and mobile app and separate staff sign-in for the admin portal. |
| 4 · Reporting, search, and moderation | Implement lost and found reports, sanitized public views, private media intake, and location-aware search. Establish staff roles, report review and removal, and report eligibility for downstream workflows. |
| 5 · Processing and notifications | Add RabbitMQ jobs and synchronized notifications with opt-in Expo Push Service and Web Push delivery. |
| 6 · Matching and localization | Establish retrieval baselines, add visual and cross-modal embeddings, validate Tamil, Sinhala, and English support, and evaluate custom ranking and instance similarity models. |
| 7 · Messaging and recovery | Implement private conversations, claim review, audited human ownership approval, and recovery history. |
| 8 · Agents and evaluation | Add scoped MCP integrations, review-assisted LangGraph workflows, MLflow model evaluation, and redacted LangSmith traces. |
| 9 · Release readiness | Verify the public beta gate and complete end-to-end, privacy, and security testing. Roll out environments, then publish official app listings using Expo EAS builds. |

## Public beta gate

Before opening public beta, deploy the private portal and verify these essential administrative controls end to end.

- Controlled staff provisioning, dedicated Keycloak login, mandatory MFA, secure sessions, login rate limiting, and revocation.
- Server-side permissions and object-level checks on `/api/v1/admin/`, with only authorized `SUPER_ADMIN` accounts able to grant or revoke portal access.
- Report and claim review, authorized post removal and restoration, and exclusion of removed posts from public search, AI matching, notifications, and active recovery.
- User warning and suspension workflows, a verified authorized deletion process, and confirmation for destructive actions.
- Restricted audit logs, retention and deletion verification, and negative tests for public credentials, privilege escalation, and out-of-scope resources.

[Administrator portal security](privacy-and-security.md#administrator-portal-security)

[Requirements](requirements.md) · [Architecture](architecture.md)
