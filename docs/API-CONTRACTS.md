# VitalsGo API contracts

These routes distinguish implemented API handlers from planned work. All
private routes require a database-backed bearer session. Provider authorization,
patient ownership, consent scope and inventory/slot availability are enforced
server-side for implemented workflows.

The OpenAPI document describes current NestJS handlers and is available at
`/api/docs` (UI) and `/api/docs-json` (JSON). PostgreSQL persistence, traveler
password authentication, scoped staff membership checks, portal handlers and
audit storage are implemented. Seeded discovery listings and availability are
synthetic; appointment and accommodation requests persist but remain
unconfirmed until an authorized provider/property acts. Unimplemented routes
are explicitly listed as planned below.

## External nearby provider search

`GET /api/nearby/facilities?lat=&lng=` lists real hospitals near a position after
the user chooses to share it. The API asks Google Places when
`GOOGLE_MAPS_API_KEY` is set. Otherwise it searches our own copy of
OpenStreetMap's hospitals in India (`apps/api/data`, Open Database Licence), so
the position does not leave VitalsGo. Run `pnpm hospitals:update` every few months
to refresh the copy, then push it.

Listings are third-party, never verified by VitalsGo and never bookable. If there
are none, the app says so and does not show samples. The map pictures come from
OpenStreetMap's public servers, which are for light use: before a public launch,
use a paid provider or your own server for them.

## Shared conventions

- API prefix: `/api`.
- JSON request and response bodies use camelCase.
- Lists use `page` and `limit`; responses include `items` and pagination data.
- Errors use an explicit status and stable machine-readable `code`, with a safe
  user-facing `message`. Never return private records in error messages.
- IDs are opaque strings. Client-supplied IDs do not establish authorization.
  A malformed ID in a route returns 404; a malformed ID filter in a query
  returns 400 `INVALID_ID`.
- Availability and prices are shown only when supplied by an authoritative
  source. Simulated development data must be identified as demo/synthetic.

## Identity and profile

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create a traveler account |
| POST | `/api/auth/login` | Authenticate; after 5 failed sign-ins for an email within 15 minutes, returns 429 `TOO_MANY_LOGIN_ATTEMPTS` until the window ends |
| POST | `/api/auth/logout` | End the current session |
| POST | `/api/auth/session/cookie` | Move a website sign-in saved by an older version into the cookie |
| GET | `/api/me/two-factor` | Whether two-step sign-in is available and on |
| POST | `/api/me/two-factor/setup` | With the password: a secret and QR drawing. 503 `TWO_FACTOR_NOT_CONFIGURED` without `TWO_FACTOR_KEY` |
| POST | `/api/me/two-factor/enable` | With a correct code: turn it on, end other sessions, return 8 recovery codes once |
| POST | `/api/me/two-factor/disable` | Turn it off with the password and a code |
| GET | `/api/me/export` | A copy of the traveler's data, without the medical files; 5 an hour |
| POST | `/api/auth/password/forgot` | Email a reset link; always the same 202 answer. 503 `EMAIL_NOT_CONFIGURED` without SMTP |
| POST | `/api/auth/password/reset` | Set a new password with an emailed link (one use, 30 minutes); ends every session |
| POST | `/api/auth/password/change` | Change the password with the current one; ends other sessions |
| POST | `/api/auth/email/verification` | Email the signed-in user a new verification link |
| POST | `/api/auth/email/verify` | Confirm an email with an emailed link (one use, 24 hours) |
| GET | `/api/me` | Read the authenticated profile |
| PATCH | `/api/me` | Update permitted profile fields |
| PATCH | `/api/me/preferences` | Update language and preferences |
| POST | `/api/me/delete` | Delete the traveler account with its password. Removes files and personal details and cancels upcoming visits; past visits stay with the hospital without a name |

