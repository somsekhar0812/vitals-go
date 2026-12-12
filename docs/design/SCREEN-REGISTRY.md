# Traveler screen registry

**Status for every entry: Planned — not verified.** This is a design and
coverage inventory, not implementation evidence. No route or screen below
should be marked implemented or verified based on this document.

The supplied traveler requirements are mapped below in their original order.
They are mapped to 15 primary route groups, with related states and secondary
flows reusing route layouts rather than becoming duplicate implementations.

## Primary route map

Keep the traveler MVP near 15 primary route groups, with the five destinations
Home, Explore, My Journey, Medical Locker, and Profile as the persistent
navigation model. Nested details, dialogs, and confirmation states reuse route
layouts. Route paths are proposed route patterns, not a claim that routes have
been implemented.

| # | Primary route / entry | Primary destination | Screen numbers | Secondary flows / notes |
| --- | --- | --- | --- | --- |
| 1 | `/welcome` | Account entry | 1 | Welcome/splash; start sign-in or registration. |
| 2 | `/auth` | Account entry | 2 | Mobile `/sign-up` and `/sign-in` use API email/password sessions; welcome offers guest entry to `/(tabs)/home`. OTP remains unavailable in the API. |
| 3 | `/profile/setup` | Account entry | 3 | Personal profile setup; progressive form and completion. |
| 4 | `/home` | Home | 4 | Home dashboard; next-step summary, discovery shortcuts, support/safety access. |
| 5 | `/explore` | Explore | 5–6, 36–40 | Search hospitals/doctors/services/specialties and results with filters; mobile routes `/(tabs)/find-care`, `/search-results`, `/filter-and-sort`, `/map-view` and `/specialty-service-detail` implement the flow. |
| 6 | `/hospitals/:hospitalId` | Explore | 7 | Hospital details and service listings; contact/directions use provided fields, and demo services remain labelled. Mobile route: `/hospital-clinic-details/[hospitalId]`. |
| 7 | `/doctors/:doctorId` | Explore | 8 | Doctor profile and hospital context; mobile route `/doctor-profile/[doctorId]` reads the provider listing and scheduling endpoint. |
| 8 | `/appointments/new` | Explore | 9–11, 44 | Select date/time, patient/visit details, review/confirm booking; mobile routes `/appointment-date-time/[doctorId]`, `/booking-patient-details`, `/review-and-confirm-booking` and `/booking-exception-states` use the authenticated appointment API. |
| 9 | `/appointments/:appointmentId/confirmation` | My Journey | 12 | Mobile route `/booking-success` fetches status from the authenticated booking API; show confirmed details/directions only for explicit server confirmation. |
| 10 | `/journey` | My Journey | 13, 19, 33, 41–43 | My appointments/My Journey is mobile `/(tabs)/bookings`, with pending/confirmed status filters; appointment detail uses `/appointment-detail/:appointmentId`; reschedule and cancellation use `/reschedule-flow/:appointmentId` and `/cancellation-flow/:appointmentId`; healthcare trip overview and `/travel-profile` reuse this route group. |
| 11 | `/locker` | Medical Locker | 14–18, 47–48 | Mobile `/(tabs)/medical-locker` dashboard uses authenticated metadata when storage is enabled; `/medical-document-upload` reports upload availability; `/document-preview/:documentId` performs an authorization check before requesting a short-lived preview grant; `/edit-delete-document/:documentId` checks service availability; `/share-medical-information` explains sharing safeguards; `/sharing-management` reports grant/history/revocation service availability; private by default. |
| 12 | `/stays` | Explore / journey support | 20–22 | Accommodation search, details, reservation request and response; do not imply confirmation without authoritative status. |
| 13 | `/profile/settings` | Profile | 23–26, 29, 32, 34, 35, 46 | Profile/settings, security, notifications, notification preferences, privacy/consent settings, sign out and account deletion. Mobile `/health-card-qr` shows a nonfunctional prototype until a secure token service exists. Optional setup/completion routes remain nested in this destination. |
| 14 | `/support` | Profile / support | 27–28 | Mobile `/help-account-controls` provides FAQs, authenticated support tickets, current-session sign-out, and explicit consent/deletion unavailability. |
| 15 | `/safety-feedback` | Profile / support | 30–31 | Emergency information and reviews/feedback; distinguish general guidance from emergency services. |

The route count is 15 primary route groups, not a count of every URL variant,
modal, form step, or state. Keep the five primary destinations available across
responsive layouts.

## Requirement inventory (32 supplied screens)

