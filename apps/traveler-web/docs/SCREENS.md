# Traveler screen implementation checklist

This checklist follows the exact 32 screen names, order and 15 route groups in
`vitalsgo/docs/design/SCREEN-REGISTRY.md`. The registry remains a design
inventory; these statuses describe only what is present in this traveler UI.

**Last checked:** 30 December 2026 (screens 24–31 on the `security-and-remaining-features` branch), against `components/TravelerApp.tsx` and a
local browser and API run. This covers the traveler **web** app only, not
`apps/mobile`.

| Result | Screens | Count |
| --- | --- | ---: |
| Working | 1–19, 23–32 | 29 |
| Hidden: the pilot covers hospitals only | 20–22 | 3 |

"Working" means it works with synthetic sample data. No hospital, property or
booking here is real.

## Status key

- **Integrated — synthetic data:** calls the VitalsGo API and saves to or reads
  from PostgreSQL. Hospitals, doctors, slots and stays are labelled samples.
- **Implemented — static:** complete, and needs no API.
- **Hidden:** built and kept, but switched off by `STAYS_ENABLED` in
  `lib/features.ts`.
- **Not available:** the app shows "Not available yet" or has no link to it.

## Fifteen primary route groups

The design route patterns below are **not** implemented URL paths yet. This
compact UI currently renders one Next.js page (`/`) and switches reusable
screens with local React state. The five persistent destinations are Home,
Explore, My Journey, Medical Locker and Profile.

| Group | Design route pattern | Screen numbers | Current UI state(s) |
| --- | --- | --- | --- |
| 1 | `/welcome` | 1 | `welcome` |
| 2 | `/auth` | 2 | `auth`, `forgot-password`, `email-link` |
| 3 | `/profile/setup` | 3 | `profile-setup` |
| 4 | `/home` | 4 | `home` |
| 5 | `/explore` | 5–6 | `explore`, `hospital-results` |
| 6 | `/hospitals/:hospitalId` | 7 | `hospital-details` |
| 7 | `/doctors/:doctorId` | 8 | `doctor-profile` |
| 8 | `/appointments/new` | 9–11 | `slots`, `appointment-details`, `booking-review` |
| 9 | `/appointments/:appointmentId/confirmation` | 12 | `booking-confirmation` |
| 10 | `/journey` | 13, 19 | `journey`, `reschedule`, `trip` |
| 11 | `/locker` | 14–18 | `locker` (list, details, sharing) |
| 12 | `/stays` | 20–22 | `stay-search`, `stay-detail`, `stay-reservation`, `stay-confirmation` |
| 13 | `/profile/settings` | 23–26, 29, 32 | `profile`, `settings`, `security`, `notifications`, `preferences`, `privacy`, `health-card`, `health-card-view`, `logout`, `deletion` |
| 14 | `/support` | 27–28 | `help`, `ticket`, `ticket-detail` |
| 15 | `/safety-feedback` | 30–31 | `emergency`, `review` |

## Requirement inventory (exact registry order)

