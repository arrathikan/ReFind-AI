# Contributing

Read the design documents before changing a module. The backend module README provides setup and verification commands. [Requirements](docs/requirements.md) · [Architecture](docs/architecture.md) · [Roadmap](docs/development-roadmap.md) · [Backend](backend/README.md)

- Follow the mandatory development workflow from branch setup through pull request review and synchronization. [AGENTS.md](AGENTS.md) · [Git workflow](docs/git-workflow.md)
- Update documentation when you change a requirement, API contract, or data-handling assumption. Document any user-facing changes for English, Tamil, and Sinhala.
- Use synthetic examples and fixtures. Keep local environment files, real user data, media, and model artifacts out of commits.
- Before opening a pull request, review `git status --short --branch`, run `git diff --check` and `git diff --cached --check`, and verify any documentation links you changed.
- Report vulnerabilities privately using the [security policy](SECURITY.md).
