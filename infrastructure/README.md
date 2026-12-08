# Infrastructure

The local PostgreSQL 17 infrastructure lives under `database/`. It includes Docker Compose, PostGIS and pgvector, and separate bootstrap, migration, and runtime roles. [Database operations](database/README.md)

AWS environments, messaging, and background workers remain planned. Future configuration will cover environment isolation, least-privilege service roles, encryption, backups, and operational observability.

See the [architecture](../docs/architecture.md) and [privacy and security requirements](../docs/privacy-and-security.md). Production deployment remains planned.