| # | Exact traveler screen name | Route group | Planned states and interactions | Status |
| --- | --- | --- | --- | --- |
| 1 | Welcome/splash | 1 | Initial and returning entry; loading only when required; clear next action and safe recovery | Planned |
| 2 | Register/sign in | 2 | Email/password registration and sign-in, API error/retry, secure native session storage and memory-only browser session; OTP remains unavailable | Planned |
| 3 | Personal profile setup | 3 | Required/optional fields, validation, progress, save success/error | Planned |
| 4 | Home dashboard | 4 | First visit, journey summary, loading, no journey, data error | Planned |
| 5 | Search hospitals/doctors | 5 | Query and search criteria, loading, clear/reset, validation and error | Planned |
| 6 | Hospital results | 5 | Results, filters/sort, load-more, empty/no-match and error; label demo or verified data | Planned |
| 7 | Hospital details | 6 | Details and verified services, loading, unavailable and error states | Planned |
| 8 | Doctor profile | 7 | Doctor and hospital context, source labels, unavailable and error states | Planned |
| 9 | Select appointment date/time | 8 | Date selection, slot source/freshness, no slots, stale/expired slot recovery | Planned |
| 10 | Appointment details | 8 | Read patient identity from authenticated account, collect only a brief required visit reason, disclose privacy use, validate, prevent duplicate submission and distinguish request from provider confirmation | Planned |
| 11 | Review/confirm booking | 8 | Review facility, doctor, selected slot, patient/visit details, fee/policy source status; submit once with safe retry reconciliation; distinguish pending from confirmed | Planned |
| 12 | Booking confirmation | 9 | Refresh appointment status by ID; show reference/status summary, directions and next steps only after server confirmation; keep pending/demo/failure states distinct and refresh without reposting | Planned |
| 13 | My appointments/My Journey | 10 | Upcoming, completed, cancelled and pending API records; paginated loading, first-journey empty state and retry | Planned |
| 14 | Medical Locker | 11 | Private document metadata list, loading, no documents, access/error state | Planned |
| 15 | Upload medical document | 11 | File selection, progress, validation, successful registration, failure/retry | Planned |
| 16 | Medical document details | 11 | Authorized metadata, loading, missing/unauthorized/error; no public file URLs | Planned |
| 17 | Share records/give consent | 11 | Recipient, selected records, purpose/scope, review, grant success/error | Planned |
| 18 | Manage sharing/revoke access | 11 | Consent detail, access log where supported, revoke confirmation/success/error | Planned |
| 19 | Healthcare trip overview | 10 | Trip timeline and related appointments/stay, loading, empty and error; distinguish confirmed from pending | Planned |
| 20 | Accommodation search | 12 | Destination, dates, guests, validation, loading, empty and error | Planned |
| 21 | Accommodation details | 12 | Property information, policies, inventory source, unavailable and error | Planned |
| 22 | Accommodation reservation/confirmation | 12 | Review and submit request; show pending versus confirmed only from authoritative response | Planned |
| 23 | Profile/settings | 13 | View/edit profile, validation, save success/error | Planned |
| 24 | Security settings | 13 | Supported security controls, pending/success/error feedback; do not imply unavailable controls exist | Planned |
| 25 | Notifications | 13 | `/notifications` authenticated server records, explicit device permission status, delivery details only when supplied, category preference availability, loading/empty/error/retry | Planned |
| 26 | Notification preferences | 13 | Supported preference selection, save/pending/success/error | Planned |
| 27 | Help/support | 14 | Mobile `/help-account-controls` shows app FAQs, support-ticket create/list states, current-session sign-out, and unavailable consent/deletion controls without claiming completion | Planned |
| 28 | Support ticket details | 14 | Authorized ticket status/details, loading, unavailable/error; preserve privacy | Planned |
| 29 | Privacy/consent settings | 13 | Privacy choices, consent status and controls, save/revoke confirmation and error | Planned |
| 30 | Emergency information | 15 | Clear guidance and relevant contact information only when verified; no unsupported emergency-service claims | Planned |
| 31 | Reviews/feedback | 15 | Feedback entry, validation, submission success/error; no success before response | Planned |
| 32 | Sign out/account deletion | 13 | Sign-out confirmation/result; deletion request explanation, explicit confirmation, pending/success/error | Planned |
| 33 | Travel profile details | 10 | Current city, destination, validated travel dates, optional accommodation note, edit/skip, saved-draft and storage-error states; all values remain unverified planning data | Planned |
| 34 | Government health connection placeholder | 13 | Explain ABDM/ABHA integration is planned and unavailable; continue without connecting; no ABHA collection or external calls | Planned |
| 35 | Notification preferences and completion | 13 | Explain notification categories, request OS permission only after explicit action where supported, allow skip/continue when denied or unavailable | Planned |
| 36 | Healthcare search | 5 | Search facilities, doctors, specialties and facility services; debounced suggestions, recent searches, clear input, validation and retry | Planned |
| 37 | Healthcare search results | 5 | Filter facilities/doctors and specialties; list/map toggle; label demo mode and result retrieval time; omit unprovided distance and availability | Planned |
| 38 | Filter and sort sheet | 5 | Apply supported specialty filtering and API default name order; preserve selection; explain unavailable filters | Planned |
| 39 | Symptom/urgency guidance | 15 | Limited self-reported intake, clinician-reviewed guidance only when approved service exists, safe emergency escalation and professional-care advice otherwise | Planned |
| 40 | SOS/emergency | 15 | Authenticated saved-contact call action, explicit location-permission state, verified local emergency-number policy, fallback steps, no dispatch claim | Planned |
| 41 | Emergency information card | 13 | Explicitly select limited profile/contact fields; private preview by default; disclose storage and sharing availability; omit records and unsupported visibility claims | Planned |
| 42 | Traveler profile and preferences | 13 | Authenticated edits to supported name/language/contact/accessibility fields with validation and save feedback; clearly disclose unavailable notification-category and visibility APIs | Planned |
| 39 | Map view | 5 | Render map pins only with configured provider and facility coordinates; otherwise provide facility list, selected preview and map/location unavailable states | Planned |
| 40 | Specialty/service detail | 5 | Explain service, consultation type, duration and confirmed fee only when supplied; show booking requirements and relevant providers; do not provide diagnosis or prescriptions | Planned |
| 41 | Appointment detail | 10 | Server status, facility directions/contact only when confirmed and supplied, instructions only when returned, cancellation only while eligible, and unavailable rescheduling state | Planned |
| 42 | Reschedule flow | 10 | Current server status and a clear unavailable state until the backend supports atomic slot revalidation and appointment replacement | Planned |
| 43 | Cancellation flow | 10 | Explain server-supported eligibility, require explicit confirmation, submit optional reason only when supported, and show resulting server status without unsupported refund claims | Planned |
| 44 | Booking exception states | 8 | Unavailable slot, pending confirmation, failure and timeout; reconcile uncertain requests with the authenticated API before retry and never assert success without server status | Planned |
| 46 | Health card / QR | 13 | Minimal authenticated profile summary, intended use, and a visibly non-scannable placeholder unless a secure token backend is verified; never encode medical data | Planned |
| 47 | Share medical information | 11 | Choose least-privilege records/fields, authenticated recipient, purpose and expiry; show consent summary; keep disabled without server grants, recipient authentication and audit | Planned |
| 48 | Sharing management | 11 | Show only server-recorded active/expired/revoked grants and access events; revoke only through a server operation that invalidates access; show unavailable state without these endpoints | Planned |

