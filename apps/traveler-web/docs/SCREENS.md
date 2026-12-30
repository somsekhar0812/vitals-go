# Traveler screen implementation checklist

This checklist follows the exact 32 screen names, order and 15 route groups in
`vitalsgo/docs/design/SCREEN-REGISTRY.md`. The registry remains a design
inventory; these statuses describe only what is present in this traveler UI.

**Last checked:** 30 December 2026, against `components/TravelerApp.tsx` and a
local browser and API run. This covers the traveler **web** app only, not
`apps/mobile`.

| Result | Screens | Count |
| --- | --- | ---: |
| Working | 1–13, 19–23, 27–28 | 20 |
| Built, but no visible link opens it | 30 | 1 |
| Browser-only demo | 14–18, 25–26 | 7 |
| Partial or not available | 24, 29, 31–32 | 4 |

"Working" means it works with synthetic sample data. No hospital, property or
booking here is real.

## Status key

- **Integrated — synthetic data:** calls the VitalsGo API and saves to or reads
  from PostgreSQL. Hospitals, doctors, slots and stays are labelled samples.
- **Implemented — static:** complete, and needs no API.
- **Demo — browser only:** interactive, but data stays in this browser. Nothing
  is uploaded, shared, sent or enforced by a server.
- **Partial:** some of the screen works; the gap is stated.
- **Not available:** the app shows "Not available yet" or has no link to it.

## Fifteen primary route groups

The design route patterns below are **not** implemented URL paths yet. This
compact UI currently renders one Next.js page (`/`) and switches reusable
screens with local React state. The five persistent destinations are Home,
Explore, My Journey, Medical Locker and Profile.

| Group | Design route pattern | Screen numbers | Current UI state(s) |
| --- | --- | --- | --- |
| 1 | `/welcome` | 1 | `welcome` |
| 2 | `/auth` | 2 | `auth` |
| 3 | `/profile/setup` | 3 | `profile-setup` |
| 4 | `/home` | 4 | `home` |
| 5 | `/explore` | 5–6 | `explore`, `hospital-results` |
| 6 | `/hospitals/:hospitalId` | 7 | `hospital-details` |
| 7 | `/doctors/:doctorId` | 8 | `doctor-profile` |
| 8 | `/appointments/new` | 9–11 | `slots`, `appointment-details`, `booking-review` |
| 9 | `/appointments/:appointmentId/confirmation` | 12 | `booking-confirmation` |
| 10 | `/journey` | 13, 19 | `journey`, `reschedule`, `trip` |
| 11 | `/locker` | 14–18 | `locker`, `document-detail`, `share`, `share-revoked` (consent management/revoke preview) |
| 12 | `/stays` | 20–22 | `stay-search`, `stay-detail`, `stay-reservation`, `stay-confirmation` |
| 13 | `/profile/settings` | 23–26, 29, 32 | `profile`, `settings`, `security`, `notifications`, `notification-preferences`, `preferences`, `privacy`, `logout`, `deletion` |
| 14 | `/support` | 27–28 | `help`, `ticket`, `ticket-detail` |
| 15 | `/safety-feedback` | 30–31 | `emergency`, `review` |

## Requirement inventory (exact registry order)

