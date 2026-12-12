# VitalsGo implementation plan

> Current product intent, audited delivery status, integration constraints,
> and prioritized next steps are maintained in
> [PRODUCT-DELIVERY-ROADMAP.md](./PRODUCT-DELIVERY-ROADMAP.md). This document
> contains earlier planning/status notes; use the roadmap where implementation
> status differs.

## Delivery approach

The traveler specification describes 32 screens and flows. Implement them as a
cohesive mobile-first app with reusable routes and states rather than 32
independent page implementations. The first working slice is hospital discovery
through appointment confirmation; the remaining traveler flows follow on the
same navigation and design system. Provider/admin portals are a later milestone.

## Workstreams

| Workstream | Owner | Owned paths | Dependencies | Acceptance criteria |
| --- | --- | --- | --- | --- |
| Traveler appointment journey | Traveler UI | `apps/traveler-web/**` | Screen registry and API contracts | Responsive welcome, home, hospital search/results/details, doctor/slot selection, booking review/confirmation and My Journey; accessible navigation and labelled synthetic data; usable loading/empty/error states |
| API foundation and identity | Backend | `apps/api/**` except `src/hospitals/**`, `src/doctors/**`, `src/appointments/**`, `src/accommodations/**`, `src/accommodation-bookings/**`; `packages/contracts/**`, `packages/validation/**`, `packages/api-client/**`; root workspace manifests | API contract | NestJS foundation, typed shared contracts, validated API boundary and documented local run/test commands; do not claim unsupported integrations |
| Hospital discovery and booking | Hospital Booking | `apps/api/src/hospitals/**`, `apps/api/src/doctors/**`, `apps/api/src/appointments/**` | API contract; backend module/bootstrap integration | Search/details/doctor/slot/booking flow with server-side slot revalidation, conflict protection, explicit synthetic availability and focused tests |
| Accommodation APIs | Accommodation | `apps/api/src/accommodations/**`, `apps/api/src/accommodation-bookings/**` | API contract; backend module/bootstrap integration | Search/detail/availability/reservation contracts; no fabricated live inventory or prices; input validation and conflict handling |
| Design inventory and screen mapping | Design QA | `docs/design/**` | Supplied visual reference and screen brief | Document visual tokens, reusable patterns and screen-to-route mapping; distinguish planned, implemented and verified work |
| Test and privacy review | Testing & Security | `tests/**` and review report in `docs/testing/**` | Implemented API and traveler flows | Exercise the delivered journey, validation/error states and consent/medical-data boundaries; report actual commands and gaps |
| Provider/admin portals | Portals | `apps/provider-portal/**`, `apps/property-portal/**`, `apps/admin-portal/**`, `apps/api/src/portals/**` | Database-backed identity and shared API contracts | Enforce staff session, organization membership and role checks; persist permitted profile, inventory, reservation and verification actions with audit events; clearly label synthetic data |

## Milestones

1. **Appointment vertical slice:** establish contracts and design foundations;
   deliver discovery, booking and confirmation end to end with clearly labelled
   synthetic data where no authoritative provider feed exists.
2. **Traveler essentials:** complete the remaining account, Medical Locker,
   explicit consent, healthcare trip, accommodation, notifications, support,
   privacy, emergency and feedback flows. Keep sensitive files private and
   patient-controlled.
3. **Provider and operations portals:** implement provider, property and admin
   workflows after shared API authorization boundaries are in place.
4. **Release readiness:** run responsive, accessibility, API, privacy and
   security checks; document integration dependencies and unverified behavior.

## Current implementation status

- **Traveler UI:** the 32 named screens are represented in a single responsive
  app shell with five primary destinations and secondary local screen states.
  The screen-by-screen checklist is in
  `apps/traveler-web/docs/SCREENS.md`. Several operations are explicitly
  unavailable or simulated; see that checklist for exact limitations. This is
  not a connected or production-ready booking app.
- **API foundation:** the NestJS API, shared contracts/client/validation
  packages, and hospital, doctor, appointment, accommodation, booking,
  authentication and portal modules use Prisma/PostgreSQL. Traveler password
  accounts use hashed passwords and revocable, hashed bearer sessions.
  Appointment and accommodation requests persist, while seeded discovery and
  availability are synthetic and never provider-confirmed.
- **API documentation and database:** Swagger UI and OpenAPI JSON are
  configured at `/api/docs` and `/api/docs-json`. The PostgreSQL Prisma schema
  and migrations cover traveler identity/sessions, hospitals, doctors/slots,
  appointments/events, medical metadata, scoped consents/history, audit logs,
  accommodation inventory/rates/bookings, payments, memberships, verification,
  notifications, support and reviews. The development workspace has an
  isolated PostgreSQL database; use environment-specific `DATABASE_URL`
  values in other deployments. The API uses durable persistence for the
  implemented workflows.
- **Design inventory:** all 32 supplied screen names map to 15 route groups in
  `design/SCREEN-REGISTRY.md`. Visual QA is limited to a browser smoke check of
  the traveler app and does not verify every route or accessibility state.
- **Staff portals:** provider, property and admin API handlers use authenticated
  database sessions, role and organization membership checks, PostgreSQL
  persistence and audit records. Implemented actions include hospital profile
  updates, hospital appointment transitions and consent-filtered record
  metadata; property profile, inventory, rates and reservation status; admin
  verification review, audit browsing and staff-account provisioning. The
  first platform administrator is created through the one-time operator
  bootstrap command. Synthetic seeded data is still marked as demo. Portal
  frontend controls are not all wired to these handlers yet.
- **Workspace validation:** after installing with the root pnpm workspace,
  `pnpm -r --if-present typecheck`, `pnpm -r --if-present lint`,
  `pnpm -r --if-present build`, and `pnpm test` pass. Browser smoke checks
  verified the traveler booking-details step, provider dashboard and
  metadata-only records view, property dashboard, and admin sign-in entry.
- **Not implemented:** OTP delivery/MFA, verified provider/property data,
  external booking integrations, private medical file upload/download,
  consent creation/revocation, remaining traveler support/notification/privacy
  routes, complete portal frontend integration, automated UI tests, and
  production deployment.

## Completion reporting

Do not mark a screen or milestone complete based on a plan or placeholder alone.
For each completed workstream, report changed paths, checks run, unresolved
integration dependencies and any synthetic/demo behavior.
