# Security policy

The ReFind AI backend currently exposes liveness, status, and optional API documentation. Request logging avoids headers, bodies, and raw paths. The remaining controls are required before the platform handles real reports. [Privacy and security requirements](docs/privacy-and-security.md)

## Reporting a vulnerability

Send a private report to the repository maintainer. If the repository offers GitHub private vulnerability reporting, use the **Report a vulnerability** option under **Security**. Otherwise, request a private contact channel from the maintainer before sharing details. Keep vulnerability details, tokens, and personal information out of public issues and pull requests.

Include the affected commit or component, impact, and enough detail to investigate using synthetic data. Remove secrets and personal information from screenshots and logs. Coordinate disclosure timing with the maintainer while the issue is investigated.

If a credential is exposed, revoke or rotate it promptly and notify the maintainer privately. Removing it from the current working tree leaves any copies in history or logs to be handled separately.
