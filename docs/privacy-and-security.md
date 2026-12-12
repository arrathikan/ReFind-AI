# Privacy and security requirements

## Implemented database controls

Local PostgreSQL uses a loopback port, SCRAM authentication, and separate bootstrap, migration, and runtime credentials. FastAPI receives runtime credentials through ignored environment configuration and the application role cannot administer the database or read Alembic history. Request sessions are scoped and cleaned up. Use parameterized SQL and explicit transactions for data changes. SQLAlchemy hides SQL parameter values and the readiness response contains only a status. Application logs must exclude database credentials and personal data.

The local named volume retains data after a container restart. The database runbook documents restricted logical backups and restore rehearsals. Production private network controls, TLS certificates, encrypted storage and backups, and managed secrets remain deployment requirements. The backend requires verified TLS when configured for production. [Database operations](../infrastructure/database/README.md)

## Planned product controls

Validate the following controls before accepting real user data.

| Area | Requirement |
| --- | --- |
| Data minimization | Collect only the fields needed to match and recover items. Make optional media and precise location collection purpose-specific. Keep sensitive information out of log, analytics, and notification payloads. |
| Secure authentication | Use Keycloak and OpenID Connect with Authorization Code and PKCE. Protect browser and native sessions, restrict redirect URIs, validate API access tokens, and require stronger authentication for privileged staff. |
| Object-level authorization | Enforce resource ownership, conversation membership, and institution scope on API, WebSocket, and signed-media access. Default to denying access when policies are missing or ambiguous. |
| Public and private information | Publish only explicitly allowed fields, such as sanitized item descriptions, approved thumbnails, and approximate area. Store contact details, exact locations, report originals, and ownership evidence under restricted access. |
| Encrypted communication | Require TLS for API, WebSockets, and service traffic across trust boundaries. Encrypt databases, private media, and backups at rest with restricted key access. |
| Private media storage | Block public bucket access and use short-lived, narrowly scoped upload and download URLs. Check authorization before issuing media URLs. Validate content and size, quarantine uploads during inspection, and audit restricted access. |
| Location privacy | Display a coarse area publicly. Restrict exact coordinates to authorized purposes and strip location metadata from media derivatives. |
| User consent | Explain collection, AI processing, optional location or push permissions, and data retention. Record affirmative opt-in for optional training use and support withdrawal. |
| Account deletion | Verify the requester's identity, revoke sessions, and apply documented deletion or retention rules to identity records, reports, messages, media, vectors, and backups. Propagate deletion to processors where applicable. |
| Sensitive image redaction | Remove metadata and detect or redact sensitive elements such as faces, document numbers, and addresses before media is made available for public display. Withhold material when redaction cannot be verified. |
| Secure ownership verification | Accept evidence privately, protect distinguishing details from public disclosure, rate-limit claim attempts, and record evidence access and claim decisions. |
| Human approval | Require an authorized reviewer to explicitly approve or reject ownership claims. Record reviewer identity, time, and decision. Require approval before verified recovery, including when an AI workflow recommends a match. |

Review abuse controls, incident response, role changes, retention, and deletion before launch. Test cross-account and cross-institution isolation, media URL scope, revoked access, and attempts to skip the ownership review.

[Data strategy](data-strategy.md) · [Vulnerability reporting](../SECURITY.md)

## Administrator portal security

| Control | Planned requirement |
| --- | --- |
| Dedicated identity | Provision individual staff accounts through a controlled approval process. Use a separate Keycloak administrator OIDC client with mandatory MFA. Public accounts and self-registered users cannot assign themselves portal access. |
| Least privilege and resource scope | Deny administrative requests by default. Check the action permission and target resource on every endpoint and media access. Only authorized `SUPER_ADMIN` accounts may grant or revoke portal privileges. Audit privilege changes and invalidate affected sessions and cached permissions. |
| Sessions and login throttling | Keep OIDC tokens server-side. Use host-only Secure and HttpOnly session cookies with an appropriate SameSite policy, CSRF protection, short lifetimes, and revocation. Apply login rate limiting to account and network sources. |
| High-risk actions | Require explicit permission and server-verified confirmation tied to the actor, action, and target. Require recent MFA for permanent deletion and privileged role changes. Confirmations expire and cannot be reused. |
| Network and discovery | The portal has a dedicated origin and access controls. VPN or network allowlisting can add a layer of protection. Use `X-Robots-Tag: noindex` on portal responses and omit admin URLs from public navigation and sitemaps. Authentication and backend authorization protect the portal even when its URL is known. |
| Audit logging | Write protected, append-only audit records for privileged actions and access changes. Store the actor and necessary resource identifiers, action, outcome, timestamp, and correlation ID. Restrict audit access, review retention, and omit secrets, raw claims evidence, and unnecessary personal information. |

[Administrative roles and API](architecture.md#administrative-identity-and-api) · [Keycloak Server Administration Guide](https://www.keycloak.org/docs/latest/server_admin/) · [Google Search documentation on noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)

## Moderation and deletion

Routine post removal uses soft deletion where appropriate. Mark the report ineligible and enforce its eligibility when reading public search results, computing or serving AI matches, sending notifications, and continuing active recovery. Cancel pending notifications where possible and remove ineligible items from active views and cached projections. An authorized restoration rechecks eligibility before a report can appear in those flows again.

Permanent deletion follows an authorized retention and deletion policy. Verify the request and revoke active sessions and device notification tokens. Disable or remove the Keycloak account and its authentication credentials as required by the policy. Cover user profiles, reports, uploaded media, derived AI embeddings, and associated personal information, including identifiers in caches, indexes, backups, and downstream processors. Document exceptions and expiry for retained records, and keep only necessary evidence that the deletion was carried out.

Test that removal takes effect across all four workflows, pending delivery cannot publish new notifications about ineligible reports, and deletion reaches identity, storage, and derived data. Verify that unauthorized users cannot restore reports, permanently delete accounts, change privileges, or read audit records.

## Account security

Keycloak hosts password and email handling. FastAPI keeps an issuer, subject, display name, account status and timestamps for each profile. Public signup grants the ordinary `USER` role. Signup collects a self-reported email address. Application authorization uses the account subject, and password recovery sends a link to the registered mailbox. Encrypted, HttpOnly web cookies and native SecureStore keep authentication tokens out of script-readable browser storage and AsyncStorage. HTTPS is required in production. Local Mailpit captures disposable reset emails. Revoking a refresh token or ending a Keycloak session does not immediately invalidate every existing signed access token. Short token lifetimes and application account status checks constrain that window.