| # | Exact traveler screen name | Group | Status in this implementation |
| --- | --- | ---: | --- |
| 1 | Welcome/splash | 1 | **Implemented — static.** A saved session is restored and opens Home. |
| 2 | Register/sign in | 2 | **Integrated.** Email/password accounts, emailed verification and password reset. An email is blocked after 5 failed sign-ins in 15 minutes. No phone codes. Email links need the SMTP settings. |
| 3 | Personal profile setup | 3 | **Integrated.** Saves name, date of birth, language and emergency contact to the account. |
| 4 | Home dashboard | 4 | **Implemented — static.** Same layout as the mobile app: emergency help, hospital search and quick links, for guests and signed-in travelers; no travel plan or live appointment summary. |
| 5 | Search hospitals/doctors | 5 | **Integrated — synthetic data.** Pilot hospitals from `GET /api/hospitals` with a name/specialty filter. "Use my location" shows real, unverified and non-bookable hospitals on a map, from Google Places or OpenStreetMap. No pagination controls. |
| 6 | Hospital results | 5 | **Integrated — synthetic data.** Labelled sample cards; no sort or advanced filters. |
| 7 | Hospital details | 6 | **Integrated — synthetic data.** Hospital details and its doctors. |
| 8 | Doctor profile | 7 | **Integrated — synthetic data.** In-person visits only; video is shown as unavailable. |
| 9 | Select appointment date/time | 8 | **Integrated — synthetic data.** Next 10 days. The server checks the slot again on submit. Demo slots cover 21 days from the last `pnpm db:seed`. |
| 10 | Appointment details | 8 | **Integrated — synthetic data.** Reason and notes are saved with the request. |
| 11 | Review/confirm booking | 8 | **Integrated — synthetic data.** Safe against double taps; shows server conflict errors. |
| 12 | Booking confirmation | 9 | **Integrated — synthetic data.** Real `VG-…` reference; clearly not confirmed by a provider. |
| 13 | My appointments/My Journey | 10 | **Integrated — synthetic data.** Upcoming and past appointments, with status. Requested and upcoming confirmed appointments can be cancelled or rescheduled; a rescheduled one needs hospital confirmation again. |
| 14 | Medical Locker | 11 | **Integrated.** The traveler's own documents from the API. Needs the storage settings; without them it lists documents but cannot add or open files. |
| 15 | Upload medical document | 11 | **Integrated.** PDF, JPG or PNG up to 10 MB, checked by content, in private storage. No virus scan yet, so use test files only. |
| 16 | Medical document details | 11 | **Integrated.** Category, download through a 60-second link, and permanent delete. No in-app preview. |
| 17 | Share records/give consent | 11 | **Integrated.** One document, one hospital the traveler has an appointment with, a reason and an end date. |
| 18 | Manage sharing/revoke access | 11 | **Integrated.** Stop sharing at once, and see when the hospital listed or downloaded documents. |
| 19 | Healthcare trip overview | 10 | **Integrated — synthetic data.** Appointment and number of documents. |
| 20 | Accommodation search | 12 | **Hidden.** Works with sample stays when switched on. |
| 21 | Accommodation details | 12 | **Hidden.** Works with sample stays when switched on. |
| 22 | Accommodation reservation/confirmation | 12 | **Hidden.** Works with sample stays when switched on. |
| 23 | Profile/settings | 13 | **Integrated.** Saves name, language, emergency contact and accessibility choices. Email and phone cannot be changed; the interface stays in English. |
| 24 | Security settings | 13 | **Integrated.** Confirm email, change password, which signs out other devices, and turn two-step sign-in on or off. |
| 25 | Notifications | 13 | **Integrated.** Appointment updates from the API, also emailed to confirmed addresses. No SMS or push. |
| 26 | Notification preferences | 13 | **Integrated.** One switch for appointment emails, on the Notifications screen. |
| 27 | Help/support | 14 | **Integrated.** Help and Contact support open from Profile. Short built-in FAQ; no help content API. |
| 28 | Support ticket details | 14 | **Integrated.** The traveler sees their tickets, status and replies, and can answer. Replies also arrive as a notification and email, without the text. |
| 29 | Privacy/consent settings | 13 | **Integrated.** See and stop all sharing, download your data, and reach the other privacy choices. The text is not an approved privacy policy. |
| 30 | Emergency information | 15 | **Implemented — static.** Opens from Home (no sign-in needed), Profile and Help. Shows India numbers 112, 108 and 102; these need review before release. |
| 31 | Reviews/feedback | 15 | **Integrated.** From a completed visit in My Journey. Shown on the hospital page after VitalsGo checks it. |
| 32 | Sign out/account deletion | 13 | **Integrated.** Sign-out ends the session. Deletion needs the password, removes files and personal details, and cancels upcoming visits. |

## Known gaps

- API route still missing: help content.
- Before real medical files: a connected virus scanner, an approved privacy policy and an
  independent security review.
- Hospitals, slots, stays and prices need real partners before any booking can
  be described as confirmed.

## Checks

- Browser: sign-up, email confirmation, booking, upload, a disguised file being
  refused, sharing, hospital download, stopping access, delete and password
  reset. Storage and email used local stand-ins, not Cloudflare R2 or a real
  mail server.
- Database tests: access control, sharing limits, single-use links, sign-in
  limits, double booking and notifications.
- There are no automated UI tests, and no full accessibility check was done.
