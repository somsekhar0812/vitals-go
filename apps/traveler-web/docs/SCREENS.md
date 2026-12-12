# Traveler screen implementation checklist

This checklist follows the exact 32 screen names, order and 15 route groups in
`vitalsgo/docs/design/SCREEN-REGISTRY.md`. The registry remains a design
inventory; these statuses describe only what is present in this traveler UI.

## Status key

- **Implemented — demo UI:** the screen/interaction is present, but data and
  outcomes are synthetic and are not backed by a service.
- **Partial — demo UI:** some of the screen is present; the missing scope is
  called out below.
- **Unavailable — demo UI:** the user sees an explicit unavailable state, but
  the requested operation is not performed.
- **Not implemented:** there is no matching traveler screen yet.

No auth, profile, provider, appointment, medical-document, consent,
accommodation, notification, support, or review API calls are made. The
synthetic adapter in `lib/demo-api.ts` references only routes in
`docs/API-CONTRACTS.md`; it does not invent or request endpoints. A demo success
must not be read as a real service response, booking, payment, upload, consent,
notification, ticket, review, sign-out, or deletion.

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
| 10 | `/journey` | 13, 19 | `journey`, `trip`, `appointment-detail` |
| 11 | `/locker` | 14–18 | `locker`, `document-detail`, `share`, `share-revoked` (consent management/revoke preview) |
| 12 | `/stays` | 20–22 | `stay-search`, `stay-detail`, `stay-reservation`, `stay-confirmation` |
| 13 | `/profile/settings` | 23–26, 29, 32 | `profile`, `settings`, `security`, `notifications`, `notification-preferences`, `preferences`, `privacy`, `logout`, `deletion` |
| 14 | `/support` | 27–28 | `help`, `ticket`, `ticket-detail` |
| 15 | `/safety-feedback` | 30–31 | `emergency`, `review` |

## Requirement inventory (exact registry order)

