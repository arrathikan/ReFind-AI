# ReFind AI — Mandatory Git and Development Workflow

## 1. Mandatory Git Workflow

Every code change, feature implementation, bug fix, refactoring, configuration update, or documentation change must follow this workflow:

1. Inspect the current repository and Git status.
2. Check for existing uncommitted changes and preserve unrelated user work.
3. Fetch the latest changes from the remote repository.
4. Switch to the main branch.
5. Update the main branch using a fast-forward-only pull.
6. Create a new descriptive branch from the updated main branch.
7. Implement the requested changes.
8. Run all relevant tests, linting, formatting and build checks.
9. Review the changes for bugs, security issues and unnecessary modifications.
10. Commit the changes using professional conventional commit messages.
11. Push the feature branch to GitHub.
12. Create a professional pull request targeting main.
13. Wait for all required CI checks to pass.
14. Merge the pull request into main when all required checks and approvals are satisfied.
15. Delete the merged feature branch when safe.
16. Switch back to main and pull the latest changes.
17. Verify that the local main branch is synchronized with the remote main branch.

Never implement changes directly on main.

## 2. Branch Naming Convention

Use meaningful branch names based on the actual implementation.

Examples:

- `feature/project-foundation`
- `feature/backend-initialization`
- `feature/private-admin-architecture`
- `feature/user-authentication`
- `feature/web-application`
- `feature/mobile-application`
- `feature/ai-matching-engine`
- `feature/push-notifications`
- `fix/database-connection`
- `fix/authentication-error`
- `refactor/matching-service`
- `docs/update-readme`
- `test/matching-engine`
- `chore/update-dependencies`

Do not include development step numbers in branch names.

Do not reuse unrelated feature branches.

## 3. Commit Message Convention

Follow Conventional Commits.

Examples:

- `feat: implement user authentication`
- `fix: resolve database connection issue`
- `docs: update project documentation`
- `refactor: improve AI matching pipeline`
- `test: add matching engine unit tests`
- `chore: configure development environment`
- `ci: configure GitHub Actions workflow`
- `perf: optimize vector similarity search`
- `security: strengthen API access control`

Keep commits meaningful, focused and professional.

## 4. Implementation Requirements

For every development task:

- Understand the existing architecture before making changes.
- Follow the established project structure.
- Write clean, modular and maintainable code.
- Follow production-oriented software engineering practices.
- Preserve existing working functionality.
- Avoid unnecessary dependencies.
- Implement appropriate error handling.
- Add or update relevant tests.
- Update relevant documentation.
- Protect user privacy and sensitive information.
- Never introduce hardcoded credentials.
- Never commit environment secrets, private datasets or user-uploaded media.
- Do not expand beyond the requested implementation scope.

### Frontend and authorization boundaries

- Keep `web/` and `mobile/` user-facing. Keep platform administrative login, navigation, controls, and API bindings in the independently deployed `admin/` application. Institution users remain scoped to their assigned institutions.
- Use one shared FastAPI backend and PostgreSQL database. Reserve `/api/v1/admin/` for administration and require server-side role, permission, and object checks on every administrative endpoint.
- Require provisioned staff identities, a separate Keycloak administrator client, and MFA for portal access. Allow only authorized `SUPER_ADMIN` accounts to grant or revoke portal privileges.
- Require confirmation and an audit record for destructive or high-risk administrative actions. Verify the essential administrator controls before public beta. [Architecture](docs/architecture.md#administrative-identity-and-api) · [Public beta requirements](docs/development-roadmap.md#public-beta-gate)

## 5. Mandatory Testing

Before committing or merging:

- Run relevant unit tests.
- Run relevant integration tests.
- Run linting and formatting checks.
- Run TypeScript or Python type checks where configured.
- Run application build checks where applicable.
- Run `git diff --check`.
- Review all staged changes.
- Check for exposed credentials and sensitive information.
- Resolve failures introduced by the implementation.

Never fabricate test results.

Do not merge if required tests fail.

## 6. Pull Request Requirements

Use GitHub CLI or an authorized GitHub integration to create a pull request.

Every pull request must include:

- A professional title.
- An implementation overview.
- Summary of changes.
- Technical decisions.
- Files or modules affected.
- Testing and verification results.
- Security and privacy considerations.
- Known limitations or breaking changes.

The target branch must be main.

## 7. Automatic Pull Request Merge

The repository owner authorizes automatic merging of requested development changes when all required conditions are satisfied.

After creating the pull request:

- Check GitHub Actions and required CI checks.
- Verify that the pull request is mergeable.
- Verify that required approvals have been obtained.
- Resolve merge conflicts without discarding unrelated work.
- Use squash merging when supported by repository policy.
- Merge the pull request into main.
- Delete the merged feature branch when safe.
- Synchronize the local main branch with origin/main.

Do not bypass branch protection, required reviews or CI checks.

Do not use administrator override to force a merge.

If merging is blocked by permissions, failed checks, required approvals or unresolved conflicts, stop and clearly report the blocker.

## 8. Git Safety Rules

Never:

- Commit directly to main.
- Force-push without explicit authorization.
- Use destructive Git commands that discard user changes.
- Delete unrelated branches.
- Rewrite shared commit history.
- Disable security checks to make tests pass.
- Merge failed implementations.
- Commit secrets or personal information.
- Claim a pull request was merged without verifying its actual status.

## 9. Final Implementation Report

After every development task, provide:

1. Implementation summary.
2. Branch name.
3. Files created or modified.
4. Technologies used.
5. Actual test results.
6. Security considerations.
7. Commit message and commit hash.
8. Pull request number and URL.
9. CI/CD check status.
10. Merge status.
11. Final Git branch and synchronization status.
12. Known limitations or unresolved issues.

## 10. Development Scope

Implement only the requested task.

Do not automatically proceed to the next development stage.

Follow these permanent instructions for every future change made to the ReFind AI repository.