**Websites and phone apps sign in differently.** A website sends
`x-vitalsgo-client: traveler`, `hospital`, `admin` or `property` with every
request. It then gets an `HttpOnly` cookie, and `accessToken` is left out of the
answer. The cookie works only together with that header, so other sites cannot
use it. Phone apps send no such header, get `accessToken`, and send it as a Bearer
token. When two-step sign-in is on, `/api/auth/login` answers 401
`TWO_FACTOR_REQUIRED` after a correct password; send the request again with `code`.

## Hospital discovery and appointments

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/hospitals` | Search hospitals; supports `city`, `specialtyId`, `q`, `page`, `limit` |
| GET | `/api/hospitals/:hospitalId` | Verified hospital details, including phone/email, operating hours, provider-listed facilities, verification status and last-updated timestamp |
| GET | `/api/hospitals/:hospitalId/doctors` | Doctors affiliated with the hospital |
| GET | `/api/hospitals/:hospitalId/services` | Hospital service entries; current response explicitly labels them demo-only, not verified or bookable |
| GET | `/api/specialties` | Search specialties |
| GET | `/api/doctors` | Search doctors |
| GET | `/api/doctors/:doctorId` | Synthetic doctor profile with specialty, qualifications, languages, hospital affiliation and listing status |
| GET | `/api/doctors/:doctorId/slots?date=YYYY-MM-DD` | Synthetic scheduling entries for a date; source/freshness returned, availability is not provider-confirmed |
| POST | `/api/appointments` | Create a booking request; atomically revalidate slot availability |
| GET | `/api/appointments/me` | Current traveler's appointments |
| GET | `/api/appointments/:appointmentId` | Appointment detail |
| POST | `/api/appointments/:appointmentId/cancel` | Cancel a requested appointment, or a confirmed one before it starts; frees the slot |
| POST | `/api/appointments/:appointmentId/reschedule` | Move to another future slot with the same doctor, under the same rules as cancel. A confirmed appointment returns to `requested` until the hospital confirms the new time |

The booking operation must revalidate the slot on the server, prevent
conflicting bookings transactionally, persist the initial status, and return an
appointment ID, reference and status. A slot shown in search results is not a
guarantee that it remains available at submission time.

## Medical Locker and consent

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/medical-documents` | List metadata owned by the authenticated patient |
| POST | `/api/medical-documents` | Upload `file`, `title` and `category` as multipart form data. PDF, JPG or PNG up to 10 MB, checked by content |
| GET | `/api/medical-documents/:documentId` | Read authorized metadata |
| POST | `/api/medical-documents/:documentId/download-url` | Get a download link that works for 60 seconds |
| PATCH | `/api/medical-documents/:documentId` | Update permitted metadata |
| DELETE | `/api/medical-documents/:documentId` | Delete the stored file and hide the record |
| GET | `/api/consents` | List consent grants |
| GET | `/api/consents/recipients` | Hospitals the traveler can share with: verified, with a requested, confirmed or completed appointment |
| POST | `/api/consents` | Share 1–20 documents with one hospital, for a purpose, for 24, 168 or 720 hours |
| GET | `/api/consents/:consentId` | Read a consent grant |
| POST | `/api/consents/:consentId/revoke` | Revoke future VitalsGo access |
| GET | `/api/consents/:consentId/access-log` | See when the hospital listed or downloaded documents |

Medical files belong in private object storage; the API stores metadata and
authorization references. Revocation stops future access through VitalsGo but
cannot guarantee deletion of copies already lawfully downloaded by a recipient.

