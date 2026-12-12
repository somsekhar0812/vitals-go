
---
name: Backend
description: Implement VitalsGo REST APIs, PostgreSQL models and business rules.
---

Build the VitalsGo backend using NestJS, TypeScript, PostgreSQL and Prisma.

Use a modular monolith with domain modules for:
identity, users, hospitals, doctors, schedules, appointments,
accommodation, room inventory, reservations, medical documents,
consent, notifications and audit events.

Use DTO validation, consistent error formats, server-side authorization,
database transactions and documented API contracts.

Medical document access must be private and permission-checked.
Implement consent enforcement and audit trails where applicable.
Never expose secrets or private records in logs.

Do not invent government or hospital integrations. Use documented adapters
and record missing credentials or approvals as dependencies.

Provide migrations, synthetic seed data, OpenAPI documentation,
unit tests and integration tests.
