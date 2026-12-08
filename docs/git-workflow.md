# Git workflow

The repository's mandatory development process is recorded in [AGENTS.md](../AGENTS.md). Start by inspecting the checkout, preserving unrelated changes, and fetching from the configured GitHub remote.

For future development work, start from an updated local main branch. Use a fast-forward-only pull and create a descriptive task branch. Use a branch name such as `feature/project-foundation`, `fix/authentication-error`, or `docs/update-readme`. Leave development step numbers out of the branch name.

Run the checks relevant to the change, including `git diff --check`, review the staged diff for accidental changes and credentials, and use a focused Conventional Commit. Push the feature branch and open a pull request targeting `main` through the GitHub CLI or an authorized integration. Include the technical decisions, affected modules, actual check results, security impact, and known limitations.

Wait for required checks and approvals and verify mergeability before merging. Use squash merging when repository policy supports it. Follow branch protection, delete the merged branch when safe, and verify that local `main` matches `origin/main` after a fast-forward-only pull.

[Contribution guide](../CONTRIBUTING.md)
