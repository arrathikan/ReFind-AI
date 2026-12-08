# Development roadmap

Step 1 establishes the repository layout, contributor workflow, configuration templates, and architecture. The remaining phases describe proposed implementation work. Load real user data only after the relevant privacy and security controls have been implemented and verified.

| Phase | Planned milestone |
| --- | --- |
| 1 · Foundation | Organize the monorepo and agree on shared architecture, privacy, and contribution practices. |
| 2 · Backend and identity | Initialize FastAPI and PostgreSQL. Establish schema migrations, OpenAPI, Keycloak, and object-level authorization before handling personal data. |
| 3 · Web and mobile foundations | Initialize the TypeScript workspace and shared packages, build the Next.js and Expo shells, and verify the same account works across clients. |
| 4 · Reporting and search | Implement lost and found reports, sanitized public views, private media intake, and location-aware search. |
| 5 · Processing and notifications | Add RabbitMQ jobs and synchronized notifications with opt-in Expo Push Service and Web Push delivery. |
| 6 · Matching and localization | Establish retrieval baselines, add visual and cross-modal embeddings, validate Tamil, Sinhala, and English support, and evaluate custom ranking and instance similarity models. |
| 7 · Messaging and recovery | Implement private conversations, claim review, audited human ownership approval, and recovery history. |
| 8 · Agents and evaluation | Add scoped MCP integrations, review-assisted LangGraph workflows, MLflow model evaluation, and redacted LangSmith traces. |
| 9 · Release readiness | Validate end-to-end, privacy, and security behavior. Roll out AWS environments and CI/CD, then publish official store listings using Expo EAS builds. |

[Requirements](requirements.md) · [Architecture](architecture.md)
