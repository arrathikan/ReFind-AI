# Private administrator portal

`admin/` is reserved for the planned ReFind AI staff application. It will use Next.js, React, TypeScript, Tailwind CSS, and shadcn/ui. The portal will have its own build, deployment configuration, origin, and dedicated login. This directory currently contains design documentation.

## Responsibilities

- Review platform statistics, AI matching performance, and fraud signals.
- Manage users and institutions. Warn, suspend, or ban users under documented moderation policy, and process authorized permanent account deletion.
- Review reported content and suspicious ownership claims. Moderate lost and found posts and restore eligible removed posts.
- Review protected administrative audit logs. Manage privileged role assignments through the platform owner's authorized `SUPER_ADMIN` accounts.

## Access and service boundaries

Administrators receive individually provisioned staff accounts through a controlled process and authenticate with mandatory MFA through a dedicated Keycloak client. The portal offers no public registration. The public website and mobile app carry no portal links or platform administrative controls.

The portal will use the shared FastAPI service through the reserved `/api/v1/admin/` namespace. FastAPI will validate the administrative token, enforce roles and permissions for each action and resource, and require additional confirmation for high-risk changes. Application data remains in the shared PostgreSQL database. Audit records will be restricted and minimized.

[Administrative API and roles](../docs/architecture.md#administrative-identity-and-api) · [Portal requirements](../docs/requirements.md#private-administrator-portal) · [Security requirements](../docs/privacy-and-security.md#administrator-portal-security)