| # | Exact traveler screen name | Group | Status in this implementation |
| --- | --- | ---: | --- |
| 1 | Welcome/splash | 1 | **Implemented — demo UI.** Welcome screen and onboarding entry; no returning-session lookup. |
| 2 | Register/sign in | 2 | **Partial — demo UI.** Email/password sign-in and registration mode with validation; no OTP or auth API. Password recovery clearly reports that it is unavailable. Credentials are not sent or stored. |
| 3 | Personal profile setup | 3 | **Implemented — demo UI.** First-run sample form has required name and optional profile details; values are not saved or sent. |
| 4 | Home dashboard | 4 | **Partial — demo UI.** Responsive dashboard and discovery shortcuts use fixed sample content; no server loading, account-specific empty state, or data error. |
| 5 | Search hospitals/doctors | 5 | **Partial — demo UI.** Text search matches synthetic hospital and doctor names/specialties. Advanced filters are explicitly unavailable; no API search or live loading. |
| 6 | Hospital results | 5 | **Partial — demo UI.** Synthetic results and no-match state are present; filters/sort, pagination, and provider-backed result/error states are not. |
| 7 | Hospital details | 6 | **Partial — demo UI.** Synthetic details/services and clinician entry points; no verified provider source, service loading, or unavailable/error response. |
| 8 | Doctor profile | 7 | **Partial — demo UI.** Synthetic doctor and hospital context; no verified credentials or provider-backed profile states. |
| 9 | Select appointment date/time | 8 | **Partial — demo UI.** Selectable sample slots and simulated date; no live source/freshness, no-slots response, stale-slot recovery, or server revalidation. |
| 10 | Appointment details | 8 | **Implemented — demo UI.** A pre-review visit-details form collects the reason for the visit and optional notes; values remain local and are not sent or stored. |
| 11 | Review/confirm booking | 8 | **Implemented — demo UI.** Review, required fields, pending feedback and transition to a clearly simulated confirmation; no booking request is sent and no slot is reserved. |
| 12 | Booking confirmation | 9 | **Implemented — demo UI.** Synthetic reference and next step are shown with an explicit simulation notice; neither status nor reference comes from an API. |
| 13 | My appointments/My Journey | 10 | **Partial — demo UI.** One fixed sample appointment and trip entry point; no account-specific upcoming/pending/past lists, loading, or empty response. |
| 14 | Medical Locker | 11 | **Partial — demo UI.** Fixed synthetic document metadata and privacy explanation; no patient-owned API list or empty/loading states. |
| 15 | Upload medical document | 11 | **Unavailable — demo UI.** Add-document action explains protected uploads are unavailable; no file is selected, uploaded, or registered. |
| 16 | Medical document details | 11 | **Partial — demo UI.** Synthetic metadata and non-sensitive placeholder preview; no authorized record fetch or protected download. |
| 17 | Share records/give consent | 11 | **Partial — demo UI.** Recipient, purpose, duration and explicit consent form; submission only shows a local simulation and grants no access. |
| 18 | Manage sharing/revoke access | 11 | **Implemented — demo UI.** Local consent state, explicit revoke confirmation and revoked feedback are interactive; no real grant, access log, or API action exists. |
| 19 | Healthcare trip overview | 10 | **Partial — demo UI.** Static sample trip timeline/checklist; no trip service, dynamic appointment/stay state, or loading/empty/error states. |
| 20 | Accommodation search | 12 | **Partial — demo UI.** Synthetic property text search and empty state; dates/guest/type filters, live inventory, prices, and API search are unavailable. |
| 21 | Accommodation details | 12 | **Partial — demo UI.** Synthetic property information with explicit source disclaimer; no verified policies, inventory, availability, or price. |
| 22 | Accommodation reservation/confirmation | 12 | **Implemented — demo UI.** Required-field review and simulated request/confirmation; no property receives a request, no room is held, and no payment occurs. |
| 23 | Profile/settings | 13 | **Partial — demo UI.** Sample profile and local settings form; accessibility options immediately apply in the preview, but settings are not saved to an account. |
| 24 | Security settings | 13 | **Partial — demo UI.** Security guidance and unavailable feedback for unsupported controls; no password or verification setting is changed. |
| 25 | Notifications | 13 | **Implemented — demo UI.** Static sample notification list and link to preferences; not a live feed and no notification-detail lookup. |
| 26 | Notification preferences | 13 | **Implemented — demo UI.** Preference toggles and save feedback work locally; no preference API call or actual notification is made. |
| 27 | Help/support | 14 | **Partial — demo UI.** Local FAQ and a support-request form are present; no remote help content or support request is sent. |
| 28 | Support ticket details | 14 | **Implemented — demo UI.** Sample ticket detail follows the request form; no ticket is sent or persisted and no API status is available. |
| 29 | Privacy/consent settings | 13 | **Partial — demo UI.** Informational privacy and consent guidance; no account-level consent settings are loaded or changed. |
| 30 | Emergency information | 15 | **Implemented — demo UI.** General safety guidance advises contacting local emergency services; no unverified local phone number or emergency-service claim is shown. |
| 31 | Reviews/feedback | 15 | **Implemented — demo UI.** Required feedback form and local success feedback; no review is submitted or published. |
| 32 | Sign out/account deletion | 13 | **Partial — demo UI.** Sign-out and deletion-confirmation previews; there is no authenticated session to end or deletion request sent. |

## Integration dependencies and verification

- Authentication and profile screens need the agreed identity API and server
  session before account creation, OTP, profile setup, sign-in/out or deletion
  can be real.
- Discovery, booking, medical records/consent, accommodation, notifications,
  help/tickets and reviews need the corresponding agreed API contracts and
  authenticated authorization. The existing UI intentionally stays on
  synthetic data until those services are available.
- Medical file transfer additionally requires the contract-backed protected
  upload flow and private object storage. No real patient files should be used
  in this preview.
- `npm run typecheck` and `npm run build` pass. A browser smoke test exercised
  welcome → demo home → doctor text search → doctor profile → sample slot →
  review → simulated appointment confirmation. No component-test framework is
  configured, so no automated UI test was added.
