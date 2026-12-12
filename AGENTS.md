
# VitalsGo — Project Rules

## Product
VitalsGo is a healthcare travel platform for finding healthcare providers,
coordinating appointments, managing medical records and arranging accommodation.

## UX
- Keep the initial traveler mobile MVP near 15 core screens.
- Use five primary destinations: Home, Explore, My Journey, Medical Locker, Profile.
- Reuse components instead of generating duplicate screens.
- Support responsive desktop layouts.
- Document each screen in docs/SCREEN-REGISTRY.md.

## Architecture
- Traveler frontend: Next.js, React, TypeScript.
- Provider/admin portals: Next.js, shared UI package.
- Backend: NestJS REST API, modular monolith.
- Database: PostgreSQL and Prisma ORM.
- Shared contracts and API types must have one source of truth.
- Use pnpm workspaces.
- Keep hospital, accommodation and medical-record modules separated
  by domain within the backend.

## Agent collaboration
- Read AGENTS.md and relevant package instructions before editing.
- Inspect existing code and designs before implementing.
- Each task must have explicit scope, owned files, dependencies and acceptance criteria.
- Do not let concurrent tasks edit the same files.
- Do not change shared database schemas or API contracts without coordinating.
- Use a separate branch for substantial changes.
- Never overwrite another agent's uncommitted work.
- Report changed files, tests, blockers and limitations.

## Healthcare safety and security
- Enforce authentication and authorization on the server.
- Verify patient permissions and consent for medical-record access and sharing.
- Do not place secrets or private records in frontend code or logs.
- Use synthetic patient data in development and automated tests.
- Never claim a live hospital slot, hotel room or booking without authoritative confirmation.
- Clearly identify simulated providers and availability.
- Do not claim ABDM integration or regulatory compliance without verification.
- Do not deploy, incur charges or alter production data without explicit approval.

## Quality gates
- Run formatting, linting, type-checking and relevant tests.
- Add tests for new business rules and API endpoints.
- Test invalid input, authorization failures and error states.
- Update API documentation when contracts change.
- A task is complete only when its acceptance criteria and checks are documented.
