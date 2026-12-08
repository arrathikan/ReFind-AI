# Backend

Planned Python and FastAPI service for reports, search, matches, private messages, notifications, claims, and recovery history. It will publish an OpenAPI contract, enforce resource-level permissions, and expose authorized WebSocket events. PostgreSQL will store canonical records, with PostGIS and pgvector handling spatial and vector queries.

The backend will authorize private S3 access and enqueue asynchronous work through RabbitMQ. Redis will support caching and rate limits. See the [architecture](../docs/architecture.md) for service boundaries. This directory currently contains planning documentation.