## Accommodation

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/accommodations` | Search by destination, dates, guests and filters |
| GET | `/api/accommodations/:propertyId` | Property details |
| GET | `/api/accommodations/:propertyId/availability` | Authoritative date availability |
| POST | `/api/accommodation-bookings` | Submit a reservation request |
| GET | `/api/accommodation-bookings/me` | Current traveler's reservations |
| GET | `/api/accommodation-bookings/:bookingId` | Reservation details |

Inventory, prices, taxes, policies and confirmation status must come from a
participating property or verified integration. Demo listings are always
labelled as demo data.

## Supporting traveler flows

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/notifications` | List notifications with the `unread` count |
| POST | `/api/notifications/read` | Mark all as read |
| GET | `/api/notifications/preferences` | Read email and phone preferences |
| PATCH | `/api/notifications/preferences` | Turn `appointmentEmails` or `phoneNotifications` on or off |
| POST | `/api/notifications/devices` | Send notifications to this phone until its session ends |
| GET | `/api/help` | Public help and FAQ content |
| POST | `/api/support-tickets` | Create a support ticket |
| GET | `/api/support-tickets/me` | List the authenticated user's tickets |
| GET | `/api/support-tickets/:ticketId` | Read your own ticket and its replies |
| POST | `/api/support-tickets/:ticketId/messages` | Reply in your own ticket; 409 `TICKET_CLOSED` when closed |
| POST | `/api/consents/revoke-all` | Stop all current sharing |
| POST | `/api/health-card` | Create a 15-minute QR code showing the chosen `fields`; replaces the earlier one |
| GET, DELETE | `/api/health-card` | See whether the code is active and was opened; stop it |
| POST | `/api/health-card/open` | Public: show the chosen details behind a scanned code. Never medical documents |
| POST | `/api/reviews` | Review a visit the hospital marked completed, once; starts as pending |
| GET | `/api/reviews/me` | List your own reviews |
| DELETE | `/api/reviews/:reviewId` | Delete your own review |
| GET | `/api/hospitals/:hospitalId/reviews` | Public: checked reviews and average, without names or dates |
| GET | `/api/app/config` | Optional public app configuration |

Do not introduce unlisted endpoints without updating this contract and its
consumers. Unsupported features should be presented as unavailable rather than
as success-shaped mock behavior.

## Provider and operations portals

These implemented endpoints support the separate staff portals. Every request
requires a provisioned staff account, an active membership for the requested
organization, and the role required for the action. Provider and property
records are unavailable until an organization and staff membership are
provisioned; no synthetic records are seeded.

### Hospital provider

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/provider/dashboard` | Hospital-scoped schedule and appointment summary |
| GET | `/api/provider/hospital` | Read the authenticated staff member's hospital |
| PATCH | `/api/provider/hospital` | Update permitted hospital profile fields |
| GET | `/api/provider/doctors` | List the hospital's doctors with review status, and whether the government registry is connected |
| GET | `/api/provider/specialties` | Specialties a doctor can be given |
| POST | `/api/provider/doctors` | Add a doctor by hand, or by `hprId` from the government registry; starts as `PENDING` |
| PATCH | `/api/provider/doctors/:doctorId` | Update, hide or show a doctor. Identity changes return to `PENDING` |
| POST | `/api/provider/doctors/registry-lookup` | Look up one doctor by HPR ID; 503 `REGISTRY_NOT_CONFIGURED` until connected |
| POST | `/api/provider/doctors/:doctorId/registry` | Link a doctor to the registry when the registration number matches |
| GET | `/api/provider/doctors/:doctorId/slots?date=` | Appointment times on one date |
| POST | `/api/provider/doctors/:doctorId/slots` | Add repeating times for up to 60 days; overlapping ones are skipped |
| POST | `/api/provider/doctors/:doctorId/slots/close` | Remove free times; booked ones are kept |
| GET | `/api/provider/appointments` | List hospital-scoped appointments |
| PATCH | `/api/provider/appointments/:appointmentId/status` | Apply an allowed appointment transition |
| GET | `/api/provider/record-access` | List documents currently shared with this hospital; not available to the `STAFF` role |
| POST | `/api/provider/records/:documentId/download-url` | Get a 60-second link to a shared document; checks the grant each time and records the access |

Medical record content is not implicitly available to hospital staff. Each
record metadata result validates patient consent, recipient, purpose, expiry
and current grant state. Hospital affiliation is checked on the server; changing
an ID in a request cannot expand the caller's scope.

### Property provider

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/property/dashboard` | Property-scoped reservations and inventory summary |
| GET | `/api/property/profile` | Read the caller's property profile |
| PATCH | `/api/property/profile` | Update permitted property fields |
| GET | `/api/property/inventory` | Read property-scoped inventory |
| PUT | `/api/property/inventory` | Update permitted inventory |
| GET | `/api/property/rates` | Read property rates and policies |
| PUT | `/api/property/rates` | Update permitted rates and policies |
| GET | `/api/property/reservations` | List property-scoped reservations |
| GET | `/api/property/reservations/:reservationId` | Read a reservation at the property |
| PATCH | `/api/property/reservations/:reservationId/status` | Apply an allowed reservation transition |

