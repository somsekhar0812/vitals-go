
# VitalsGo Copilot Instructions

Before changing code:
1. Read the repository AGENTS.md.
2. Inspect the relevant application, shared packages and tests.
3. Identify existing conventions and approved design references.
4. State the implementation plan and acceptance criteria.

While working:
- Prefer small, reviewable changes.
- Reuse existing components and API contracts.
- Do not silently redesign approved screens.
- Do not invent API endpoints or live provider data.
- Do not remove failing tests to make a build pass.

Before reporting completion:
- Run relevant tests and type checks.
- List files changed and commands executed.
- Report failed or skipped checks honestly.
- Document remaining integration dependencies.