| # | Exact traveler screen name | Group | Status in this implementation |
| --- | --- | ---: | --- |
| 1 | Welcome/splash | 1 | **Implemented — static.** A saved session is restored and opens Home. |
| 2 | Register/sign in | 2 | **Integrated.** Email/password accounts and sessions. An email is blocked after 5 failed sign-ins in 15 minutes. No OTP, email verification or password reset. |
| 3 | Personal profile setup | 3 | **Integrated.** Saves name, date of birth, language and emergency contact to the account. |
| 4 | Home dashboard | 4 | **Implemented — static.** Shortcuts for guests and signed-in travelers; no live appointment summary. |
| 5 | Search hospitals/doctors | 5 | **Integrated — synthetic data.** Pilot hospitals from `GET /api/hospitals` with a name/specialty filter. "Use my location" lists real, unverified and non-bookable hospitals from Google Places through the API; not tested in this check. No pagination controls. |
| 6 | Hospital results | 5 | **Integrated — synthetic data.** Labelled sample cards; no sort or advanced filters. |
| 7 | Hospital details | 6 | **Integrated — synthetic data.** Hospital details and its doctors. |
| 8 | Doctor profile | 7 | **Integrated — synthetic data.** In-person visits only; video is shown as unavailable. |
| 9 | Select appointment date/time | 8 | **Integrated — synthetic data.** Next 10 days. The server checks the slot again on submit. Demo slots cover 21 days from the last `pnpm db:seed`. |
| 10 | Appointment details | 8 | **Integrated — synthetic data.** Reason and notes are saved with the request. |
| 11 | Review/confirm booking | 8 | **Integrated — synthetic data.** Safe against double taps; shows server conflict errors. |
| 12 | Booking confirmation | 9 | **Integrated — synthetic data.** Real `VG-…` reference; clearly not confirmed by a provider. |
| 13 | My appointments/My Journey | 10 | **Integrated — synthetic data.** Upcoming and past appointments, plus stay requests. Requested and upcoming confirmed appointments can be cancelled or rescheduled; a rescheduled one needs hospital confirmation again. |
| 14 | Medical Locker | 11 | **Demo — browser only.** Sample and added document names are kept in browser storage; no API. |
| 15 | Upload medical document | 11 | **Demo — browser only.** Records the file name and size only. The file is not uploaded or stored. |
| 16 | Medical document details | 11 | **Demo — browser only.** Category and removal work locally; no preview or download. |
| 17 | Share records/give consent | 11 | **Demo — browser only.** Records a local grant. Nobody receives access. |
| 18 | Manage sharing/revoke access | 11 | **Demo — browser only.** Local history and revoke; no server enforcement or access log. |
| 19 | Healthcare trip overview | 10 | **Integrated — synthetic data.** Uses the traveler's real appointment and stay requests; the records step counts browser-only documents. |
| 20 | Accommodation search | 12 | **Integrated — synthetic data.** Sample stays from the API with a text filter; no date, guest or type filters. |
| 21 | Accommodation details | 12 | **Integrated — synthetic data.** Indicative sample rate only; policies, taxes and live availability are not provided. |
| 22 | Accommodation reservation/confirmation | 12 | **Integrated — synthetic data.** Saves a request that property staff can confirm in their portal. No payment and no traveler cancellation. |
| 23 | Profile/settings | 13 | **Integrated.** Saves name, language, emergency contact and accessibility choices. Email and phone cannot be changed; the interface stays in English. |
| 24 | Security settings | 13 | **Not available.** No password change, two-step verification or session list; no visible link. |
| 25 | Notifications | 13 | **Demo — browser only.** Sample items; nothing is delivered. |
| 26 | Notification preferences | 13 | **Demo — browser only.** Choices are saved in this browser and do not affect any message. |
| 27 | Help/support | 14 | **Integrated.** Contact support opens from Profile. The FAQ is linked only after sending a ticket, and it wrongly says booking is unavailable. |
| 28 | Support ticket details | 14 | **Integrated.** Tickets are saved and appear in the admin queue. The traveler sees the new ticket ID, but no ticket list, replies or status updates. |
| 29 | Privacy/consent settings | 13 | **Partial.** Short privacy information only; no consent settings, and not an approved privacy policy. |
| 30 | Emergency information | 15 | **Built, but not reachable.** Shows India numbers (112, 108, 102), but no visible button opens it. Numbers need review before release. |
| 31 | Reviews/feedback | 15 | **Not available.** No API; no visible link. |
| 32 | Sign out/account deletion | 13 | **Partial.** Sign-out ends the server session. Account deletion has no API and no visible link. |

## Known gaps

- Fix first: add a visible link to Emergency information, and correct the Help
  FAQ answer that says booking is unavailable.
- API routes still missing: OTP, account deletion, medical documents, consents,
  notifications, help content and reviews.
- Medical file upload also needs private storage, file scanning and enforced
  consent. Do not use real patient files in this preview.
- Hospitals, slots, stays and prices need real partners before any booking can
  be described as confirmed.

## Checks

- Browser: sign-up, booking, reschedule and cancel; the five main tabs at 375 px.
- API: access control, double-booking protection, stay requests, support
  tickets and hospital confirmation.
- There are no automated UI tests, and no full accessibility check was done.
