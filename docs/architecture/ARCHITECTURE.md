# VitalsGo architecture

## Application boundaries

- `apps/traveler-web`: mobile-first Next.js, React and TypeScript traveler app.
- `apps/mobile`: Expo and Expo Router traveler app; routes live in `app/` and
  reusable native UI, navigation, theme, and services live in `src/`.
- `apps/api`: NestJS REST API organized as a modular monolith.
- `apps/provider-portal`, `apps/property-portal`, `apps/admin-portal`: separate
  responsive Next.js applications for staff workflows.
- `packages/ui`: shared accessible design-system components.
- `packages/contracts`: shared API request/response types and schemas.
- `packages/api-client`: typed API transport and endpoint functions.
- `packages/validation`: reusable input validation schemas.
- `infrastructure`: deployment/runtime configuration; no production changes
  without explicit approval.

Use pnpm workspaces. PostgreSQL with Prisma is the persistent API data store.
Keep identity, hospital discovery, appointment, accommodation,
medical-document, consent, notification, support and audit domains isolated.

The PostgreSQL data model is in `apps/api/prisma/schema.prisma`, with SQL
migrations in `apps/api/prisma/migrations`. Authentication, traveler profiles,
discovery, appointment booking, accommodation requests, portal handlers and
audit writes use Prisma. Seeded listings and availability are synthetic;
database persistence does not imply a live external provider integration.
Set `DATABASE_URL`, run `pnpm db:generate`, then apply migrations with
`pnpm db:migrate:dev` for local development or `pnpm db:migrate:deploy` in a
controlled deployment. Never point development commands at production. The
first platform administrator is provisioned through the one-time
`pnpm db:bootstrap-admin` command using operator-supplied environment values.

The API's generated OpenAPI document is served at `/api/docs` and
`/api/docs-json`. It documents implemented handlers only. OTP, medical file
transfer, consent management and external provider integrations remain
unimplemented.

## Integration boundaries

- Screens consume the shared API contract. Demo data is local, synthetic and
  visibly labelled; it is not presented as real availability or booking.
- Backend DTO validation and role/ownership checks are authoritative. Hiding a
  button in a portal is not authorization.
- Appointment creation rechecks and reserves availability transactionally;
  seed slots are synthetic and the appointment remains unconfirmed until a
  provider-authorized staff member confirms it.
- Accommodation requests persist, are property-scoped, and can be acted on by
  authorized staff. Confirmation and cancellation adjust inventory
  transactionally; seed inventory/rates are synthetic and not authoritative.
- Medical files are private object-storage objects. API responses expose only
  authorized metadata and short-lived transfer URLs.
- Consent grants are scoped to a verified recipient, specific records, purpose
  and expiry when supported. Access is auditable and revocation blocks future
  VitalsGo access.
- Providers access only records explicitly shared with them. Property staff
  receive only reservation information needed to fulfil a stay. Admin access
  does not imply unrestricted access to medical records.

## Design direction

Use the supplied mobile reference as a visual direction: calm healthcare
experience, warm off-white surfaces, soft teal as the primary action color,
restrained peach accents, rounded cards, clear type hierarchy and compact
bottom navigation. Preserve readable contrast and do not reproduce decorative
medical illustrations as functional controls. The design system documents
token values and reusable patterns.

## Development and data safety

Use synthetic seed data only. Do not log credentials, OTPs, medical content or
private contact details. Do not claim a hospital, provider, slot or room is
verified unless an authoritative source confirms it. Do not claim regulatory
compliance or government integration without evidence.