## Shared state coverage

Apply states to every relevant route and secondary flow, not only the happy
path:

- **Loading:** retain route context; use structure-matched skeletons or a
  labelled progress status.
- **Empty:** state what is missing and offer a suitable next action such as
  changing search filters, starting a journey, or uploading a record.
- **Error:** explain safely, preserve user-entered data where appropriate, and
  provide retry or recovery. Never expose private record contents or raw
  backend errors.
- **Success:** confirm only after the backing action succeeds. For bookings,
  display the server-provided status/reference and distinguish request received
  from confirmed.
- **Unavailable/pending:** say what is unsupported or still awaiting
  confirmation. Do not render success-shaped mock states or fabricated live
  availability.

For Medical Locker and sharing flows, include authorization and consent
boundaries as visible states. For hospital slots and accommodation, include
stale/changed availability and revalidation failures.

## Workstream alignment

This inventory is a design/QA artifact. The implementation plan assigns
traveler routes and reusable responsive UI to Traveler UI; hospital search and
appointment booking contracts/behavior to Hospital Booking; accommodation
search/reservation behavior to Accommodation; identity, profile, consent,
notifications and supporting APIs to Backend; and the design inventory and
visual verification to Design QA. These ownership boundaries do not change
screen status: all entries remain Planned here until independently inspected
and verified.

## Verification policy

All entries remain **Planned** until the screen has been inspected in the
running app at relevant breakpoints, including its required states,
navigation, accessibility, and data-source disclosures. A specification,
placeholder, implementation plan, or successful build alone does not
constitute visual verification. Record actual evidence and date when a later
design QA pass is performed.