Property staff receive only the traveler details necessary to fulfil a
reservation. Medical documents and consent content are not available by
default. Confirming a request atomically consumes the reserved room inventory;
cancelling a confirmed request restores the remaining eligible nights.

### Platform administration

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/admin/dashboard` | Read authorized aggregate operations metrics |
| GET | `/api/admin/organizations` | List registered hospitals and accommodations |
| POST | `/api/admin/organizations/hospitals` | Register a pending hospital listing |
| POST | `/api/admin/organizations/accommodations` | Register a pending accommodation listing |
| GET | `/api/admin/verification-applications` | List organization verification reviews |
| PATCH | `/api/admin/verification-applications/:applicationId` | Approve or reject a pending application |
| GET | `/api/admin/doctors` | List doctors waiting for approval |
| PATCH | `/api/admin/doctors/:doctorId` | Approve or reject a doctor |
| GET | `/api/admin/support-tickets` | List the support queue |
| PATCH | `/api/admin/support-tickets/:ticketId` | Update a ticket status |
| GET | `/api/admin/support-tickets/:ticketId` | Read the whole conversation |
| POST | `/api/admin/support-tickets/:ticketId/messages` | Reply; the traveler is told without the message text |
| GET | `/api/admin/reviews` | List reviews waiting to be checked |
| PATCH | `/api/admin/reviews/:reviewId` | Publish or reject a review |
| GET | `/api/admin/staff` | List staff logins |
| DELETE | `/api/admin/staff/:membershipId` | Remove a staff login and end its sessions |
| GET | `/api/admin/audit` | Read paginated access and security audit metadata |
| GET | `/api/admin/verification-applications` | List submitted hospital/property reviews |
| PATCH | `/api/admin/verification-applications/:applicationId` | Approve or reject a pending application |
| POST | `/api/admin/staff` | Create a staff account scoped to one hospital or property |

The first platform administrator must be provisioned by the one-time
`pnpm db:bootstrap-admin` operator command. Admin status never grants access to
medical document contents.

## Foundation implementation status

`GET /api/app/config` reports password authentication, discovery, appointment
booking, and persisted demo accommodation requests as enabled. Accommodation
requests are not live/verified bookings. `medicalDocumentStorage` is true only
when the storage settings are present.
Hospital, doctor,
appointment and accommodation workflows use Prisma/PostgreSQL. Discovery and
availability contains no synthetic seed records. Reservation requests persist and
remain `REQUESTED` until a property user confirms or rejects them.

The global guard validates bearer tokens against hashed, unexpired,
non-revoked database sessions and derives staff membership from persisted
records. Portal routes verify organization scope and action roles. Staff
provisioning is platform-admin-only, and portal/admin changes write audit
records in the same transaction. The one-time bootstrap command is the only
first-admin setup path.

Phone codes, reviews, help content and external
provider/property integrations remain unimplemented. Demo data is not authoritative and does not represent
real provider availability, verification, or confirmed accommodation inventory.
