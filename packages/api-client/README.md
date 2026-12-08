# API client

Planned platform-neutral TypeScript client for FastAPI operations, typed responses and errors, and consistent pagination. The caller will supply the base URL and request transport, allowing server-side web requests and native authenticated requests to share the same API surface.

Platform session handling will live in the respective app. The [shared package strategy](../../docs/architecture.md#shared-typescript-packages) defines contract ownership. This directory currently contains planning documentation.
