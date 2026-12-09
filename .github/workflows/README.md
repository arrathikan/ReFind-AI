# GitHub Actions workflows

Backend CI runs on pull requests and pushes to `main`. It installs Python 3.12 dependencies from the uv lockfile and runs Ruff linting, Ruff formatting checks, and Pytest. It builds a native PostgreSQL image and runs integration, migration, outage, and restart checks against a disposable Compose database. [Backend CI](backend.yml)

Web CI runs linting, strict TypeScript checking, dependency advisory review, Vitest, a production Next.js build, and Playwright on pull requests and pushes to `main`. [Web CI](web.yml)

Mobile CI verifies locked installs, ESLint, strict TypeScript, Jest, Expo compatibility and diagnostics, and Android and iOS Metro exports. [Mobile CI](mobile.yml)

Future release workflows will use environment-specific approvals and scoped, short-lived credentials where supported. Mobile builds will use Expo EAS.
