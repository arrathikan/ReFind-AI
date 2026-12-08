# Privacy and security requirements

The following controls are planned. Validate them before accepting real user data.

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
